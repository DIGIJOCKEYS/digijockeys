from app.collectors.base import BaseCollector
from app.schemas.common import SourceType
from app.schemas.monitoring import VpsMonitoringData


class VpsCollector(BaseCollector[VpsMonitoringData]):
    """VPS schema boundary; no OS reads or process commands are implemented yet."""

    source_id = "vps"
    source_name = "VPS infrastructure"
    source_type = SourceType.VPS_INFRASTRUCTURE
    collector_id = "vps-read-only"
    data_model = VpsMonitoringData
