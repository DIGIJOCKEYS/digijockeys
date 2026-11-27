"""Access-control tests for the private monitoring routes.

The point of these tests is that private data is never served without a
verified caller, and that "not configured" means closed, not open.
"""

from __future__ import annotations

import time

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from app.api.routes import monitoring
from app.core.auth import (
    AuthConfigurationError,
    SupabaseTokenVerifier,
    TokenVerificationError,
)
from app.core.config import Settings
from app.main import create_app

SUPABASE_URL = "https://project.supabase.co"
ISSUER = f"{SUPABASE_URL}/auth/v1"

_PRIVATE_KEY = ec.generate_private_key(ec.SECP256R1())


def make_token(
    *,
    subject: str = "user-1",
    role: str = "authenticated",
    expires_in: int = 3600,
    audience: str = "authenticated",
    issuer: str = ISSUER,
    key=_PRIVATE_KEY,
) -> str:
    now = int(time.time())
    return jwt.encode(
        {
            "sub": subject,
            "role": role,
            "aud": audience,
            "iss": issuer,
            "iat": now,
            "exp": now + expires_in,
            "email": "operator@example.test",
        },
        key,
        algorithm="ES256",
    )


class StubVerifier(SupabaseTokenVerifier):
    """A verifier that never reaches the network; only the signature is checked."""

    def _client(self):  # deliberately bypasses JWKS fetching
        class _Key:
            key = _PRIVATE_KEY.public_key()

        class _Client:
            def get_signing_key_from_jwt(self, token: str):
                return _Key()

        return _Client()


def settings_for(**overrides) -> Settings:
    values = {
        "_env_file": None,
        "environment": "test",
        "cors_allowed_origins": ["http://localhost:3000"],
        "require_supabase_auth": True,
        "supabase_url": SUPABASE_URL,
    }
    values.update(overrides)
    return Settings(**values)


@pytest.fixture(autouse=True)
def _clear_cache():
    monitoring.clear_cache()
    yield
    monitoring.clear_cache()


def test_private_routes_are_closed_when_auth_is_not_configured():
    # No Supabase URL, no verifier: the routes must refuse, not serve.
    settings = Settings(
        _env_file=None, environment="test", cors_allowed_origins=["http://localhost:3000"]
    )
    with TestClient(create_app(settings)) as client:
        response = client.get("/api/v1/monitoring/snapshot")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "auth_not_configured"
    assert "vps" not in response.text


def test_private_route_rejects_a_missing_token():
    app = create_app(settings_for())
    app.state.token_verifier = StubVerifier(supabase_url=SUPABASE_URL)
    with TestClient(app) as client:
        response = client.get("/api/v1/monitoring/snapshot")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"
    assert response.headers["www-authenticate"] == "Bearer"


def test_private_route_rejects_an_expired_token():
    app = create_app(settings_for())
    app.state.token_verifier = StubVerifier(supabase_url=SUPABASE_URL)
    token = make_token(expires_in=-60)
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/monitoring/snapshot",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_private_route_rejects_a_token_signed_by_another_key():
    app = create_app(settings_for())
    app.state.token_verifier = StubVerifier(supabase_url=SUPABASE_URL)
    token = make_token(key=ec.generate_private_key(ec.SECP256R1()))
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/monitoring/snapshot",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 401


def test_private_route_rejects_a_token_without_the_authenticated_role():
    app = create_app(settings_for())
    app.state.token_verifier = StubVerifier(supabase_url=SUPABASE_URL)
    token = make_token(role="anon")
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/monitoring/snapshot",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 401


def test_private_route_accepts_a_valid_token_and_returns_every_source():
    app = create_app(settings_for())
    app.state.token_verifier = StubVerifier(supabase_url=SUPABASE_URL)
    token = make_token()
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/monitoring/snapshot",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 200
    body = response.json()
    assert set(body["data"]) == {"vps", "hermes", "ninerouter"}
    assert body["request_id"] == response.headers["x-request-id"]
    # Nothing is enabled in the test settings, so every source is honest about it.
    for snapshot in body["data"].values():
        assert snapshot["source"]["status"] == "not_configured"
        assert snapshot["data"] is None


def test_public_routes_stay_open_without_a_token():
    app = create_app(settings_for())
    app.state.token_verifier = StubVerifier(supabase_url=SUPABASE_URL)
    with TestClient(app) as client:
        health = client.get("/api/v1/health")
        metadata = client.get("/api/v1/metadata")

    assert health.status_code == 200
    assert metadata.status_code == 200


def test_verifier_requires_https_and_refuses_an_unknown_issuer():
    with pytest.raises(AuthConfigurationError):
        SupabaseTokenVerifier(supabase_url="http://insecure.example.com")

    verifier = StubVerifier(supabase_url=SUPABASE_URL)
    token = make_token(issuer="https://someone-else.supabase.co/auth/v1")
    with pytest.raises(TokenVerificationError):
        verifier.verify(token)


def test_verifier_accepts_a_matching_issuer_and_audience():
    verifier = StubVerifier(supabase_url=SUPABASE_URL)
    caller = verifier.verify(make_token())

    assert caller.subject == "user-1"
    assert caller.role == "authenticated"
    assert caller.email == "operator@example.test"


def test_jwks_url_points_at_the_project_endpoint():
    verifier = SupabaseTokenVerifier(supabase_url=f"{SUPABASE_URL}/")
    assert verifier.jwks_url == f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
    assert verifier.issuer == ISSUER


def test_a_malformed_token_is_rejected_not_crashed():
    """A token that is not a JWT at all must be a 401, never a 500.

    ``PyJWKClient.get_signing_key_from_jwt`` parses the token to read its ``kid``
    and raises ``DecodeError`` for garbage input; that is a client error.
    """

    class DecodeFailClient:
        def get_signing_key_from_jwt(self, token: str):
            raise jwt.DecodeError("Not enough segments")

    verifier = SupabaseTokenVerifier(supabase_url=SUPABASE_URL)
    verifier._client = lambda: DecodeFailClient()  # type: ignore[method-assign]

    with pytest.raises(TokenVerificationError):
        verifier.verify("nonsense")

    app = create_app(settings_for())
    app.state.token_verifier = verifier
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/monitoring/snapshot",
            headers={"Authorization": "Bearer nonsense"},
        )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"
    assert "vps" not in response.text


def test_a_jwks_network_failure_is_reported_as_auth_failure(monkeypatch):
    """An unreachable JWKS endpoint must not surface as a 500 either."""

    class NetworkFailClient:
        def get_signing_key_from_jwt(self, token: str):
            raise httpx.ConnectError("no route to host")

    verifier = SupabaseTokenVerifier(supabase_url=SUPABASE_URL)
    verifier._client = lambda: NetworkFailClient()  # type: ignore[method-assign]

    with pytest.raises(TokenVerificationError):
        verifier.verify(make_token())


def test_auth_settings_require_a_supabase_url():
    with pytest.raises(ValueError):
        Settings(
            _env_file=None,
            environment="test",
            cors_allowed_origins=["http://localhost:3000"],
            require_supabase_auth=True,
        )
