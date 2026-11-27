from __future__ import annotations

from decimal import Decimal
from enum import StrEnum
from typing import Generic, TypeVar

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.core.logging import redact_sensitive_text

T = TypeVar("T")


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class SourceType(StrEnum):
    VPS_INFRASTRUCTURE = "vps_infrastructure"
    AGENT_RUNTIME = "agent_runtime"
    ROUTING_SERVICE = "routing_service"
    STORAGE_SERVICE = "storage_service"
    COLLECTOR = "collector"


class SourceState(StrEnum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    UNKNOWN = "unknown"
    STALE = "stale"
    ERROR = "error"
    NOT_CONFIGURED = "not_configured"


class FreshnessState(StrEnum):
    FRESH = "fresh"
    STALE = "stale"
    UNKNOWN = "unknown"
    NOT_AVAILABLE = "not_available"


class ServiceHealth(StrEnum):
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    UNHEALTHY = "unhealthy"
    UNKNOWN = "unknown"
    NOT_AVAILABLE = "not_available"


class APIError(APIModel):
    code: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9_]+$")
    message: str = Field(min_length=1, max_length=240)


class ErrorResponse(APIModel):
    error: APIError
    request_id: str


class APIResponse(APIModel, Generic[T]):
    data: T
    request_id: str


class MonitoringError(APIModel):
    code: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9_]+$")
    message: str = Field(min_length=1, max_length=240)

    @field_validator("message")
    @classmethod
    def redact_message(cls, value: str) -> str:
        return redact_sensitive_text(value)[:240]


class MonitoringSourceStatus(APIModel):
    source_id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9_-]+$")
    source_name: str = Field(min_length=1, max_length=120)
    source_type: SourceType
    status: SourceState
    freshness: FreshnessState
    collected_at: AwareDatetime | None = None
    last_success_at: AwareDatetime | None = None
    error: MonitoringError | None = None

    @model_validator(mode="after")
    def validate_timestamps(self) -> MonitoringSourceStatus:
        if (
            self.last_success_at
            and self.collected_at
            and self.last_success_at > self.collected_at
        ):
            raise ValueError("last_success_at cannot be after collected_at.")
        return self


class DataProvenance(APIModel):
    source_id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9_-]+$")
    collector_id: str | None = Field(
        default=None, max_length=100, pattern=r"^[A-Za-z0-9._:-]+$"
    )
    record_id: str | None = Field(
        default=None, max_length=200, pattern=r"^[A-Za-z0-9._:-]+$"
    )
    observed_at: AwareDatetime | None = None


class MonitoringSnapshot(APIModel, Generic[T]):
    """Last-known data may accompany an error, with freshness marked stale."""

    source: MonitoringSourceStatus
    data: T | None = None
    provenance: DataProvenance | None = None


class UnavailableValue(APIModel):
    """An explicit contract value for metrics that the source does not expose."""

    value: Decimal | int | float | str | None = None
    availability: FreshnessState = FreshnessState.NOT_AVAILABLE
