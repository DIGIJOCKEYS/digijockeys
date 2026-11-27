from typing import Literal

from pydantic import AwareDatetime, Field

from app.schemas.common import APIModel


class HealthData(APIModel):
    status: Literal["ok"] = "ok"
    application: str = Field(min_length=1, max_length=120)
    timestamp: AwareDatetime
    version: str = Field(min_length=1, max_length=32)


class MonitoringModuleReadiness(APIModel):
    source_id: str
    source_name: str
    contract_status: Literal["implemented"]
    collector_status: Literal["interface_only"]
    integration_status: Literal["not_implemented"]


class MetadataData(APIModel):
    application: str
    version: str
    api_version: str
    environment: Literal["development", "test", "staging", "production"]
    capabilities: list[str]
    monitoring_modules: list[MonitoringModuleReadiness]
    integration_readiness: Literal["foundation_only"]
