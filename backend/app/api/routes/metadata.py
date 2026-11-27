from fastapi import APIRouter, Request

from app import __version__
from app.api.routes.health import APPLICATION_NAME
from app.schemas.common import APIResponse
from app.schemas.health import MetadataData, MonitoringModuleReadiness

router = APIRouter(tags=["metadata"])

MODULES = [
    MonitoringModuleReadiness(
        source_id="vps",
        source_name="VPS infrastructure",
        contract_status="implemented",
        collector_status="interface_only",
        integration_status="not_implemented",
    ),
    MonitoringModuleReadiness(
        source_id="hermes",
        source_name="Hermes Agent",
        contract_status="implemented",
        collector_status="interface_only",
        integration_status="not_implemented",
    ),
    MonitoringModuleReadiness(
        source_id="ninerouter",
        source_name="9Router",
        contract_status="implemented",
        collector_status="interface_only",
        integration_status="not_implemented",
    ),
]


@router.get(
    "/metadata",
    response_model=APIResponse[MetadataData],
    summary="API capabilities and integration readiness",
)
async def get_metadata(request: Request) -> APIResponse[MetadataData]:
    settings = request.app.state.settings
    return APIResponse(
        data=MetadataData(
            application=APPLICATION_NAME,
            version=__version__,
            api_version=settings.api_base_path.rsplit("/", maxsplit=1)[-1],
            environment=settings.environment,
            capabilities=[
                "health",
                "metadata",
                "monitoring_contracts",
                "collector_interfaces",
                "collector_registry",
                "collection_orchestration",
                "snapshot_normalization",
                "in_process_scheduler",
                "supabase_snapshot_repository",
            ],
            monitoring_modules=MODULES,
            integration_readiness="foundation_only",
        ),
        request_id=request.scope["state"]["request_id"],
    )
