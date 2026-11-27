import asyncio

import pytest

from app.collectors.orchestrator import CollectionOrchestrator
from app.collectors.registry import CollectorRegistry
from app.collectors.scheduler import CollectionScheduler
from app.collectors.vps import VpsCollector
from app.schemas.monitoring import VpsMonitoringData


class ConfiguredVpsCollector(VpsCollector):
    configured = True

    def __init__(self, delay=0):
        super().__init__(timeout_seconds=1)
        self.delay = delay
        self.started = asyncio.Event()

    async def collect_data(self):
        self.started.set()
        if self.delay:
            await asyncio.sleep(self.delay)
        return VpsMonitoringData()


def test_scheduler_does_not_start_for_unconfigured_sources():
    async def run():
        registry = CollectorRegistry((VpsCollector(),))
        orchestrator = CollectionOrchestrator(registry)
        scheduler = CollectionScheduler(orchestrator, registry, {"vps": 0.01})
        await scheduler.start()
        await asyncio.sleep(0.03)
        await scheduler.stop()
        return scheduler, await orchestrator.metrics("vps")

    scheduler, metrics = asyncio.run(run())
    assert scheduler.running is False
    assert metrics[0].attempts == 0


def test_scheduler_waits_for_interval_then_collects_and_stops():
    async def run():
        collector = ConfiguredVpsCollector()
        registry = CollectorRegistry((collector,))
        orchestrator = CollectionOrchestrator(registry)
        scheduler = CollectionScheduler(orchestrator, registry, {"vps": 0.03})
        await scheduler.start()
        immediate_attempts = (await orchestrator.metrics("vps"))[0].attempts
        await asyncio.wait_for(collector.started.wait(), timeout=0.3)
        await scheduler.stop()
        return scheduler, immediate_attempts, await orchestrator.metrics("vps")

    scheduler, immediate_attempts, metrics = asyncio.run(run())
    assert immediate_attempts == 0
    assert scheduler.running is False
    assert metrics[0].attempts >= 1


def test_scheduler_shutdown_cancels_inflight_collection_cleanly():
    async def run():
        collector = ConfiguredVpsCollector(delay=1)
        registry = CollectorRegistry((collector,))
        orchestrator = CollectionOrchestrator(registry)
        scheduler = CollectionScheduler(orchestrator, registry, {"vps": 0.01})
        await scheduler.start()
        await asyncio.wait_for(collector.started.wait(), timeout=0.3)
        await scheduler.stop()
        return scheduler, await orchestrator.metrics("vps")

    scheduler, metrics = asyncio.run(run())
    assert scheduler.running is False
    assert metrics[0].cancelled == 1


def test_scheduler_rejects_unknown_sources_and_invalid_intervals():
    registry = CollectorRegistry((VpsCollector(),))
    orchestrator = CollectionOrchestrator(registry)
    with pytest.raises(ValueError):
        CollectionScheduler(orchestrator, registry, {"unknown": 30})
    with pytest.raises(ValueError):
        CollectionScheduler(orchestrator, registry, {"vps": 0})
