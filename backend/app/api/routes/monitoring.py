from __future__ import annotations

import asyncio
import logging
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Header, Request

from app.collectors.orchestrator import CollectionOrchestrator
from app.core.auth import (
    SupabaseTokenVerifier,
    TokenVerificationError,
    VerifiedCaller,
)
from app.schemas.common import APIError, APIResponse, MonitoringSnapshot
from app.schemas.monitoring import (
    HermesMonitoringData,
    NineRouterMonitoringData,
    VpsMonitoringData,
)

logger = logging.getLogger("digijockyes.backend.api")

router = APIRouter(tags=["monitoring"])

# Bounded, in-process cache: the collectors read local files and one local HTTP
# endpoint, so a short shared cache keeps a polling dashboard from re-reading the
# host on every tab. `?fresh=1` bypasses it.
_CACHE_TTL_SECONDS = 10.0
_cache: dict[str, tuple[float, MonitoringSnapshot[Any]]] = {}
_cache_lock = asyncio.Lock()


class UnauthenticatedError(Exception):
    pass


class AuthUnavailableError(Exception):
    pass


async def require_caller(
    request: Request,
    authorization: Annotated[str | None, Header()] = None,
) -> VerifiedCaller:
    """Resolve the caller from a Supabase bearer token, or refuse the request."""
    verifier: SupabaseTokenVerifier | None = getattr(
        request.app.state, "token_verifier", None
    )
    if verifier is None:
        # Authentication is not configured. Refuse rather than serve private data.
        raise AuthUnavailableError
    if not authorization or not authorization.lower().startswith("bearer "):
        raise UnauthenticatedError
    token = authorization.split(" ", 1)[1].strip()
    try:
        return await verifier.verify_async(token)
    except TokenVerificationError as error:
        logger.info(
            "monitoring_auth_rejected",
            extra={"event": "monitoring_auth_rejected", "reason": str(error)},
        )
        raise UnauthenticatedError from error


Caller = Annotated[VerifiedCaller, Depends(require_caller)]


def _orchestrator(request: Request) -> CollectionOrchestrator:
    orchestrator: CollectionOrchestrator | None = getattr(
        request.app.state, "collection_orchestrator", None
    )
    if orchestrator is None:
        raise RuntimeError("The collection orchestrator is not initialised.")
    return orchestrator


async def _collect(
    request: Request, source_id: str, *, fresh: bool
) -> MonitoringSnapshot[Any]:
    cache_key = source_id
    now = asyncio.get_running_loop().time()
    if not fresh:
        cached = _cache.get(cache_key)
        if cached and now - cached[0] <= _CACHE_TTL_SECONDS:
            return cached[1]

    async with _cache_lock:
        if not fresh:
            cached = _cache.get(cache_key)
            if cached and asyncio.get_running_loop().time() - cached[0] <= _CACHE_TTL_SECONDS:
                return cached[1]
        # A GET must not write: persistence is the scheduler's job, not a page view's.
        result = await _orchestrator(request).collect_source(source_id, persist=False)
        snapshot = result.snapshot
        if snapshot is None:
            raise RuntimeError("The collection produced no snapshot.")
        _cache[cache_key] = (asyncio.get_running_loop().time(), snapshot)
        return snapshot


def clear_cache() -> None:
    """Drop cached snapshots; used by tests and after a configuration change."""
    _cache.clear()


@router.get(
    "/monitoring/snapshot",
    response_model=APIResponse[dict[str, MonitoringSnapshot[Any]]],
    summary="Normalized read-only snapshot of every configured source",
)
async def get_monitoring_snapshot(
    request: Request, caller: Caller
) -> APIResponse[dict[str, MonitoringSnapshot[Any]]]:
    fresh = request.query_params.get("fresh") == "1"
    sources = tuple(request.app.state.collectors)
    snapshots = await asyncio.gather(
        *(_collect(request, source_id, fresh=fresh) for source_id in sources)
    )
    logger.info(
        "monitoring_snapshot_served",
        extra={
            "event": "monitoring_snapshot_served",
            "caller_id": caller.subject,
            "sources": len(sources),
        },
    )
    return APIResponse(
        data=dict(zip(sources, snapshots, strict=True)),
        request_id=request.scope["state"]["request_id"],
    )


@router.get(
    "/monitoring/vps",
    response_model=APIResponse[MonitoringSnapshot[VpsMonitoringData]],
    summary="VPS infrastructure snapshot",
)
async def get_vps_snapshot(
    request: Request, caller: Caller
) -> APIResponse[MonitoringSnapshot[VpsMonitoringData]]:
    snapshot = await _collect(
        request, "vps", fresh=request.query_params.get("fresh") == "1"
    )
    return APIResponse(
        data=snapshot, request_id=request.scope["state"]["request_id"]
    )


@router.get(
    "/monitoring/hermes",
    response_model=APIResponse[MonitoringSnapshot[HermesMonitoringData]],
    summary="Hermes Agent runtime snapshot",
)
async def get_hermes_snapshot(
    request: Request, caller: Caller
) -> APIResponse[MonitoringSnapshot[HermesMonitoringData]]:
    snapshot = await _collect(
        request, "hermes", fresh=request.query_params.get("fresh") == "1"
    )
    return APIResponse(
        data=snapshot, request_id=request.scope["state"]["request_id"]
    )


@router.get(
    "/monitoring/ninerouter",
    response_model=APIResponse[MonitoringSnapshot[NineRouterMonitoringData]],
    summary="9Router usage and service snapshot",
)
async def get_ninerouter_snapshot(
    request: Request, caller: Caller
) -> APIResponse[MonitoringSnapshot[NineRouterMonitoringData]]:
    snapshot = await _collect(
        request, "ninerouter", fresh=request.query_params.get("fresh") == "1"
    )
    return APIResponse(
        data=snapshot, request_id=request.scope["state"]["request_id"]
    )
