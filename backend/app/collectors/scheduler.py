from __future__ import annotations

import asyncio
import logging
import math
from collections.abc import Mapping

from app.collectors.orchestrator import CollectionOrchestrator
from app.collectors.registry import CollectorRegistry

logger = logging.getLogger("digijockyes.backend.collectors")


class CollectionScheduler:
    """Small in-process scheduler with one sequential loop per configured source."""

    def __init__(
        self,
        orchestrator: CollectionOrchestrator,
        registry: CollectorRegistry,
        intervals_seconds: Mapping[str, float],
    ) -> None:
        self._orchestrator = orchestrator
        self._registry = registry
        self._intervals = dict(intervals_seconds)
        for source_id, interval in self._intervals.items():
            if source_id not in registry:
                raise ValueError("A scheduler interval references an unknown source.")
            if (
                isinstance(interval, bool)
                or not isinstance(interval, (int, float))
                or not math.isfinite(interval)
                or interval <= 0
                or interval > 86_400
            ):
                raise ValueError(
                    "A scheduler interval must be between 0 and 86400 seconds."
                )
        self._stop_event: asyncio.Event | None = None
        self._tasks: dict[str, asyncio.Task[None]] = {}

    @property
    def running(self) -> bool:
        return any(not task.done() for task in self._tasks.values())

    async def start(self) -> None:
        if self.running:
            return
        self._tasks.clear()
        self._stop_event = asyncio.Event()
        for source_id, interval in self._intervals.items():
            collector = self._registry[source_id]
            if not collector.configured:
                continue
            self._tasks[source_id] = asyncio.create_task(
                self._run_source(source_id, interval, self._stop_event),
                name=f"monitoring-collection-{source_id}",
            )

    async def stop(self) -> None:
        event = self._stop_event
        tasks = tuple(self._tasks.values())
        if event is not None:
            event.set()
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
        self._tasks.clear()
        self._stop_event = None

    async def _run_source(
        self, source_id: str, interval_seconds: float, stop_event: asyncio.Event
    ) -> None:
        while not stop_event.is_set():
            try:
                await asyncio.wait_for(stop_event.wait(), timeout=interval_seconds)
                return
            except TimeoutError:
                pass
            try:
                await self._orchestrator.collect_source(source_id)
            except asyncio.CancelledError:
                raise
            except Exception:  # noqa: BLE001 - keep unrelated source schedules alive
                logger.warning(
                    "scheduled_collection_failed",
                    extra={
                        "event": "scheduled_collection_failed",
                        "source_id": source_id,
                    },
                )
