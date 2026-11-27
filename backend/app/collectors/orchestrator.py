from __future__ import annotations

import asyncio
import logging
from collections.abc import Iterable
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from enum import StrEnum
from time import perf_counter
from typing import Any, Protocol, cast
from uuid import UUID, uuid4

from pydantic import AwareDatetime, Field

from app.collectors.normalization import SnapshotNormalizationError, SnapshotNormalizer
from app.collectors.registry import CollectorRegistry
from app.db.repository import PersistableSnapshot
from app.schemas.common import (
    APIModel,
    MonitoringError,
    MonitoringSnapshot,
    SourceState,
    SourceType,
)

logger = logging.getLogger("digijockyes.backend.collectors")


class CollectionStatus(StrEnum):
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    TIMED_OUT = "timed_out"
    NOT_CONFIGURED = "not_configured"
    SKIPPED = "skipped"
    CANCELLED = "cancelled"


class PersistenceStatus(StrEnum):
    NOT_REQUESTED = "not_requested"
    NOT_CONFIGURED = "not_configured"
    PERSISTED = "persisted"
    FAILED = "failed"
    SKIPPED = "skipped"


class UnknownCollectorError(LookupError):
    """Raised when an internal caller selects an unregistered source."""


class SnapshotRepository(Protocol):
    async def append(self, snapshot: PersistableSnapshot) -> Any: ...


class CollectionRunResult(APIModel):
    source_id: str
    status: CollectionStatus
    persistence_status: PersistenceStatus
    started_at: AwareDatetime
    completed_at: AwareDatetime
    duration_ms: float = Field(ge=0)
    snapshot: MonitoringSnapshot[Any] | None = None
    collection_error: MonitoringError | None = None
    persistence_error: MonitoringError | None = None
    persisted_record_id: UUID | None = None


class CollectionBatchSummary(APIModel):
    total: int = Field(ge=0)
    succeeded: int = Field(ge=0)
    failed: int = Field(ge=0)
    timed_out: int = Field(ge=0)
    not_configured: int = Field(ge=0)
    skipped: int = Field(ge=0)


class CollectionBatchResult(APIModel):
    run_id: UUID
    started_at: AwareDatetime
    completed_at: AwareDatetime
    results: tuple[CollectionRunResult, ...]
    summary: CollectionBatchSummary


class CollectionMetrics(APIModel):
    source_id: str
    attempts: int = Field(ge=0)
    successes: int = Field(ge=0)
    failures: int = Field(ge=0)
    timeouts: int = Field(ge=0)
    not_configured: int = Field(ge=0)
    skipped: int = Field(ge=0)
    cancelled: int = Field(ge=0)
    persistence_failures: int = Field(ge=0)
    last_attempt_at: AwareDatetime | None = None
    last_success_at: AwareDatetime | None = None
    last_duration_ms: float | None = Field(default=None, ge=0)


@dataclass(slots=True)
class _MutableMetrics:
    attempts: int = 0
    successes: int = 0
    failures: int = 0
    timeouts: int = 0
    not_configured: int = 0
    skipped: int = 0
    cancelled: int = 0
    persistence_failures: int = 0
    last_attempt_at: datetime | None = None
    last_success_at: datetime | None = None
    last_duration_ms: float | None = None


class CollectionOrchestrator:
    """Internal bounded collection and persistence service; no HTTP surface."""

    def __init__(
        self,
        registry: CollectorRegistry,
        *,
        repository: SnapshotRepository | None = None,
        normalizer: SnapshotNormalizer | None = None,
        max_concurrent: int = 3,
    ) -> None:
        if max_concurrent < 1 or max_concurrent > 10:
            raise ValueError("max_concurrent must be between 1 and 10.")
        self.registry = registry
        self.repository = repository
        self.normalizer = normalizer or SnapshotNormalizer()
        self._semaphore = asyncio.Semaphore(max_concurrent)
        self._state_lock = asyncio.Lock()
        self._active_sources: set[str] = set()
        self._metrics: dict[str, _MutableMetrics] = {
            source_id: _MutableMetrics() for source_id in registry
        }

    async def collect_source(
        self, source_id: str, *, persist: bool = True
    ) -> CollectionRunResult:
        collector = self.registry.get_collector(source_id)
        if collector is None:
            raise UnknownCollectorError("The requested source is not registered.")

        started_at = datetime.now(UTC)
        monotonic_start = perf_counter()
        async with self._state_lock:
            metrics = self._metrics[source_id]
            if source_id in self._active_sources:
                metrics.skipped += 1
                return self._result(
                    source_id=source_id,
                    status=CollectionStatus.SKIPPED,
                    persistence_status=PersistenceStatus.SKIPPED,
                    started_at=started_at,
                    duration_ms=0,
                    collection_error=MonitoringError(
                        code="collection_in_progress",
                        message="A collection for this source is already running.",
                    ),
                )
            self._active_sources.add(source_id)
            metrics.attempts += 1
            metrics.last_attempt_at = started_at

        try:
            async with self._semaphore:
                try:
                    raw_snapshot = await asyncio.wait_for(
                        collector.collect(), timeout=collector.timeout_seconds
                    )
                    snapshot = self.normalizer.normalize(collector, raw_snapshot)
                except TimeoutError:
                    snapshot = self.normalizer.failure_snapshot(
                        collector,
                        attempted_at=datetime.now(UTC),
                        code="collection_timeout",
                        message="Data collection exceeded its configured timeout.",
                    )
                except SnapshotNormalizationError:
                    snapshot = self.normalizer.failure_snapshot(
                        collector,
                        attempted_at=datetime.now(UTC),
                        code="invalid_collector_result",
                        message="The monitoring source returned invalid data.",
                    )
                except Exception:  # noqa: BLE001 - isolate the source and redact errors
                    snapshot = self.normalizer.failure_snapshot(
                        collector,
                        attempted_at=datetime.now(UTC),
                        code="collection_failed",
                        message="The monitoring source could not be collected.",
                    )

                status = self._collection_status(snapshot)
                duration_ms = max(0.0, (perf_counter() - monotonic_start) * 1000)
                completed_at = datetime.now(UTC)
                persistence_status, persistence_error, record_id = await self._persist(
                    snapshot, requested=persist
                )
                result = self._result(
                    source_id=source_id,
                    status=status,
                    persistence_status=persistence_status,
                    started_at=started_at,
                    completed_at=completed_at,
                    duration_ms=duration_ms,
                    snapshot=snapshot,
                    collection_error=(
                        snapshot.source.error
                        if status
                        in {CollectionStatus.FAILED, CollectionStatus.TIMED_OUT}
                        else None
                    ),
                    persistence_error=persistence_error,
                    persisted_record_id=record_id,
                )
                await self._record_completion(result)
                logger.info(
                    "collection_run_completed",
                    extra={
                        "event": "collection_run_completed",
                        "source_id": source_id,
                        "status_code": status.value,
                    },
                )
                return result
        except asyncio.CancelledError:
            duration_ms = max(0.0, (perf_counter() - monotonic_start) * 1000)
            async with self._state_lock:
                metrics = self._metrics[source_id]
                metrics.cancelled += 1
                metrics.last_duration_ms = duration_ms
            raise
        finally:
            async with self._state_lock:
                self._active_sources.discard(source_id)

    async def collect_sources(
        self, source_ids: Iterable[str], *, persist: bool = True
    ) -> CollectionBatchResult:
        selected = tuple(source_ids)
        if len(set(selected)) != len(selected):
            raise ValueError("A source may appear only once in a collection batch.")
        unknown = [
            source_id for source_id in selected if source_id not in self.registry
        ]
        if unknown:
            raise UnknownCollectorError("One or more sources are not registered.")

        started_at = datetime.now(UTC)
        results = tuple(
            await asyncio.gather(
                *(
                    self.collect_source(source_id, persist=persist)
                    for source_id in selected
                )
            )
        )
        completed_at = datetime.now(UTC)
        counts = {status: 0 for status in CollectionStatus}
        for result in results:
            counts[result.status] += 1
        return CollectionBatchResult(
            run_id=uuid4(),
            started_at=started_at,
            completed_at=completed_at,
            results=results,
            summary=CollectionBatchSummary(
                total=len(results),
                succeeded=counts[CollectionStatus.SUCCEEDED],
                failed=counts[CollectionStatus.FAILED],
                timed_out=counts[CollectionStatus.TIMED_OUT],
                not_configured=counts[CollectionStatus.NOT_CONFIGURED],
                skipped=counts[CollectionStatus.SKIPPED],
            ),
        )

    async def collect_configured(
        self, *, persist: bool = True
    ) -> CollectionBatchResult:
        source_ids = tuple(
            descriptor.source_id
            for descriptor in self.registry.list_collectors(configured_only=True)
        )
        return await self.collect_sources(source_ids, persist=persist)

    async def metrics(
        self, source_id: str | None = None
    ) -> tuple[CollectionMetrics, ...]:
        async with self._state_lock:
            if source_id is not None and source_id not in self._metrics:
                raise UnknownCollectorError("The requested source is not registered.")
            selected = (
                (source_id,) if source_id is not None else tuple(sorted(self._metrics))
            )
            return tuple(
                CollectionMetrics(
                    source_id=selected_id, **asdict(self._metrics[selected_id])
                )
                for selected_id in selected
            )

    @staticmethod
    def _collection_status(snapshot: MonitoringSnapshot[Any]) -> CollectionStatus:
        if snapshot.source.status is SourceState.NOT_CONFIGURED:
            return CollectionStatus.NOT_CONFIGURED
        if snapshot.source.error and snapshot.source.error.code == "collection_timeout":
            return CollectionStatus.TIMED_OUT
        if snapshot.source.status is SourceState.ERROR:
            return CollectionStatus.FAILED
        return CollectionStatus.SUCCEEDED

    async def _persist(
        self, snapshot: MonitoringSnapshot[Any], *, requested: bool
    ) -> tuple[PersistenceStatus, MonitoringError | None, UUID | None]:
        if not requested:
            return PersistenceStatus.NOT_REQUESTED, None, None
        if snapshot.source.status is SourceState.NOT_CONFIGURED:
            return PersistenceStatus.SKIPPED, None, None
        if self.repository is None:
            return (
                PersistenceStatus.NOT_CONFIGURED,
                MonitoringError(
                    code="persistence_not_configured",
                    message="Snapshot persistence is not configured.",
                ),
                None,
            )
        if snapshot.source.source_type not in {
            SourceType.VPS_INFRASTRUCTURE,
            SourceType.AGENT_RUNTIME,
            SourceType.ROUTING_SERVICE,
        }:
            return (
                PersistenceStatus.SKIPPED,
                MonitoringError(
                    code="persistence_unsupported",
                    message="The repository does not support this snapshot type.",
                ),
                None,
            )
        try:
            record = await self.repository.append(cast(PersistableSnapshot, snapshot))
        except Exception:  # noqa: BLE001 - preserve collection result on persistence errors
            async with self._state_lock:
                self._metrics[snapshot.source.source_id].persistence_failures += 1
            logger.warning(
                "snapshot_persistence_failed",
                extra={
                    "event": "snapshot_persistence_failed",
                    "source_id": snapshot.source.source_id,
                },
            )
            return (
                PersistenceStatus.FAILED,
                MonitoringError(
                    code="persistence_failed",
                    message="The monitoring snapshot could not be persisted.",
                ),
                None,
            )
        record_id = getattr(record, "id", None)
        return (
            PersistenceStatus.PERSISTED,
            None,
            record_id if isinstance(record_id, UUID) else None,
        )

    @staticmethod
    def _result(
        *,
        source_id: str,
        status: CollectionStatus,
        persistence_status: PersistenceStatus,
        started_at: datetime,
        duration_ms: float,
        completed_at: datetime | None = None,
        snapshot: MonitoringSnapshot[Any] | None = None,
        collection_error: MonitoringError | None = None,
        persistence_error: MonitoringError | None = None,
        persisted_record_id: UUID | None = None,
    ) -> CollectionRunResult:
        return CollectionRunResult(
            source_id=source_id,
            status=status,
            persistence_status=persistence_status,
            started_at=started_at,
            completed_at=completed_at or started_at,
            duration_ms=duration_ms,
            snapshot=snapshot,
            collection_error=collection_error,
            persistence_error=persistence_error,
            persisted_record_id=persisted_record_id,
        )

    async def _record_completion(self, result: CollectionRunResult) -> None:
        async with self._state_lock:
            metrics = self._metrics[result.source_id]
            metrics.last_duration_ms = result.duration_ms
            if result.status is CollectionStatus.SUCCEEDED:
                metrics.successes += 1
                metrics.last_success_at = result.completed_at
            elif result.status is CollectionStatus.TIMED_OUT:
                metrics.timeouts += 1
                metrics.failures += 1
            elif result.status is CollectionStatus.FAILED:
                metrics.failures += 1
            elif result.status is CollectionStatus.NOT_CONFIGURED:
                metrics.not_configured += 1
