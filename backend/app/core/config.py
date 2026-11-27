from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import (
    AnyHttpUrl,
    Field,
    SecretStr,
    field_validator,
    model_validator,
)
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """Validated, backend-only settings loaded from DJ_* environment variables."""

    model_config = SettingsConfigDict(
        env_prefix="DJ_",
        env_file=BACKEND_ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
        env_ignore_empty=True,
    )

    environment: Literal["development", "test", "staging", "production"] = "development"
    api_base_path: str = "/api/v1"
    cors_allowed_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"]
    )
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    collection_timeout_seconds: float = Field(default=10, gt=0, le=120)
    max_request_body_bytes: int = Field(default=1_048_576, ge=1_024, le=10_485_760)
    rate_limit_requests_per_minute: int = Field(default=120, ge=1, le=10_000)
    max_concurrent_collections: int = Field(default=3, ge=1, le=10)
    scheduler_enabled: bool = False
    collection_intervals_seconds: dict[str, float] = Field(default_factory=dict)
    freshness_default_threshold_seconds: float = Field(default=300, gt=0, le=86_400)
    freshness_thresholds_seconds: dict[str, float] = Field(default_factory=dict)
    # Explicit opt-in per source. Nothing is collected unless its ID is listed here,
    # so a fresh install cannot start reading a host it was not configured for.
    enabled_collectors: Annotated[list[str], NoDecode] = Field(default_factory=list)
    hermes_home: Path | None = None
    ninerouter_database_path: Path | None = None
    ninerouter_api_url: str = "http://127.0.0.1:20128"
    ninerouter_window_hours: int = Field(default=24, ge=1, le=720)
    hermes_active_window_seconds: float = Field(default=900, gt=0, le=86_400)
    supabase_url: AnyHttpUrl | None = None
    supabase_service_role_key: SecretStr | None = None
    supabase_request_timeout_seconds: float = Field(default=5, gt=0, le=60)
    supabase_operation_timeout_seconds: float = Field(default=8, gt=0, le=120)
    # Private monitoring routes stay closed unless Supabase token verification is
    # explicitly enabled. Public health/metadata stay open either way.
    require_supabase_auth: bool = False
    supabase_jwt_audience: str = "authenticated"
    supabase_jwt_issuer: str | None = None

    @field_validator("enabled_collectors", mode="before")
    @classmethod
    def split_comma_separated_collectors(cls, value: object) -> object:
        # Accept both the .env-friendly "vps,hermes" and a JSON array, because
        # NoDecode hands the raw environment string straight to this validator.
        if isinstance(value, str):
            text = value.strip()
            if not text:
                return []
            if text.startswith("["):
                return json.loads(text)
            return [item.strip() for item in text.split(",") if item.strip()]
        return value

    @model_validator(mode="after")
    def validate_supabase_configuration(self) -> Settings:
        # The URL alone is enough to verify caller tokens; writing snapshots needs
        # the service-role key as well. A key without a URL is always a mistake.
        if self.supabase_url is None and self.supabase_service_role_key is not None:
            raise ValueError(
                "DJ_SUPABASE_SERVICE_ROLE_KEY requires DJ_SUPABASE_URL."
            )
        if self.require_supabase_auth and self.supabase_url is None:
            raise ValueError(
                "DJ_REQUIRE_SUPABASE_AUTH needs DJ_SUPABASE_URL to verify tokens."
            )

        if self.supabase_url is not None:
            parts = urlsplit(str(self.supabase_url))
            if parts.scheme != "https" and parts.hostname not in {
                "localhost",
                "127.0.0.1",
                "::1",
            }:
                raise ValueError(
                    "Supabase URLs must use HTTPS except for loopback development."
                )

        return self

    @model_validator(mode="after")
    def validate_collection_configuration(self) -> Settings:
        if self.scheduler_enabled and not self.collection_intervals_seconds:
            raise ValueError(
                "The collection scheduler requires at least one configured source interval."
            )
        known_sources = {"vps", "hermes", "ninerouter"}
        for source_id in self.enabled_collectors:
            if source_id not in known_sources:
                raise ValueError("DJ_ENABLED_COLLECTORS contains an unknown source ID.")
        for source_id in self.collection_intervals_seconds:
            if source_id not in known_sources:
                raise ValueError(
                    "DJ_COLLECTION_INTERVALS_SECONDS contains an unknown source ID."
                )
        for field_name, values in (
            ("collection_intervals_seconds", self.collection_intervals_seconds),
            ("freshness_thresholds_seconds", self.freshness_thresholds_seconds),
        ):
            for source_id, value in values.items():
                if (
                    not re.fullmatch(r"[a-z0-9_-]{1,64}", source_id)
                    or not math.isfinite(value)
                    or value <= 0
                    or value > 86_400
                ):
                    raise ValueError(
                        f"{field_name} contains an invalid source or value."
                    )
        return self

    @property
    def supabase_database_configured(self) -> bool:
        return (
            self.supabase_url is not None
            and self.supabase_service_role_key is not None
            and bool(self.supabase_service_role_key.get_secret_value())
        )

    @field_validator("api_base_path")
    @classmethod
    def validate_api_base_path(cls, value: str) -> str:
        if (
            not re.fullmatch(r"/[A-Za-z0-9/_-]+", value)
            or "//" in value
            or value.endswith("/")
            or any(part in {".", ".."} for part in value.split("/"))
        ):
            raise ValueError("API base path must be a normalized absolute path.")
        return value

    @field_validator("cors_allowed_origins")
    @classmethod
    def validate_cors_origins(cls, origins: list[str]) -> list[str]:
        normalized: list[str] = []
        for origin in origins:
            candidate = origin.strip()
            if candidate == "*":
                raise ValueError("Wildcard CORS origins are not allowed.")
            parts = urlsplit(candidate)
            if (
                parts.scheme not in {"http", "https"}
                or not parts.hostname
                or parts.username is not None
                or parts.password is not None
                or parts.path not in {"", "/"}
                or parts.query
                or parts.fragment
            ):
                raise ValueError(
                    "CORS origins must be explicit HTTP(S) origins without paths."
                )
            normalized.append(f"{parts.scheme}://{parts.netloc}")
        return list(dict.fromkeys(normalized))
