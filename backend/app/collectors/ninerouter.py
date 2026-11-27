from app.collectors.base import BaseCollector
from app.schemas.common import SourceType
from app.schemas.monitoring import NineRouterMonitoringData


class NineRouterCollector(BaseCollector[NineRouterMonitoringData]):
    """9Router schema boundary; no HTTP calls or provider assumptions are implemented."""

    source_id = "ninerouter"
    source_name = "9Router"
    source_type = SourceType.ROUTING_SERVICE
    collector_id = "ninerouter-read-only"
    data_model = NineRouterMonitoringData
