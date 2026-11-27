from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from typing import Any

import httpx
import jwt
from jwt import PyJWKClient

from app.core.config import Settings

_JWKS_CACHE_SECONDS = 600
_HTTP_TIMEOUT_SECONDS = 5.0


class AuthConfigurationError(RuntimeError):
    """The API cannot verify caller identity because it is not configured to."""


class TokenVerificationError(Exception):
    """A presented token was missing, malformed, expired, or not verifiable."""


@dataclass(frozen=True)
class VerifiedCaller:
    subject: str
    email: str | None
    role: str | None


class SupabaseTokenVerifier:
    """Verify a Supabase access token against the project's published JWKS.

    Verification is signature-based only: the token must be signed by the
    project's own key, be unexpired, and carry an ``authenticated`` role. The
    backend never trusts a client-supplied header for identity.
    """

    def __init__(
        self,
        *,
        supabase_url: str,
        audience: str = "authenticated",
        issuer: str | None = None,
        http_timeout: float = _HTTP_TIMEOUT_SECONDS,
    ) -> None:
        normalized = supabase_url.rstrip("/")
        if not normalized.startswith("https://") and not normalized.startswith(
            "http://127.0.0.1"
        ):
            raise AuthConfigurationError("Supabase URL must use HTTPS.")
        self.supabase_url = normalized
        self.audience = audience
        self.issuer = (issuer or f"{normalized}/auth/v1").rstrip("/")
        self.http_timeout = http_timeout
        self._jwks_client: PyJWKClient | None = None
        self._jwks_created_at = 0.0

    @property
    def jwks_url(self) -> str:
        return f"{self.supabase_url}/auth/v1/.well-known/jwks.json"

    def _client(self) -> PyJWKClient:
        now = time.monotonic()
        if (
            self._jwks_client is None
            or now - self._jwks_created_at > _JWKS_CACHE_SECONDS
        ):
            self._jwks_client = PyJWKClient(
                self.jwks_url, cache_keys=True, timeout=self.http_timeout
            )
            self._jwks_created_at = now
        return self._jwks_client

    def verify(self, token: str) -> VerifiedCaller:
        if not token or not isinstance(token, str):
            raise TokenVerificationError("No access token was presented.")
        try:
            signing_key = self._client().get_signing_key_from_jwt(token)
        except jwt.PyJWKClientError as error:
            raise TokenVerificationError("The access token key could not be resolved.") from error
        except jwt.InvalidTokenError as error:
            # A token that is not even a well-formed JWT cannot name a key.
            raise TokenVerificationError("The access token is not valid.") from error
        except httpx.HTTPError as error:
            raise TokenVerificationError("The token verification service is unavailable.") from error
        try:
            claims: dict[str, Any] = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256", "HS256"],
                audience=self.audience,
                issuer=self.issuer,
                options={"require": ["exp", "sub", "aud"]},
            )
        except jwt.ExpiredSignatureError as error:
            raise TokenVerificationError("The access token has expired.") from error
        except jwt.InvalidTokenError as error:
            raise TokenVerificationError("The access token is not valid.") from error

        role = claims.get("role")
        if role != "authenticated":
            raise TokenVerificationError("The access token has no authenticated role.")
        subject = claims.get("sub")
        if not isinstance(subject, str) or not subject:
            raise TokenVerificationError("The access token has no subject.")
        email = claims.get("email")
        return VerifiedCaller(
            subject=subject,
            email=email if isinstance(email, str) else None,
            role=role,
        )

    async def verify_async(self, token: str) -> VerifiedCaller:
        # JWKS resolution is blocking (network + key parsing), so keep it off the
        # event loop that is also serving other requests.
        return await asyncio.to_thread(self.verify, token)


def build_token_verifier(settings: Settings) -> SupabaseTokenVerifier | None:
    """Return a verifier only when Supabase auth is explicitly configured."""
    if not settings.supabase_url:
        return None
    if not settings.require_supabase_auth:
        return None
    return SupabaseTokenVerifier(
        supabase_url=str(settings.supabase_url).rstrip("/"),
        audience=settings.supabase_jwt_audience,
        issuer=settings.supabase_jwt_issuer,
    )
