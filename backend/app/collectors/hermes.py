from app.collectors.base import BaseCollector
from app.schemas.common import SourceType
from app.schemas.monitoring import HermesMonitoringData


class HermesCollector(BaseCollector[HermesMonitoringData]):
    """Hermes schema boundary; gateway and agent state remain distinct contracts."""

    source_id = "hermes"
    source_name = "Hermes Agent"
    source_type = SourceType.AGENT_RUNTIME
    collector_id = "hermes-read-only"
    data_model = HermesMonitoringData
