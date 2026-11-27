import asyncio

from pydantic import NonNegativeInt

from app.collectors import HermesCollector, NineRouterCollector, VpsCollector
from app.collectors.base import BaseCollector
from app.schemas.common import APIModel, FreshnessState, SourceState, SourceType


class SampleData(APIModel):
    count: NonNegativeInt


class SampleCollector(BaseCollector[SampleData]):
    source_id = "sample"
    source_name = "Sample source"
    source_type = SourceType.COLLECTOR
    collector_id = "sample-read-only"
    configured = True
    data_model = SampleData

    def __init__(self, outcomes, timeout_seconds=1):
        super().__init__(timeout_seconds)
        self.outcomes = iter(outcomes)

    async def collect_data(self):
        outcome = next(self.outcomes)
        if isinstance(outcome, BaseException):
            raise outcome
        if isinstance(outcome, float):
            await asyncio.sleep(outcome)
        return outcome


class SlowCollector(SampleCollector):
    async def collect_data(self):
        await asyncio.sleep(0.1)
        return SampleData(count=1)


class InvalidDataCollector(SampleCollector):
    async def collect_data(self):
        return {"count": -1}


def test_source_collectors_are_honestly_not_configured():
    async def run():
        return await asyncio.gather(
            VpsCollector().collect(),
            HermesCollector().collect(),
            NineRouterCollector().collect(),
        )

    results = asyncio.run(run())

    assert [result.source.status for result in results] == [
        SourceState.NOT_CONFIGURED
    ] * 3
    assert [result.source.freshness for result in results] == [
        FreshnessState.UNKNOWN
    ] * 3
    assert all(result.source.collected_at is None for result in results)
    assert all(result.data is None for result in results)


def test_collector_success_returns_timestamps_and_provenance():
    result = asyncio.run(SampleCollector([SampleData(count=2)]).collect())

    assert result.source.status is SourceState.CONNECTED
    assert result.source.freshness is FreshnessState.FRESH
    assert result.source.collected_at is not None
    assert result.source.last_success_at is not None
    assert result.data.count == 2
    assert result.provenance.collector_id == "sample-read-only"


def test_timeout_is_reported_without_exception_details():
    result = asyncio.run(SlowCollector([], timeout_seconds=0.01).collect())

    assert result.source.status is SourceState.ERROR
    assert result.source.freshness is FreshnessState.UNKNOWN
    assert result.source.error.code == "collection_timeout"
    assert "0.01" not in result.source.error.message
    assert result.data is None


def test_collector_validates_source_data_before_returning_it():
    result = asyncio.run(InvalidDataCollector([]).collect())

    assert result.source.status is SourceState.ERROR
    assert result.source.error.code == "collection_failed"
    assert result.data is None


def test_failed_refresh_preserves_last_good_data_as_stale():
    async def run():
        collector = SampleCollector(
            [SampleData(count=7), RuntimeError("token=private")]
        )
        first = await collector.collect()
        second = await collector.collect()
        return first, second

    first, second = asyncio.run(run())

    assert first.source.status is SourceState.CONNECTED
    assert second.source.status is SourceState.ERROR
    assert second.source.freshness is FreshnessState.STALE
    assert second.source.error.code == "collection_failed"
    assert second.data == first.data
    assert second.source.last_success_at == first.source.last_success_at


def test_one_collector_failure_does_not_stop_another():
    async def run():
        broken = SampleCollector([RuntimeError("unavailable")])
        healthy = SampleCollector([SampleData(count=3)])
        return await asyncio.gather(broken.collect(), healthy.collect())

    failed, successful = asyncio.run(run())

    assert failed.source.status is SourceState.ERROR
    assert successful.source.status is SourceState.CONNECTED
    assert successful.data.count == 3
