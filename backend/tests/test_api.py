from fastapi import Query


def test_health_reports_only_backend_process(client):
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.headers["x-request-id"] == response.json()["request_id"]
    data = response.json()["data"]
    assert data["status"] == "ok"
    assert data["application"] == "DigiJockeys Office Monitoring API"
    assert data["version"]
    assert data["timestamp"].endswith("Z")
    assert "vps" not in data
    assert "hermes" not in data


def test_metadata_marks_integrations_unimplemented(client):
    response = client.get("/api/v1/metadata")
    data = response.json()["data"]

    assert response.status_code == 200
    assert data["api_version"] == "v1"
    assert data["integration_readiness"] == "foundation_only"
    assert "supabase_snapshot_repository" in data["capabilities"]
    assert {module["source_id"] for module in data["monitoring_modules"]} == {
        "vps",
        "hermes",
        "ninerouter",
    }
    assert all(
        module["collector_status"] == "interface_only"
        for module in data["monitoring_modules"]
    )
    assert all(
        module["integration_status"] == "not_implemented"
        for module in data["monitoring_modules"]
    )


def test_application_registers_independent_disabled_collectors(client):
    collectors = client.app.state.collectors

    assert set(collectors) == {"vps", "hermes", "ninerouter"}
    assert all(
        collector.timeout_seconds
        == client.app.state.settings.collection_timeout_seconds
        for collector in collectors.values()
    )
    assert all(collector.configured is False for collector in collectors.values())
    assert client.app.state.collection_orchestrator is not None
    assert client.app.state.collection_scheduler.running is False


def test_openapi_docs_and_api_routes_are_available(client):
    docs = client.get("/docs")
    schema = client.get("/api/v1/openapi.json")

    assert docs.status_code == 200
    assert schema.status_code == 200
    assert set(schema.json()["paths"]) == {
        "/api/v1/health",
        "/api/v1/metadata",
        "/api/v1/monitoring/snapshot",
        "/api/v1/monitoring/vps",
        "/api/v1/monitoring/hermes",
        "/api/v1/monitoring/ninerouter",
    }


def test_not_found_uses_safe_error_envelope(client):
    response = client.get("/api/v1/private/path?token=do-not-return")

    assert response.status_code == 404
    assert response.headers["x-request-id"] == response.json()["request_id"]
    assert response.json()["error"]["code"] == "not_found"
    assert "do-not-return" not in response.text


def test_request_id_is_server_generated(client):
    response = client.get(
        "/api/v1/health", headers={"X-Request-ID": "untrusted-client-id"}
    )

    assert response.headers["x-request-id"] != "untrusted-client-id"
    assert response.headers["x-request-id"] == response.json()["request_id"]


def test_validation_error_does_not_echo_input(client):
    app = client.app

    @app.get("/__test__/validated")
    async def validated(value: int = Query(...)):
        return {"value": value}

    response = client.get("/__test__/validated?value=token%3Dsecret-value")

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
    assert "secret-value" not in response.text


def test_unexpected_error_is_redacted(client):
    app = client.app

    @app.get("/__test__/failure")
    async def failure():
        raise RuntimeError("authorization=private-value")

    response = client.get("/__test__/failure")

    assert response.status_code == 500
    assert response.json()["error"]["code"] == "internal_error"
    assert response.json()["error"]["message"] == "An unexpected server error occurred."
    assert "private-value" not in response.text


def test_cors_is_explicit_and_read_only(client):
    allowed = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    denied = client.get(
        "/api/v1/health", headers={"Origin": "https://untrusted.example"}
    )

    assert allowed.status_code == 200
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert "*" not in allowed.headers["access-control-allow-origin"]
    assert "access-control-allow-origin" not in denied.headers


def test_rate_limit_returns_retry_after_and_request_id(settings):
    from fastapi.testclient import TestClient

    from app.main import create_app

    settings.rate_limit_requests_per_minute = 1
    with TestClient(create_app(settings)) as limited_client:
        assert limited_client.get("/api/v1/health").status_code == 200
        limited = limited_client.get("/api/v1/health")

    assert limited.status_code == 429
    assert int(limited.headers["retry-after"]) > 0
    assert limited.headers["x-request-id"] == limited.json()["request_id"]


def test_large_declared_request_body_is_rejected(settings):
    from fastapi.testclient import TestClient

    from app.main import create_app

    settings.max_request_body_bytes = 1024
    with TestClient(create_app(settings)) as bounded_client:
        response = bounded_client.post("/api/v1/health", content=b"x" * 1025)

    assert response.status_code == 413
    assert response.json()["error"]["code"] == "request_too_large"
