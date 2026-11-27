from __future__ import annotations

from decimal import Decimal
from typing import Literal

from pydantic import (
    AwareDatetime,
    Field,
    NonNegativeFloat,
    NonNegativeInt,
    PositiveInt,
    model_validator,
)

from app.schemas.common import (
    APIModel,
    DataProvenance,
    MonitoringSnapshot,
    ServiceHealth,
)


class Utilization(APIModel):
    utilization_percent: float | None = Field(default=None, ge=0, le=100)


class OperatingSystemInfo(APIModel):
    name: str | None = Field(default=None, max_length=120)
    version: str | None = Field(default=None, max_length=120)
    architecture: str | None = Field(default=None, max_length=64)


class CpuMetrics(Utilization):
    logical_processors: PositiveInt | None = None
    load_average_1m: NonNegativeFloat | None = None


class MemoryMetrics(Utilization):
    total_bytes: NonNegativeInt | None = None
    used_bytes: NonNegativeInt | None = None
    available_bytes: NonNegativeInt | None = None

    @model_validator(mode="after")
    def validate_memory_values(self) -> MemoryMetrics:
        if (
            self.total_bytes is not None
            and self.used_bytes is not None
            and self.used_bytes > self.total_bytes
        ):
            raise ValueError("used_bytes cannot exceed total_bytes.")
        if (
            self.total_bytes is not None
            and self.available_bytes is not None
            and self.available_bytes > self.total_bytes
        ):
            raise ValueError("available_bytes cannot exceed total_bytes.")
        return self


class StorageVolumeMetrics(Utilization):
    volume_id: str = Field(min_length=1, max_length=120)
    filesystem: str | None = Field(default=None, max_length=64)
    total_bytes: NonNegativeInt | None = None
    used_bytes: NonNegativeInt | None = None

    @model_validator(mode="after")
    def validate_volume_values(self) -> StorageVolumeMetrics:
        if (
            self.total_bytes is not None
            and self.used_bytes is not None
            and self.used_bytes > self.total_bytes
        ):
            raise ValueError("used_bytes cannot exceed total_bytes.")
        return self


class NetworkInterfaceMetrics(APIModel):
    interface_id: str = Field(min_length=1, max_length=64)
    received_bytes: NonNegativeInt | None = None
    transmitted_bytes: NonNegativeInt | None = None


class VpsMonitoringData(APIModel):
    health: ServiceHealth = ServiceHealth.UNKNOWN
    operating_system: OperatingSystemInfo | None = None
    cpu: CpuMetrics | None = None
    memory: MemoryMetrics | None = None
    storage: list[StorageVolumeMetrics] | None = None
    uptime_seconds: NonNegativeInt | None = None
    network: list[NetworkInterfaceMetrics] | None = None


class AgentSessionInfo(APIModel):
    session_id: str | None = Field(default=None, max_length=200)
    started_at: AwareDatetime | None = None
    last_activity_at: AwareDatetime | None = None


class AgentIdentity(APIModel):
    agent_id: str = Field(min_length=1, max_length=160)
    profile_id: str | None = Field(default=None, max_length=160)
    display_name: str | None = Field(default=None, max_length=160)
    registered: bool | None = None


class AttributedTask(APIModel):
    task_id: str = Field(min_length=1, max_length=200)
    title: str | None = Field(default=None, max_length=500)
    provenance: DataProvenance


class HermesAgentRecord(APIModel):
    identity: AgentIdentity
    status: Literal["working", "reviewing", "collaborating", "idle", "unknown"] = (
        "unknown"
    )
    current_task: AttributedTask | None = None
    session: AgentSessionInfo | None = None
    model_id: str | None = Field(default=None, max_length=200)
    last_activity_at: AwareDatetime | None = None
    provenance: DataProvenance


class HermesGatewayState(APIModel):
    health: ServiceHealth = ServiceHealth.UNKNOWN
    observed_at: AwareDatetime | None = None
    provenance: DataProvenance | None = None


class HermesScheduledJob(APIModel):
    """A cron job as declared in a profile's ``cron/jobs.json``.

    Only fields the scheduler itself owns are exposed. The prompt and any
    delivery target are deliberately omitted: they can contain operator
    instructions and chat identifiers that a read-only dashboard has no
    business showing.
    """

    job_id: str = Field(min_length=1, max_length=160)
    name: str | None = Field(default=None, max_length=200)
    schedule: str | None = Field(default=None, max_length=120)
    enabled: bool = True
    state: str | None = Field(default=None, max_length=40)
    next_run_at: AwareDatetime | None = None
    last_run_at: AwareDatetime | None = None
    last_status: str | None = Field(default=None, max_length=40)
    profile_id: str | None = Field(default=None, max_length=160)


class HermesMonitoringData(APIModel):
    gateway: HermesGatewayState | None = None
    agents: list[HermesAgentRecord] | None = None
    scheduled_jobs: list[HermesScheduledJob] | None = None


class ProviderModelInfo(APIModel):
    provider_id: str = Field(min_length=1, max_length=160)
    model_id: str | None = Field(default=None, max_length=200)
    health: ServiceHealth = ServiceHealth.UNKNOWN


class RequestStatistics(APIModel):
    window_started_at: AwareDatetime | None = None
    window_ended_at: AwareDatetime | None = None
    request_count: NonNegativeInt | None = None
    success_count: NonNegativeInt | None = None
    failure_count: NonNegativeInt | None = None

    @model_validator(mode="after")
    def validate_request_counts(self) -> RequestStatistics:
        if (
            self.request_count is not None
            and self.success_count is not None
            and self.failure_count is not None
            and self.success_count + self.failure_count > self.request_count
        ):
            raise ValueError(
                "success_count and failure_count cannot exceed request_count."
            )
        if (
            self.window_started_at
            and self.window_ended_at
            and self.window_ended_at < self.window_started_at
        ):
            raise ValueError("window_ended_at cannot be before window_started_at.")
        return self


class TokenUsage(APIModel):
    input_tokens: NonNegativeInt | None = None
    output_tokens: NonNegativeInt | None = None
    total_tokens: NonNegativeInt | None = None


class UsageCost(APIModel):
    amount: Decimal | None = Field(default=None, ge=0, max_digits=18, decimal_places=6)
    currency: str | None = Field(
        default=None, min_length=3, max_length=3, pattern=r"^[A-Z]{3}$"
    )
    estimated: bool
    source_note: str | None = Field(default=None, max_length=240)

    @model_validator(mode="after")
    def validate_currency(self) -> UsageCost:
        if self.amount is not None and self.currency is None:
            raise ValueError("currency is required when amount is available.")
        return self


class ErrorStatistics(APIModel):
    error_count: NonNegativeInt | None = None
    error_rate_percent: float | None = Field(default=None, ge=0, le=100)


class LatencyStatistics(APIModel):
    average_ms: NonNegativeFloat | None = None
    p50_ms: NonNegativeFloat | None = None
    p95_ms: NonNegativeFloat | None = None


class NineRouterMonitoringData(APIModel):
    service_health: ServiceHealth = ServiceHealth.UNKNOWN
    providers: list[ProviderModelInfo] | None = None
    requests: RequestStatistics | None = None
    token_usage: TokenUsage | None = None
    costs: UsageCost | None = None
    errors: ErrorStatistics | None = None
    latency: LatencyStatistics | None = None


VpsSnapshot = MonitoringSnapshot[VpsMonitoringData]
HermesSnapshot = MonitoringSnapshot[HermesMonitoringData]
NineRouterSnapshot = MonitoringSnapshot[NineRouterMonitoringData]
