from __future__ import annotations

import math
import re
from collections.abc import Iterator, Mapping
from datetime import timedelta
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field

from app.collectors.base import BaseCollector
from app.collectors.hermes import HermesCollector
from app.collectors.ninerouter import NineRouterCollector
from app.collectors.vps import VpsCollector
from app.schemas.common import APIModel, SourceType


class CollectorRegistrationError(ValueError):
    """Raised when a collector cannot be safely registered."""


class CollectorDescriptor(APIModel):
    source_id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9_-]+$")
    source_name: str = Field(min_length=1, max_length=120)
    source_type: SourceType
    collector_id: str = Field(min_length=1, max_length=100)
    configured: bool
    timeout_seconds: float = Field(gt=0, le=120)


class CollectorRegistry(Mapping[str, BaseCollector[Any]]):
    """Validated source registry that remains readable as a mapping."""

    def __init__(self, collectors: tuple[BaseCollector[Any], ...] = ()) -> None:
        self._collectors: dict[str, BaseCollector[Any]] = {}
        for collector in collectors:
            self.register(collector)

    def register(self, collector: BaseCollector[Any]) -> None:
        if not isinstance(collector, BaseCollector):
            raise CollectorRegistrationError("A registered source must be a collector.")
        if not isinstance(collector.source_id, str) or not re.fullmatch(
            r"[a-z0-9_-]{1,64}", collector.source_id
        ):
            raise CollectorRegistrationError("The collector source ID is invalid.")
        if not isinstance(collector.source_type, SourceType):
            raise CollectorRegistrationError("The collector source type is invalid.")
        if not isinstance(collector.configured, bool):
            raise CollectorRegistrationError(
                "The collector configuration state is invalid."
            )
        if (
            not isinstance(collector.source_name, str)
            or not collector.source_name.strip()
            or len(collector.source_name) > 120
        ):
            raise CollectorRegistrationError("The collector source name is invalid.")
        if not isinstance(collector.data_model, type) or not issubclass(
            collector.data_model, BaseModel
        ):
            raise CollectorRegistrationError(
                "The collector must declare a Pydantic data model."
            )
        if not isinstance(collector.collector_id, str) or not re.fullmatch(
            r"[A-Za-z0-9._:-]{1,100}", collector.collector_id
        ):
            raise CollectorRegistrationError("The collector identity is invalid.")
        if (
            not isinstance(collector.timeout_seconds, (int, float))
            or not math.isfinite(collector.timeout_seconds)
            or collector.timeout_seconds <= 0
            or collector.timeout_seconds > 120
        ):
            raise CollectorRegistrationError("The collector timeout is invalid.")
        if collector.source_id in self._collectors:
            raise CollectorRegistrationError(
                "A collector is already registered for this source ID."
            )
        self._collectors[collector.source_id] = collector

    def get_collector(self, source_id: str) -> BaseCollector[Any] | None:
        return self._collectors.get(source_id)

    def describe(self, source_id: str) -> CollectorDescriptor | None:
        collector = self.get_collector(source_id)
        if collector is None:
            return None
        return CollectorDescriptor(
            source_id=collector.source_id,
            source_name=collector.source_name,
            source_type=collector.source_type,
            collector_id=collector.collector_id,
            configured=collector.configured,
            timeout_seconds=collector.timeout_seconds,
        )

    def list_collectors(
        self, *, configured_only: bool = False
    ) -> tuple[CollectorDescriptor, ...]:
        return tuple(
            descriptor
            for source_id in self
            if (descriptor := self.describe(source_id)) is not None
            and (descriptor.configured or not configured_only)
        )

    def __getitem__(self, source_id: str) -> BaseCollector[Any]:
        return self._collectors[source_id]

    def __iter__(self) -> Iterator[str]:
        return iter(self._collectors)

    def __len__(self) -> int:
        return len(self._collectors)


def build_collector_registry(
    timeout_seconds: float,
    *,
    enabled_sources: tuple[str, ...] = (),
    hermes_home: Path | None = None,
    hermes_active_window_seconds: float = 900,
    ninerouter_database_path: Path | None = None,
    ninerouter_api_url: str = "http://127.0.0.1:20128",
    ninerouter_window_hours: int = 24,
) -> CollectorRegistry:
    """Create isolated source collectors; only listed sources may collect.

    A collector is always registered so its contract stays visible in metadata,
    but ``configured`` stays false unless its ID appears in ``enabled_sources``.
    """
    enabled = set(enabled_sources)
    collectors = (
        VpsCollector(timeout_seconds=timeout_seconds, configured="vps" in enabled),
        HermesCollector(
            timeout_seconds=timeout_seconds,
            hermes_home=hermes_home,
            active_window=timedelta(seconds=hermes_active_window_seconds),
            configured="hermes" in enabled,
        ),
        NineRouterCollector(
            timeout_seconds=timeout_seconds,
            database_path=ninerouter_database_path,
            api_url=ninerouter_api_url,
            window_hours=ninerouter_window_hours,
            configured="ninerouter" in enabled,
        ),
    )
    return CollectorRegistry(collectors)
