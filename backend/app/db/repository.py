from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from typing import Any, TypeAlias
from uuid import UUID

import httpx
from pydantic import AwareDatetime, Field, ValidationError, model_validator

from app.db.client import SupabaseDatabaseClient
from app.db.exceptions import (
    DatabaseAuthorizationError,
    DatabaseConstraintViolationError,
    DatabaseInvalidQueryError,
    DatabaseInvalidResponseError,
    DatabaseInvalidSnapshotError,
    DatabaseOperationError,
    DatabaseQueryTimeoutError,
    DatabaseUnavailableError,
)
from app.schemas.common import (
    APIModel,
    DataProvenance,
    FreshnessState,
    MonitoringError,
    MonitoringSourceStatus,
    SourceState,
    SourceType,
)
from app.schemas.monitoring import (
    HermesMonitoringData,
    HermesSnapshot,
    NineRouterMonitoringData,
    NineRouterSnapshot,
    VpsMonitoringData,
    VpsSnapshot,
)

logger = logging.getLogger("digijockyes.backend.database")

TABLE_NAME = "monitoring_snapshots"
MAX_PAGE_SIZE = 100
MAX_PAGE_OFFSET = 100_000
SELECT_COLUMNS = (
    "id,source_id,source_name,source_type,status,collected_at,last_success_at,"
    "freshness,error_code,error_message,provenance_source_id,"
    "provenance_collector_id,provenance_record_id,provenance_observed_at,"
    "payload,created_at"
)

SnapshotModel: TypeAlias = (
    type[VpsSnapshot] | type[HermesSnapshot] | type[NineRouterSnapshot]
)
PersistableSnapshot: TypeAlias = VpsSnapshot | HermesSnapshot | NineRouterSnapshot
MonitoringData: TypeAlias = (
    VpsMonitoringData | HermesMonitoringData | NineRouterMonitoringData
)

SNAPSHOT_MODELS: dict[SourceType, SnapshotModel] = {
    SourceType.VPS_INFRASTRUCTURE: VpsSnapshot,
    SourceType.AGENT_RUNTIME: HermesSnapshot,
    SourceType.ROUTING_SERVICE: NineRouterSnapshot,
}
DATA_MODELS: dict[SourceType, type[Any]] = {
    SourceType.VPS_INFRASTRUCTURE: VpsMonitoringData,
    SourceType.AGENT_RUNTIME: HermesMonitoringData,
    SourceType.ROUTING_SERVICE: NineRouterMonitoringData,
}


class SnapshotHistoryFilter(APIModel):
    source_id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9_-]+$")
    collected_after: AwareDatetime | None = None
    collected_before: AwareDatetime | None = None
    limit: int = Field(default=50, ge=1, le=MAX_PAGE_SIZE)
    offset: int = Field(default=0, ge=0, le=MAX_PAGE_OFFSET)

    @model_validator(mode="after")
    def validate_collection_window(self) -> SnapshotHistoryFilter:
        if (
            self.collected_after is not None
            and self.collected_before is not None
            and self.collected_after > self.collected_before
        ):
            raise ValueError("collected_after cannot be after collected_before.")
        return self


class MonitoringSnapshotRow(APIModel):
    id: UUID
    source_id: str
    source_name: str
    source_type: SourceType
    status: SourceState
    collected_at: AwareDatetime | None = None
    last_success_at: AwareDatetime | None = None
    freshness: FreshnessState
    error_code: str | None = None
    error_message: str | None = None
    provenance_source_id: str | None = None
    provenance_collector_id: str | None = None
    provenance_record_id: str | None = None
    provenance_observed_at: AwareDatetime | None = None
    payload: dict[str, Any] | None = None
    created_at: AwareDatetime

    @model_validator(mode="after")
    def validate_related_fields(self) -> MonitoringSnapshotRow:
        if (self.error_code is None) != (self.error_message is None):
            raise ValueError("error_code and error_message must be present together.")
        if (
            self.last_success_at
            and self.collected_at
            and self.last_success_at > self.collected_at
        ):
            raise ValueError("last_success_at cannot be after collected_at.")
        provenance_values = (
            self.provenance_collector_id,
            self.provenance_record_id,
            self.provenance_observed_at,
        )
        if self.provenance_source_id is None and any(
            value is not None for value in provenance_values
        ):
            raise ValueError("provenance fields require provenance_source_id.")
        return self


class StoredMonitoringSnapshot(APIModel):
    source: MonitoringSourceStatus
    data: MonitoringData | None = None
    provenance: DataProvenance | None = None


class MonitoringSnapshotRecord(APIModel):
    id: UUID
    snapshot: PersistableSnapshot
    created_at: AwareDatetime


def _validate_snapshot(snapshot: object) -> PersistableSnapshot:
    try:
        raw = (
            snapshot.model_dump(mode="python")
            if hasattr(snapshot, "model_dump")
            else snapshot
        )
        if not isinstance(raw, dict):
            raise TypeError
        source = MonitoringSourceStatus.model_validate(raw.get("source"))
        model = SNAPSHOT_MODELS.get(source.source_type)
        if model is None:
            raise ValueError
        return model.model_validate(raw)
    except (ValidationError, ValueError, TypeError, AttributeError):
        raise DatabaseInvalidSnapshotError from None


def _timestamp(value: datetime | None) -> str | None:
    return value.isoformat() if value is not None else None


def _validate_history_filter(**values: Any) -> SnapshotHistoryFilter:
    try:
        return SnapshotHistoryFilter(**values)
    except ValidationError:
        raise DatabaseInvalidQueryError from None


def _to_database_row(snapshot: PersistableSnapshot) -> dict[str, Any]:
    provenance = snapshot.provenance
    error = snapshot.source.error
    return {
        "source_id": snapshot.source.source_id,
        "source_name": snapshot.source.source_name,
        "source_type": snapshot.source.source_type.value,
        "status": snapshot.source.status.value,
        "collected_at": _timestamp(snapshot.source.collected_at),
        "last_success_at": _timestamp(snapshot.source.last_success_at),
        "freshness": snapshot.source.freshness.value,
        "error_code": error.code if error else None,
        "error_message": error.message if error else None,
        "provenance_source_id": provenance.source_id if provenance else None,
        "provenance_collector_id": provenance.collector_id if provenance else None,
        "provenance_record_id": provenance.record_id if provenance else None,
        "provenance_observed_at": _timestamp(provenance.observed_at)
        if provenance
        else None,
        "payload": snapshot.data.model_dump(mode="json")
        if snapshot.data is not None
        else None,
    }


def _decode_database_row(value: object) -> MonitoringSnapshotRecord:
    try:
        row = MonitoringSnapshotRow.model_validate(value)
        model = SNAPSHOT_MODELS.get(row.source_type)
        data_model = DATA_MODELS.get(row.source_type)
        if model is None or data_model is None:
            raise ValueError

        source = {
            "source_id": row.source_id,
            "source_name": row.source_name,
            "source_type": row.source_type,
            "status": row.status,
            "freshness": row.freshness,
            "collected_at": row.collected_at,
            "last_success_at": row.last_success_at,
            "error": (
                MonitoringError(code=row.error_code, message=row.error_message)
                if row.error_code is not None and row.error_message is not None
                else None
            ),
        }
        provenance = None
        if row.provenance_source_id is not None:
            provenance = DataProvenance(
                source_id=row.provenance_source_id,
                collector_id=row.provenance_collector_id,
                record_id=row.provenance_record_id,
                observed_at=row.provenance_observed_at,
            )
        snapshot = model.model_validate(
            {
                "source": source,
                "data": data_model.model_validate(row.payload)
                if row.payload is not None
                else None,
                "provenance": provenance,
            }
        )
        return MonitoringSnapshotRecord(
            id=row.id, snapshot=snapshot, created_at=row.created_at
        )
    except (ValidationError, ValueError, TypeError, AttributeError):
        raise DatabaseInvalidResponseError from None


def _map_database_exception(exc: Exception) -> DatabaseOperationError:
    if isinstance(exc, (TimeoutError, asyncio.TimeoutError, httpx.TimeoutException)):
        return DatabaseQueryTimeoutError()

    code = getattr(exc, "code", None)
    status_code = getattr(exc, "status_code", None)
    if code in {"57014", "PGRST003"}:
        return DatabaseQueryTimeoutError()
    if code in {"23502", "23503", "23505", "23514", "22P02"}:
        return DatabaseConstraintViolationError()
    if code == "42501" or status_code in {401, 403}:
        return DatabaseAuthorizationError()
    return DatabaseUnavailableError()


class MonitoringSnapshotRepository:
    """Fixed-table append/read operations for validated monitoring snapshots."""

    def __init__(
        self, client: SupabaseDatabaseClient, operation_timeout_seconds: float = 8
    ) -> None:
        self._client = client
        self._operation_timeout_seconds = operation_timeout_seconds

    async def _execute(self, query: Any, source_id: str | None = None) -> Any:
        try:
            return await asyncio.wait_for(
                query.execute(), timeout=self._operation_timeout_seconds
            )
        except Exception as exc:  # noqa: BLE001 - sanitize every SDK/database failure
            error = _map_database_exception(exc)
            logger.warning(
                "database_operation_failed",
                extra={"event": "database_operation_failed", "source_id": source_id},
            )
            raise error from None

    async def append(self, snapshot: PersistableSnapshot) -> MonitoringSnapshotRecord:
        validated = _validate_snapshot(snapshot)
        source_id = validated.source.source_id
        response = await self._execute(
            self._client.table(TABLE_NAME)
            .insert(_to_database_row(validated))
            .select(SELECT_COLUMNS)
            .single(),
            source_id=source_id,
        )
        return _decode_database_row(response.data)

    async def latest_for_source(
        self, source_id: str
    ) -> MonitoringSnapshotRecord | None:
        query_filter = _validate_history_filter(source_id=source_id, limit=1)
        rows = await self._history_query(query_filter)
        return rows[0] if rows else None

    async def history_for_source(
        self,
        source_id: str,
        *,
        collected_after: datetime | None = None,
        collected_before: datetime | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[MonitoringSnapshotRecord]:
        query_filter = _validate_history_filter(
            source_id=source_id,
            collected_after=collected_after,
            collected_before=collected_before,
            limit=limit,
            offset=offset,
        )
        return await self._history_query(query_filter)

    async def _history_query(
        self, query_filter: SnapshotHistoryFilter
    ) -> list[MonitoringSnapshotRecord]:
        query = (
            self._client.table(TABLE_NAME)
            .select(SELECT_COLUMNS)
            .eq("source_id", query_filter.source_id)
        )
        if query_filter.collected_after is not None:
            query = query.gte("collected_at", query_filter.collected_after.isoformat())
        if query_filter.collected_before is not None:
            query = query.lte("collected_at", query_filter.collected_before.isoformat())
        query = (
            query.order("collected_at", desc=True, nullsfirst=False)
            .order("created_at", desc=True)
            .range(query_filter.offset, query_filter.offset + query_filter.limit - 1)
        )
        response = await self._execute(query, source_id=query_filter.source_id)
        try:
            if not isinstance(response.data, list):
                raise TypeError
            return [_decode_database_row(row) for row in response.data]
        except (ValidationError, ValueError, TypeError, AttributeError):
            raise DatabaseInvalidResponseError from None
