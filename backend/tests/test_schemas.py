from datetime import UTC, datetime
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.schemas.common import (
    FreshnessState,
    MonitoringSourceStatus,
    ServiceHealth,
    SourceState,
    SourceType,
)
from app.schemas.monitoring import (
    AgentIdentity,
    CpuMetrics,
    HermesAgentRecord,
    HermesGatewayState,
    HermesMonitoringData,
    MemoryMetrics,
    RequestStatistics,
    TokenUsage,
    UsageCost,
    VpsMonitoringData,
)


def test_source_connection_and_data_freshness_are_independent():
    source = MonitoringSourceStatus(
        source_id="vps",
        source_name="VPS infrastructure",
        source_type=SourceType.VPS_INFRASTRUCTURE,
        status=SourceState.CONNECTED,
        freshness=FreshnessState.STALE,
        collected_at=datetime.now(UTC),
    )

    assert source.status is SourceState.CONNECTED
    assert source.freshness is FreshnessState.STALE


def test_unknown_and_unavailable_values_remain_null_not_zero():
    data = VpsMonitoringData(cpu=CpuMetrics(), memory=MemoryMetrics())

    assert data.health is ServiceHealth.UNKNOWN
    assert data.cpu.utilization_percent is None
    assert data.memory.total_bytes is None
    assert data.uptime_seconds is None
    assert data.storage is None


def test_utilization_and_memory_ranges_are_validated():
    with pytest.raises(ValidationError):
        CpuMetrics(utilization_percent=100.1)
    with pytest.raises(ValidationError):
        MemoryMetrics(total_bytes=100, used_bytes=101)
    with pytest.raises(ValidationError):
        MemoryMetrics(utilization_percent=-1)


def test_agent_and_gateway_states_are_separate_and_provenanced():
    observed_at = datetime.now(UTC)
    record = HermesAgentRecord(
        identity=AgentIdentity(agent_id="verified-id", registered=True),
        status="unknown",
        provenance={
            "source_id": "hermes",
            "collector_id": "hermes-read-only",
            "observed_at": observed_at,
        },
    )
    data = HermesMonitoringData(
        gateway=HermesGatewayState(health=ServiceHealth.UNHEALTHY), agents=[record]
    )

    assert data.gateway.health is ServiceHealth.UNHEALTHY
    assert data.agents[0].status == "unknown"
    assert data.agents[0].current_task is None
    assert data.agents[0].provenance.source_id == "hermes"


def test_metrics_reject_negative_counts_and_invalid_windows():
    with pytest.raises(ValidationError):
        TokenUsage(input_tokens=-1)
    with pytest.raises(ValidationError):
        RequestStatistics(request_count=4, success_count=3, failure_count=2)
    with pytest.raises(ValidationError):
        RequestStatistics(
            window_started_at=datetime(2026, 1, 2, tzinfo=UTC),
            window_ended_at=datetime(2026, 1, 1, tzinfo=UTC),
        )


def test_cost_schema_distinguishes_missing_from_zero_and_requires_currency():
    missing = UsageCost(amount=None, currency=None, estimated=True)
    zero = UsageCost(amount=Decimal(0), currency="USD", estimated=False)

    assert missing.amount is None
    assert zero.amount == Decimal(0)
    with pytest.raises(ValidationError):
        UsageCost(amount=Decimal("1.25"), currency=None, estimated=True)


def test_monitoring_timestamps_must_be_timezone_aware():
    with pytest.raises(ValidationError):
        MonitoringSourceStatus(
            source_id="vps",
            source_name="VPS infrastructure",
            source_type=SourceType.VPS_INFRASTRUCTURE,
            status=SourceState.CONNECTED,
            freshness=FreshnessState.FRESH,
            collected_at=datetime(2026, 1, 1),
        )


def test_monitoring_errors_redact_secret_values():
    from app.schemas.common import MonitoringError

    error = MonitoringError(code="source_error", message="token=private-value")

    assert "private-value" not in error.message
