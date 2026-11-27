from __future__ import annotations

import math
import re
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import AnyHttpUrl, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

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
    supabase_url: AnyHttpUrl | None = None
    supabase_service_role_key: SecretStr | None = None
    supabase_request_timeout_seconds: float = Field(default=5, gt=0, le=60)
    supabase_operation_timeout_seconds: float = Field(default=8, gt=0, le=120)

    @model_validator(mode="after")
    def validate_supabase_configuration(self) -> Settings:
        if (self.supabase_url is None) != (self.supabase_service_role_key is None):
            raise ValueError(
                "Supabase database access requires both DJ_SUPABASE_URL and "
                "DJ_SUPABASE_SERVICE_ROLE_KEY, or neither."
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
