from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import __version__
from app.api.router import api_router
from app.api.routes.monitoring import AuthUnavailableError, UnauthenticatedError
from app.collectors import (
    CollectionOrchestrator,
    CollectionScheduler,
    FreshnessEvaluator,
    SnapshotNormalizer,
    build_collector_registry,
)
from app.core.auth import build_token_verifier
from app.core.config import Settings
from app.core.logging import configure_logging
from app.core.security import RequestSafetyMiddleware
from app.db import MonitoringSnapshotRepository, create_database_client
from app.db.exceptions import DatabaseClientInitializationError
from app.schemas.common import APIError, ErrorResponse

APPLICATION_NAME = "DigiJockeys Office Monitoring API"


def _request_id(request: Request) -> str:
    return str(request.scope.get("state", {}).get("request_id", "unavailable"))


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    logger = configure_logging(settings.log_level)

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        database_client = None
        scheduler = None
        try:
            if settings.supabase_database_configured:
                try:
                    database_client = await create_database_client(settings)
                except DatabaseClientInitializationError:
                    logger.warning(
                        "database_client_initialization_failed",
                        extra={"event": "database_client_initialization_failed"},
                    )

            application.state.database_client = database_client
            application.state.monitoring_snapshot_repository = (
                MonitoringSnapshotRepository(
                    database_client, settings.supabase_operation_timeout_seconds
                )
                if database_client is not None
                else None
            )
            registry = application.state.collectors
            orchestrator = CollectionOrchestrator(
                registry,
                repository=application.state.monitoring_snapshot_repository,
                normalizer=SnapshotNormalizer(
                    FreshnessEvaluator(
                        default_threshold_seconds=settings.freshness_default_threshold_seconds,
                        thresholds_seconds=settings.freshness_thresholds_seconds,
                    )
                ),
                max_concurrent=settings.max_concurrent_collections,
            )
            scheduler = CollectionScheduler(
                orchestrator, registry, settings.collection_intervals_seconds
            )
            application.state.collection_orchestrator = orchestrator
            application.state.collection_scheduler = scheduler
            if settings.scheduler_enabled:
                await scheduler.start()
            logger.info("application_started", extra={"event": "application_started"})
            yield
        finally:
            if scheduler is not None:
                await scheduler.stop()
            if database_client is not None:
                try:
                    await database_client.aclose()
                except Exception:  # noqa: BLE001 - shutdown must not leak SDK details
                    logger.warning(
                        "database_client_close_failed",
                        extra={"event": "database_client_close_failed"},
                    )
            logger.info("application_stopped", extra={"event": "application_stopped"})

    application = FastAPI(
        title=APPLICATION_NAME,
        description=(
            "Read-only monitoring API. The current build exposes process health and metadata only; "
            "monitoring collectors are disabled and the optional Supabase repository is "
            "unconfigured by default."
        ),
        version=__version__,
        openapi_url=f"{settings.api_base_path}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )
    application.state.settings = settings
    application.state.database_client = None
    application.state.monitoring_snapshot_repository = None
    application.state.collection_orchestrator = None
    application.state.collection_scheduler = None
    application.state.collectors = build_collector_registry(
        settings.collection_timeout_seconds,
        enabled_sources=tuple(settings.enabled_collectors),
        hermes_home=settings.hermes_home,
        hermes_active_window_seconds=settings.hermes_active_window_seconds,
        ninerouter_database_path=settings.ninerouter_database_path,
        ninerouter_api_url=settings.ninerouter_api_url,
        ninerouter_window_hours=settings.ninerouter_window_hours,
    )
    application.state.token_verifier = build_token_verifier(settings)
    application.include_router(api_router, prefix=settings.api_base_path)

    @application.exception_handler(UnauthenticatedError)
    async def unauthenticated_handler(
        request: Request, _: UnauthenticatedError
    ) -> JSONResponse:
        response = ErrorResponse(
            error=APIError(
                code="unauthorized",
                message="A valid Supabase access token is required.",
            ),
            request_id=_request_id(request),
        )
        return JSONResponse(
            status_code=401,
            content=response.model_dump(mode="json"),
            headers={"WWW-Authenticate": "Bearer"},
        )

    @application.exception_handler(AuthUnavailableError)
    async def auth_unavailable_handler(
        request: Request, _: AuthUnavailableError
    ) -> JSONResponse:
        # Closed by default: an unconfigured verifier must never mean "open".
        response = ErrorResponse(
            error=APIError(
                code="auth_not_configured",
                message="Monitoring data is unavailable until access control is configured.",
            ),
            request_id=_request_id(request),
        )
        return JSONResponse(
            status_code=503, content=response.model_dump(mode="json")
        )

    @application.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, _: RequestValidationError
    ) -> JSONResponse:
        response = ErrorResponse(
            error=APIError(
                code="validation_error",
                message="The request did not match the required format.",
            ),
            request_id=_request_id(request),
        )
        return JSONResponse(status_code=422, content=response.model_dump(mode="json"))

    @application.exception_handler(StarletteHTTPException)
    async def http_error_handler(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        messages = {
            404: ("not_found", "The requested resource was not found."),
            405: ("method_not_allowed", "The requested method is not allowed."),
        }
        code, message = messages.get(
            exc.status_code,
            (f"http_{exc.status_code}", "The request could not be completed."),
        )
        response = ErrorResponse(
            error=APIError(code=code, message=message),
            request_id=_request_id(request),
        )
        headers = {
            key: value
            for key, value in (exc.headers or {}).items()
            if key.lower() in {"allow", "retry-after"}
        }
        return JSONResponse(
            status_code=exc.status_code,
            content=response.model_dump(mode="json"),
            headers=headers,
        )

    application.add_middleware(
        RequestSafetyMiddleware,
        max_body_bytes=settings.max_request_body_bytes,
        rate_limit_requests_per_minute=settings.rate_limit_requests_per_minute,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allowed_origins,
        allow_credentials=False,
        allow_methods=["GET"],
        allow_headers=["Accept", "Content-Type"],
        max_age=600,
    )
    return application


app = create_app()
