from datetime import UTC, datetime

from fastapi import APIRouter, Request

from app import __version__
from app.schemas.common import APIResponse
from app.schemas.health import HealthData

router = APIRouter(tags=["health"])
APPLICATION_NAME = "DigiJockeys Office Monitoring API"


@router.get(
    "/health", response_model=APIResponse[HealthData], summary="Backend process health"
)
async def get_health(request: Request) -> APIResponse[HealthData]:
    """Report only this API process; this is not a monitored-service health check."""
    return APIResponse(
        data=HealthData(
            application=APPLICATION_NAME,
            timestamp=datetime.now(UTC),
            version=__version__,
        ),
        request_id=request.scope["state"]["request_id"],
    )
