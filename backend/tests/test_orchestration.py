import asyncio
from datetime import UTC, datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.collectors.normalization import (
    FreshnessEvaluator,
    SnapshotNormalizationError,
    SnapshotNormalizer,
)
from app.collectors.orchestrator import (
    CollectionOrchestrator,
    CollectionStatus,
    PersistenceStatus,
    UnknownCollectorError,
)
from app.collectors.registry import CollectorRegistrationError, CollectorRegistry
from app.collectors.vps import VpsCollector
from app.schemas.common import (
    DataProvenance,
    FreshnessState,
    MonitoringSourceStatus,
    ServiceHealth,
    SourceState,
    SourceType,
)
from app.schemas.monitoring import CpuMetrics, VpsMonitoringData, VpsSnapshot


def make_data() -> VpsMonitoringData:
    return VpsMonitoringData(
        health=ServiceHealth.UNKNOWN,
        cpu=CpuMetrics(utilization_percent=0),
    )


class ProbeCollector(VpsCollector):
    configured = True

    def __init__(
        self, outcome=None, *, timeout_seconds=0.5, source_id=None, started=None
    ):
        super().__init__(timeout_seconds=timeout_seconds)
        if source_id is not None:
            self.source_id = source_id
            self.source_name = f"Test {source_id}"
            self.collector_id = f"test-{source_id}"
        self.outcome = outcome
        self.started = started

    async def collect_data(self):
        if self.started is not None:
            self.started.set()
        if isinstance(self.outcome, (int, float)):
            await asyncio.sleep(self.outcome)
        if isinstance(self.outcome, BaseException):
            raise self.outcome
        return (
            self.outcome if isinstance(self.outcome, VpsMonitoringData) else make_data()
        )


class FakeRepository:
    def __init__(self, *, error=None):
        self.error = error
        self.calls = []

    async def append(self, snapshot):
        if self.error is not None:
            raise self.error
        self.calls.append(snapshot)
        return SimpleNamespace(id=uuid4())


def test_registry_prevents_duplicate_registration_and_reports_configuration():
    first = VpsCollector()
    with pytest.raises(CollectorRegistrationError):
        CollectorRegistry((first, VpsCollector()))

    registry = CollectorRegistry((first,))
    assert registry.get_collector("vps") is first
    assert registry.describe("vps").configured is False
    assert registry.list_collectors(configured_only=True) == ()


def test_normalizer_converts_timestamps_to_utc_and_preserves_zero_and_null():
    collector = VpsCollector()
    offset = timezone(timedelta(hours=5, minutes=30))
    observed = datetime(2026, 11, 28, 12, 0, tzinfo=offset)
    snapshot = VpsSnapshot(
        source=MonitoringSourceStatus(
            source_id="vps",
            source_name="VPS infrastructure",
            source_type=SourceType.VPS_INFRASTRUCTURE,
            status=SourceState.CONNECTED,
            freshness=FreshnessState.UNKNOWN,
            collected_at=observed,
            last_success_at=observed,
        ),
        data=make_data(),
        provenance=DataProvenance(
            source_id="vps", collector_id="vps-read-only", observed_at=observed
        ),
    )

    result = SnapshotNormalizer().normalize(
        collector,
        snapshot,
        now=datetime(2026, 11, 28, 6, 30, tzinfo=UTC),
    )

    assert result.source.collected_at.utcoffset().total_seconds() == 0
    assert result.source.collected_at.hour == 6
    assert result.provenance.observed_at.utcoffset().total_seconds() == 0
    assert result.data.cpu.utilization_percent == 0
    assert result.data.memory is None
    assert result.source.freshness is FreshnessState.FRESH


def test_normalizer_rejects_naive_timestamps_and_wrong_source_identity():
    collector = VpsCollector()
    snapshot = asyncio.run(collector.collect())
    snapshot.source.collected_at = datetime(2026, 1, 1)
    snapshot.source.status = SourceState.CONNECTED
    snapshot.data = make_data()

    with pytest.raises(SnapshotNormalizationError):
        SnapshotNormalizer().normalize(collector, snapshot)

    wrong_source = VpsSnapshot(
        source=MonitoringSourceStatus(
            source_id="other-vps",
            source_name="VPS infrastructure",
            source_type=SourceType.VPS_INFRASTRUCTURE,
            status=SourceState.CONNECTED,
            freshness=FreshnessState.FRESH,
            collected_at=datetime.now(UTC),
        ),
        data=make_data(),
    )
    with pytest.raises(SnapshotNormalizationError):
        SnapshotNormalizer().normalize(collector, wrong_source)


def test_normalizer_rejects_malformed_source_data():
    collector = VpsCollector()
    now = datetime.now(UTC)
    cpu = CpuMetrics(utilization_percent=0).model_copy(
        update={"utilization_percent": 110}
    )
    malformed_data = make_data().model_copy(update={"cpu": cpu})
    snapshot = VpsSnapshot(
        source=MonitoringSourceStatus(
            source_id="vps",
            source_name="VPS infrastructure",
            source_type=SourceType.VPS_INFRASTRUCTURE,
            status=SourceState.CONNECTED,
            freshness=FreshnessState.FRESH,
            collected_at=now,
            last_success_at=now,
        ),
        data=malformed_data,
    )

    with pytest.raises(SnapshotNormalizationError):
        SnapshotNormalizer().normalize(collector, snapshot)


def test_freshness_uses_source_threshold_and_keeps_health_separate():
    evaluator = FreshnessEvaluator(
        default_threshold_seconds=300, thresholds_seconds={"vps": 5}
    )
    now = datetime.now(UTC)
    source = MonitoringSourceStatus(
        source_id="vps",
        source_name="VPS infrastructure",
        source_type=SourceType.VPS_INFRASTRUCTURE,
        status=SourceState.DISCONNECTED,
        freshness=FreshnessState.UNKNOWN,
        collected_at=now - timedelta(seconds=20),
        last_success_at=now - timedelta(seconds=20),
    )

    assert evaluator.evaluate(source, has_data=True, now=now) is FreshnessState.STALE
    source.status = SourceState.NOT_CONFIGURED
    assert evaluator.evaluate(source, has_data=True, now=now) is FreshnessState.UNKNOWN
    source.status = SourceState.CONNECTED
    assert evaluator.evaluate(source, has_data=False, now=now) is FreshnessState.UNKNOWN


def test_orchestrator_collects_independently_and_aggregates_results():
    async def run():
        registry = CollectorRegistry(
            (
                ProbeCollector(RuntimeError("token=must-not-escape")),
                ProbeCollector(make_data(), source_id="vps-second"),
            )
        )
        orchestrator = CollectionOrchestrator(registry)
        result = await orchestrator.collect_sources(tuple(registry), persist=False)
        metrics = await orchestrator.metrics("vps")
        return result, metrics

    result, metrics = asyncio.run(run())

    assert result.summary.total == 2
    assert result.summary.succeeded == 1
    assert result.summary.failed == 1
    assert result.results[0].collection_error.message == (
        "The monitoring source could not be collected."
    )
    assert result.results[0].persistence_status is PersistenceStatus.NOT_REQUESTED
    assert metrics[0].failures == 1
    assert metrics[0].attempts == 1


def test_orchestrator_times_out_and_unknown_sources_are_rejected():
    async def run():
        registry = CollectorRegistry((ProbeCollector(0.2, timeout_seconds=0.02),))
        orchestrator = CollectionOrchestrator(registry)
        timed_out = await orchestrator.collect_source("vps", persist=False)
        with pytest.raises(UnknownCollectorError):
            await orchestrator.collect_source("missing")
        return timed_out, await orchestrator.metrics("vps")

    result, metrics = asyncio.run(run())
    assert result.status is CollectionStatus.TIMED_OUT
    assert result.snapshot.source.error.code == "collection_timeout"
    assert metrics[0].timeouts == 1
    assert metrics[0].failures == 1


def test_orchestrator_preserves_last_good_data_as_stale_after_refresh_failure():
    class FlakyCollector(ProbeCollector):
        def __init__(self):
            super().__init__()
            self.outcomes = [make_data(), RuntimeError("private failure")]

        async def collect_data(self):
            outcome = self.outcomes.pop(0)
            if isinstance(outcome, BaseException):
                raise outcome
            return outcome

    async def run():
        orchestrator = CollectionOrchestrator(CollectorRegistry((FlakyCollector(),)))
        first = await orchestrator.collect_source("vps", persist=False)
        second = await orchestrator.collect_source("vps", persist=False)
        return first, second

    first, second = asyncio.run(run())
    assert first.status is CollectionStatus.SUCCEEDED
    assert second.status is CollectionStatus.FAILED
    assert second.snapshot.source.freshness is FreshnessState.STALE
    assert second.snapshot.data == first.snapshot.data
    assert (
        second.snapshot.source.last_success_at == first.snapshot.source.last_success_at
    )


def test_same_source_concurrent_run_is_skipped_without_overlap():
    async def run():
        started = asyncio.Event()
        registry = CollectorRegistry((ProbeCollector(0.08, started=started),))
        orchestrator = CollectionOrchestrator(registry)
        first = asyncio.create_task(orchestrator.collect_source("vps", persist=False))
        await started.wait()
        duplicate = await orchestrator.collect_source("vps", persist=False)
        completed = await first
        metrics = await orchestrator.metrics("vps")
        return completed, duplicate, metrics

    completed, duplicate, metrics = asyncio.run(run())
    assert completed.status is CollectionStatus.SUCCEEDED
    assert duplicate.status is CollectionStatus.SKIPPED
    assert duplicate.collection_error.code == "collection_in_progress"
    assert metrics[0].attempts == 1
    assert metrics[0].skipped == 1


def test_global_concurrency_is_bounded():
    async def run():
        state = {"active": 0, "maximum": 0}

        class ConcurrentCollector(ProbeCollector):
            async def collect_data(self):
                state["active"] += 1
                state["maximum"] = max(state["maximum"], state["active"])
                await asyncio.sleep(0.02)
                state["active"] -= 1
                return make_data()

        registry = CollectorRegistry(
            (
                ConcurrentCollector(source_id="vps-one"),
                ConcurrentCollector(source_id="vps-two"),
            )
        )
        orchestrator = CollectionOrchestrator(registry, max_concurrent=1)
        result = await orchestrator.collect_sources(tuple(registry), persist=False)
        return result, state

    result, state = asyncio.run(run())
    assert result.summary.succeeded == 2
    assert state["maximum"] == 1


def test_persistence_is_append_only_optional_and_separate_from_collection():
    async def run():
        repository = FakeRepository()
        registry = CollectorRegistry((ProbeCollector(make_data()),))
        orchestrator = CollectionOrchestrator(registry, repository=repository)
        persisted = await orchestrator.collect_source("vps")

        missing_repository = await CollectionOrchestrator(
            CollectorRegistry((ProbeCollector(make_data()),))
        ).collect_source("vps")

        broken_repository = FakeRepository(error=RuntimeError("private DB detail"))
        broken = await CollectionOrchestrator(
            CollectorRegistry((ProbeCollector(make_data()),)),
            repository=broken_repository,
        ).collect_source("vps")
        unconfigured = await CollectionOrchestrator(
            CollectorRegistry((VpsCollector(),)), repository=repository
        ).collect_source("vps")
        return persisted, missing_repository, broken, unconfigured, repository

    persisted, missing_repository, broken, unconfigured, repository = asyncio.run(run())
    assert persisted.status is CollectionStatus.SUCCEEDED
    assert persisted.persistence_status is PersistenceStatus.PERSISTED
    assert persisted.persisted_record_id is not None
    assert len(repository.calls) == 1
    assert missing_repository.status is CollectionStatus.SUCCEEDED
    assert missing_repository.persistence_status is PersistenceStatus.NOT_CONFIGURED
    assert missing_repository.persistence_error.code == "persistence_not_configured"
    assert broken.status is CollectionStatus.SUCCEEDED
    assert broken.persistence_status is PersistenceStatus.FAILED
    assert broken.persistence_error.code == "persistence_failed"
    assert "private DB detail" not in broken.model_dump_json()
    assert unconfigured.status is CollectionStatus.NOT_CONFIGURED
    assert unconfigured.persistence_status is PersistenceStatus.SKIPPED


def test_unconfigured_sources_are_not_collected_by_collect_configured():
    async def run():
        orchestrator = CollectionOrchestrator(CollectorRegistry((VpsCollector(),)))
        return await orchestrator.collect_configured()

    result = asyncio.run(run())
    assert result.summary.total == 0
    assert result.results == ()


def test_failure_metrics_and_zero_values_do_not_collapse_to_missing():
    async def run():
        registry = CollectorRegistry((ProbeCollector(make_data()),))
        result = await CollectionOrchestrator(registry).collect_source(
            "vps", persist=False
        )
        return result

    result = asyncio.run(run())
    assert result.snapshot.data.cpu.utilization_percent == 0
    assert result.snapshot.data.memory is None
