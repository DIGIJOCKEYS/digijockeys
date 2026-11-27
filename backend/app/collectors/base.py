from __future__ import annotations

import asyncio
import logging
import math
from datetime import UTC, datetime
from typing import Generic, TypeVar

from pydantic import BaseModel

from app.schemas.common import (
    DataProvenance,
    FreshnessState,
    MonitoringError,
    MonitoringSnapshot,
    MonitoringSourceStatus,
    SourceState,
    SourceType,
)

T = TypeVar("T", bound=BaseModel)
logger = logging.getLogger("digijockyes.backend")


class BaseCollector(Generic[T]):
    """Bounded, isolated read-only collection contract for one monitoring source."""

    source_id = "unknown"
    source_name = "Unknown source"
    source_type = SourceType.COLLECTOR
    configured = False
    collector_id = "base"
    data_model: type[T] | None = None

    def __init__(self, timeout_seconds: float = 10) -> None:
        if (
            isinstance(timeout_seconds, bool)
            or not isinstance(timeout_seconds, (int, float))
            or not math.isfinite(timeout_seconds)
            or timeout_seconds <= 0
            or timeout_seconds > 120
        ):
            raise ValueError("timeout_seconds must be greater than 0 and at most 120.")
        self.timeout_seconds = timeout_seconds
        self._last_successful_data: T | None = None
        self._last_success_at: datetime | None = None

    async def collect_data(self) -> T:
        """Implement only a verified, narrowly scoped read in a future phase."""
        raise NotImplementedError("No source adapter is implemented.")

    async def collect(self) -> MonitoringSnapshot[T]:
        if not self.configured:
            return MonitoringSnapshot(
                source=self._source_status(
                    status=SourceState.NOT_CONFIGURED,
                    freshness=FreshnessState.UNKNOWN,
                ),
            )

        attempt_at = datetime.now(UTC)
        try:
            raw_data = await asyncio.wait_for(
                self.collect_data(), timeout=self.timeout_seconds
            )
            if self.data_model is not None:
                data = self.data_model.model_validate(raw_data)
            elif isinstance(raw_data, BaseModel):
                data = raw_data
            else:
                raise TypeError(
                    "Collector result must be validated by a Pydantic model."
                )
        except TimeoutError:
            logger.warning(
                "collector_timeout",
                extra={"event": "collector_timeout", "source_id": self.source_id},
            )
            return self._failure(
                attempt_at,
                code="collection_timeout",
                message="Data collection exceeded its configured timeout.",
            )
        except Exception:  # noqa: BLE001 - isolate an optional source and expose only a sanitized error.
            logger.error(
                "collector_failed",
                extra={"event": "collector_failed", "source_id": self.source_id},
            )
            return self._failure(
                attempt_at,
                code="collection_failed",
                message="The monitoring source could not be collected.",
            )

        completed_at = datetime.now(UTC)
        self._last_successful_data = data
        self._last_success_at = completed_at
        return MonitoringSnapshot(
            source=self._source_status(
                status=SourceState.CONNECTED,
                freshness=FreshnessState.FRESH,
                collected_at=completed_at,
                last_success_at=completed_at,
            ),
            data=data,
            provenance=DataProvenance(
                source_id=self.source_id,
                collector_id=self.collector_id,
                observed_at=completed_at,
            ),
        )

    def _failure(
        self, attempted_at: datetime, *, code: str, message: str
    ) -> MonitoringSnapshot[T]:
        has_last_good_data = self._last_successful_data is not None
        return MonitoringSnapshot(
            source=self._source_status(
                status=SourceState.ERROR,
                freshness=FreshnessState.STALE
                if has_last_good_data
                else FreshnessState.UNKNOWN,
                collected_at=attempted_at,
                last_success_at=self._last_success_at,
                error=MonitoringError(code=code, message=message),
            ),
            data=self._last_successful_data,
            provenance=(
                DataProvenance(
                    source_id=self.source_id,
                    collector_id=self.collector_id,
                    observed_at=self._last_success_at,
                )
                if has_last_good_data and self._last_success_at
                else None
            ),
        )

    def _source_status(
        self,
        *,
        status: SourceState,
        freshness: FreshnessState,
        collected_at: datetime | None = None,
        last_success_at: datetime | None = None,
        error: MonitoringError | None = None,
    ) -> MonitoringSourceStatus:
        return MonitoringSourceStatus(
            source_id=self.source_id,
            source_name=self.source_name,
            source_type=self.source_type,
            status=status,
            freshness=freshness,
            collected_at=collected_at,
            last_success_at=last_success_at,
            error=error,
        )
