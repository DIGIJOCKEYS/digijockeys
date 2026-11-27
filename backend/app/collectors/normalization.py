from __future__ import annotations

import math
from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any

from pydantic import ValidationError

from app.collectors.base import BaseCollector
from app.schemas.common import (
    FreshnessState,
    MonitoringError,
    MonitoringSnapshot,
    MonitoringSourceStatus,
    SourceState,
)


class SnapshotNormalizationError(ValueError):
    """A collector snapshot failed safe validation or normalization."""


class FreshnessEvaluator:
    """Evaluate data freshness from observed timestamps, separately from health."""

    def __init__(
        self,
        *,
        default_threshold_seconds: float = 300,
        thresholds_seconds: Mapping[str, float] | None = None,
    ) -> None:
        self._validate_threshold(default_threshold_seconds)
        self._default_threshold_seconds = default_threshold_seconds
        self._thresholds_seconds = dict(thresholds_seconds or {})
        for source_id, threshold in self._thresholds_seconds.items():
            if not source_id or len(source_id) > 64:
                raise ValueError("Freshness threshold source ID is invalid.")
            self._validate_threshold(threshold)

    @staticmethod
    def _validate_threshold(value: float) -> None:
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not math.isfinite(value)
            or value <= 0
            or value > 86_400
        ):
            raise ValueError("Freshness threshold must be between 0 and 86400 seconds.")

    def evaluate(
        self,
        source: MonitoringSourceStatus,
        *,
        has_data: bool,
        now: datetime,
    ) -> FreshnessState:
        if source.status is SourceState.NOT_CONFIGURED:
            return FreshnessState.UNKNOWN
        if source.status is SourceState.ERROR:
            return FreshnessState.STALE if has_data else FreshnessState.UNKNOWN
        if not has_data:
            return FreshnessState.UNKNOWN

        observed_at = source.last_success_at
        if observed_at is None and source.status is SourceState.CONNECTED:
            observed_at = source.collected_at
        if observed_at is None:
            return FreshnessState.UNKNOWN

        threshold = self._thresholds_seconds.get(
            source.source_id, self._default_threshold_seconds
        )
        age_seconds = max(0.0, (now - observed_at).total_seconds())
        return (
            FreshnessState.FRESH if age_seconds <= threshold else FreshnessState.STALE
        )


class SnapshotNormalizer:
    """Validate collector snapshots and normalize all aware timestamps to UTC."""

    def __init__(self, freshness: FreshnessEvaluator | None = None) -> None:
        self._freshness = freshness or FreshnessEvaluator()

    def normalize(
        self,
        collector: BaseCollector[Any],
        snapshot: MonitoringSnapshot[Any],
        *,
        now: datetime | None = None,
    ) -> MonitoringSnapshot[Any]:
        if collector.data_model is None:
            raise SnapshotNormalizationError("Collector data model is missing.")
        if not isinstance(snapshot, MonitoringSnapshot):
            raise SnapshotNormalizationError("Collector result is not a snapshot.")

        normalized_now = self._normalize_datetime(now or datetime.now(UTC))
        payload = self._normalize_value(snapshot.model_dump(mode="python"))
        try:
            model = MonitoringSnapshot[collector.data_model]
            validated = model.model_validate(payload)
        except (ValidationError, TypeError, ValueError):
            raise SnapshotNormalizationError(
                "Collector result did not match its declared schema."
            ) from None

        if (
            validated.source.source_id != collector.source_id
            or validated.source.source_name != collector.source_name
            or validated.source.source_type is not collector.source_type
        ):
            raise SnapshotNormalizationError(
                "Collector result source identity did not match its registration."
            )
        if validated.provenance is not None and (
            validated.provenance.source_id != collector.source_id
            or validated.provenance.collector_id != collector.collector_id
        ):
            raise SnapshotNormalizationError(
                "Collector result provenance did not match its registration."
            )

        validated.source.freshness = self._freshness.evaluate(
            validated.source,
            has_data=validated.data is not None,
            now=normalized_now,
        )
        return validated

    def failure_snapshot(
        self,
        collector: BaseCollector[Any],
        *,
        attempted_at: datetime,
        code: str,
        message: str,
    ) -> MonitoringSnapshot[Any]:
        if collector.data_model is None:
            raise SnapshotNormalizationError("Collector data model is missing.")
        model = MonitoringSnapshot[collector.data_model]
        safe_attempt = self._normalize_datetime(attempted_at)
        return model.model_validate(
            {
                "source": {
                    "source_id": collector.source_id,
                    "source_name": collector.source_name,
                    "source_type": collector.source_type,
                    "status": SourceState.ERROR,
                    "freshness": FreshnessState.UNKNOWN,
                    "collected_at": safe_attempt,
                    "error": MonitoringError(code=code, message=message),
                }
            }
        )

    @classmethod
    def _normalize_value(cls, value: Any) -> Any:
        if isinstance(value, datetime):
            return cls._normalize_datetime(value)
        if isinstance(value, dict):
            return {key: cls._normalize_value(item) for key, item in value.items()}
        if isinstance(value, list):
            return [cls._normalize_value(item) for item in value]
        if isinstance(value, tuple):
            return tuple(cls._normalize_value(item) for item in value)
        return value

    @staticmethod
    def _normalize_datetime(value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise SnapshotNormalizationError(
                "Collector timestamps must include a timezone."
            )
        return value.astimezone(UTC)
