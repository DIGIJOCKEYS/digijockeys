import asyncio
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings
from app.db import client as database_client_module
from app.db.client import create_database_client
from app.db.exceptions import (
    DatabaseClientInitializationError,
    DatabaseConstraintViolationError,
    DatabaseInvalidQueryError,
    DatabaseInvalidResponseError,
    DatabaseInvalidSnapshotError,
    DatabaseQueryTimeoutError,
    DatabaseUnavailableError,
)
from app.db.repository import MonitoringSnapshotRepository
from app.schemas.common import (
    DataProvenance,
    FreshnessState,
    MonitoringSourceStatus,
    ServiceHealth,
    SourceState,
    SourceType,
)
from app.schemas.monitoring import CpuMetrics, VpsMonitoringData, VpsSnapshot


def make_snapshot() -> VpsSnapshot:
    collected_at = datetime.now(UTC)
    return VpsSnapshot(
        source=MonitoringSourceStatus(
            source_id="vps-main",
            source_name="VPS Infrastructure",
            source_type=SourceType.VPS_INFRASTRUCTURE,
            status=SourceState.CONNECTED,
            freshness=FreshnessState.FRESH,
            collected_at=collected_at,
            last_success_at=collected_at,
        ),
        data=VpsMonitoringData(
            health=ServiceHealth.HEALTHY,
            cpu=CpuMetrics(utilization_percent=0),
        ),
        provenance=DataProvenance(
            source_id="vps-main",
            collector_id="vps-read-only",
            observed_at=collected_at,
        ),
    )


class FakeQuery:
    def __init__(self, data=None, error=None, delay=0):
        self.calls = []
        self.data = data
        self.error = error
        self.delay = delay

    def insert(self, values):
        self.calls.append(("insert", values))
        return self

    def select(self, columns):
        self.calls.append(("select", columns))
        return self

    def single(self):
        self.calls.append(("single",))
        return self

    def eq(self, column, value):
        self.calls.append(("eq", column, value))
        return self

    def gte(self, column, value):
        self.calls.append(("gte", column, value))
        return self

    def lte(self, column, value):
        self.calls.append(("lte", column, value))
        return self

    def order(self, column, *, desc=False, nullsfirst=None):
        self.calls.append(("order", column, desc, nullsfirst))
        return self

    def range(self, start, end):
        self.calls.append(("range", start, end))
        return self

    async def execute(self):
        if self.delay:
            await asyncio.sleep(self.delay)
        if self.error is not None:
            raise self.error
        return SimpleNamespace(data=self.data)


class FakeClient:
    def __init__(self, query):
        self.query = query
        self.tables = []

    def table(self, name):
        self.tables.append(name)
        return self.query


def database_row(snapshot=None):
    snapshot = snapshot or make_snapshot()
    payload = snapshot.model_dump(mode="json")
    now = datetime.now(UTC).isoformat()
    return {
        "id": str(UUID("11111111-1111-4111-8111-111111111111")),
        "source_id": payload["source"]["source_id"],
        "source_name": payload["source"]["source_name"],
        "source_type": payload["source"]["source_type"],
        "status": payload["source"]["status"],
        "collected_at": payload["source"]["collected_at"],
        "last_success_at": payload["source"]["last_success_at"],
        "freshness": payload["source"]["freshness"],
        "error_code": None,
        "error_message": None,
        "provenance_source_id": payload["provenance"]["source_id"],
        "provenance_collector_id": payload["provenance"]["collector_id"],
        "provenance_record_id": payload["provenance"]["record_id"],
        "provenance_observed_at": payload["provenance"]["observed_at"],
        "payload": payload["data"],
        "created_at": now,
    }


def test_missing_supabase_configuration_is_a_valid_offline_state():
    settings = Settings(_env_file=None)

    assert settings.supabase_database_configured is False
    assert settings.supabase_url is None
    assert settings.supabase_service_role_key is None


def test_empty_supabase_environment_variables_are_treated_as_unconfigured(monkeypatch):
    monkeypatch.setenv("DJ_SUPABASE_URL", "")
    monkeypatch.setenv("DJ_SUPABASE_SERVICE_ROLE_KEY", "")

    settings = Settings(_env_file=None)

    assert settings.supabase_database_configured is False


@pytest.mark.parametrize(
    "values",
    [
        {"supabase_service_role_key": "server-secret"},
    ],
)
def test_a_service_role_key_without_a_url_is_rejected(values):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **values)


def test_a_url_without_a_service_role_key_is_auth_only():
    # Verifying caller tokens needs the URL and the public JWKS, nothing secret.
    settings = Settings(
        _env_file=None, supabase_url="https://db.example.supabase.co"
    )

    assert settings.supabase_url is not None
    assert settings.supabase_service_role_key is None
    assert settings.supabase_database_configured is False


def test_supabase_url_requires_https_except_loopback():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            supabase_url="http://db.example.supabase.co",
            supabase_service_role_key="server-secret",
        )

    local_settings = Settings(
        _env_file=None,
        supabase_url="http://127.0.0.1:54321",
        supabase_service_role_key="server-secret",
    )
    assert local_settings.supabase_database_configured is True


def test_secret_key_is_redacted_from_settings_repr():
    settings = Settings(
        _env_file=None,
        supabase_url="https://db.example.supabase.co",
        supabase_service_role_key="do-not-print-this",
    )

    assert "do-not-print-this" not in repr(settings)
    assert settings.supabase_service_role_key.get_secret_value() == "do-not-print-this"


def test_client_factory_does_not_initialize_when_unconfigured(monkeypatch):
    async def fail_if_called(*args, **kwargs):
        raise AssertionError("the Supabase SDK should not be initialized")

    monkeypatch.setattr(database_client_module, "create_async_client", fail_if_called)

    result = asyncio.run(create_database_client(Settings(_env_file=None)))

    assert result is None


def test_client_factory_uses_server_key_and_bounded_http_options(monkeypatch):
    observed = {}
    fake_sdk_client = SimpleNamespace(table=lambda name: name)

    async def fake_create_async_client(url, key, *, options):
        observed.update(url=url, key=key, options=options)
        return fake_sdk_client

    monkeypatch.setattr(
        database_client_module, "create_async_client", fake_create_async_client
    )
    settings = Settings(
        _env_file=None,
        supabase_url="https://db.example.supabase.co",
        supabase_service_role_key="server-only-key",
        supabase_request_timeout_seconds=3,
    )

    client = asyncio.run(create_database_client(settings))

    assert client.client is fake_sdk_client
    assert observed["url"] == "https://db.example.supabase.co/"
    assert observed["key"] == "server-only-key"
    assert observed["options"].postgrest_client_timeout == 3
    assert observed["options"].auto_refresh_token is False
    assert observed["options"].persist_session is False
    assert observed["options"].httpx_client.follow_redirects is False
    asyncio.run(client.aclose())


def test_client_factory_hides_sdk_initialization_details(monkeypatch):
    async def fail(*args, **kwargs):
        raise RuntimeError("service_role=do-not-leak")

    monkeypatch.setattr(database_client_module, "create_async_client", fail)
    settings = Settings(
        _env_file=None,
        supabase_url="https://db.example.supabase.co",
        supabase_service_role_key="server-only-key",
    )

    with pytest.raises(DatabaseClientInitializationError) as error:
        asyncio.run(create_database_client(settings))

    assert "do-not-leak" not in str(error.value)


def test_application_starts_when_supabase_is_unavailable(monkeypatch):
    import app.main as main_module

    async def fail_initialization(settings):
        raise DatabaseClientInitializationError

    monkeypatch.setattr(main_module, "create_database_client", fail_initialization)
    settings = Settings(
        _env_file=None,
        environment="test",
        supabase_url="https://db.example.supabase.co",
        supabase_service_role_key="server-only-key",
    )
    with TestClient(main_module.create_app(settings)) as client:
        assert client.app.state.database_client is None
        assert client.app.state.monitoring_snapshot_repository is None
        response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert "supabase" not in response.json()["data"]
    assert "database" not in response.json()["data"]


def test_repository_appends_a_validated_source_specific_payload():
    snapshot = make_snapshot()
    row = database_row(snapshot)
    query = FakeQuery(data=row)
    repository = MonitoringSnapshotRepository(FakeClient(query))

    result = asyncio.run(repository.append(snapshot.model_dump(mode="json")))

    inserted = next(values for name, values in query.calls if name == "insert")
    assert result.id == UUID("11111111-1111-4111-8111-111111111111")
    assert result.snapshot.data.cpu.utilization_percent == 0
    assert inserted["payload"]["health"] == "healthy"
    assert inserted["payload"]["cpu"]["utilization_percent"] == 0.0
    assert inserted["payload"]["memory"] is None
    assert "source" not in inserted["payload"]
    assert "provenance" not in inserted["payload"]
    assert "upsert" not in [call[0] for call in query.calls]
    assert "update" not in [call[0] for call in query.calls]
    assert "delete" not in [call[0] for call in query.calls]


def test_repository_preserves_missing_payload_as_null():
    snapshot = make_snapshot().model_copy(update={"data": None})
    query = FakeQuery(data=database_row(snapshot))
    repository = MonitoringSnapshotRepository(FakeClient(query))

    result = asyncio.run(repository.append(snapshot))

    inserted = next(values for name, values in query.calls if name == "insert")
    assert inserted["payload"] is None
    assert result.snapshot.data is None


@pytest.mark.parametrize(
    "snapshot",
    [
        {"source": {"source_id": "vps-main", "source_type": "storage_service"}},
        {
            **make_snapshot().model_dump(mode="json"),
            "data": {
                "health": "healthy",
                "memory": {"total_bytes": 10, "used_bytes": 20},
            },
        },
    ],
)
def test_repository_rejects_invalid_or_unsupported_snapshots(snapshot):
    repository = MonitoringSnapshotRepository(FakeClient(FakeQuery()))

    with pytest.raises(DatabaseInvalidSnapshotError):
        asyncio.run(repository.append(snapshot))


def test_repository_exposes_only_append_and_read_operations():
    repository = MonitoringSnapshotRepository(FakeClient(FakeQuery()))

    assert hasattr(repository, "append")
    assert hasattr(repository, "latest_for_source")
    assert hasattr(repository, "history_for_source")
    assert not hasattr(repository, "update")
    assert not hasattr(repository, "delete")
    assert not hasattr(repository, "upsert")


def test_latest_snapshot_reads_only_the_fixed_source_and_returns_one_row():
    row = database_row()
    query = FakeQuery(data=[row])
    client = FakeClient(query)
    repository = MonitoringSnapshotRepository(client)

    result = asyncio.run(repository.latest_for_source("vps-main"))

    assert result is not None
    assert result.snapshot.source.source_id == "vps-main"
    assert client.tables == ["monitoring_snapshots"]
    assert ("eq", "source_id", "vps-main") in query.calls
    assert ("range", 0, 0) in query.calls
    assert ("order", "collected_at", True, False) in query.calls


def test_history_filters_collection_window_and_uses_bounded_pagination():
    now = datetime.now(UTC)
    query = FakeQuery(data=[database_row()])
    repository = MonitoringSnapshotRepository(FakeClient(query))

    rows = asyncio.run(
        repository.history_for_source(
            "vps-main",
            collected_after=now - timedelta(days=1),
            collected_before=now,
            limit=20,
            offset=40,
        )
    )

    assert len(rows) == 1
    assert any(call[0] == "gte" and call[1] == "collected_at" for call in query.calls)
    assert any(call[0] == "lte" and call[1] == "collected_at" for call in query.calls)
    assert ("range", 40, 59) in query.calls


@pytest.mark.parametrize(
    "kwargs",
    [
        {"source_id": "vps-main", "limit": 101},
        {"source_id": "bad source", "limit": 1},
        {"source_id": "vps-main", "offset": 100_001},
        {
            "source_id": "vps-main",
            "collected_after": datetime.now(UTC),
            "collected_before": datetime.now(UTC) - timedelta(seconds=1),
        },
    ],
)
def test_repository_rejects_invalid_filters_and_pagination(kwargs):
    repository = MonitoringSnapshotRepository(FakeClient(FakeQuery()))

    with pytest.raises(DatabaseInvalidQueryError):
        asyncio.run(repository.history_for_source(**kwargs))


def test_repository_maps_database_failures_to_safe_errors():
    query = FakeQuery(error=FakeDatabaseException(code="23514"))
    repository = MonitoringSnapshotRepository(FakeClient(query))

    with pytest.raises(DatabaseConstraintViolationError) as error:
        asyncio.run(repository.append(make_snapshot()))

    assert "private-detail" not in str(error.value)


def test_repository_maps_query_timeout():
    query = FakeQuery(delay=0.05)
    repository = MonitoringSnapshotRepository(
        FakeClient(query), operation_timeout_seconds=0.001
    )

    with pytest.raises(DatabaseQueryTimeoutError):
        asyncio.run(repository.append(make_snapshot()))


def test_repository_maps_connection_failures_without_leaking_details():
    query = FakeQuery(error=RuntimeError("service_role=private-value"))
    repository = MonitoringSnapshotRepository(FakeClient(query))

    with pytest.raises(DatabaseUnavailableError) as error:
        asyncio.run(repository.append(make_snapshot()))

    assert "private-value" not in str(error.value)


def test_repository_rejects_unexpected_or_invalid_database_rows():
    query = FakeQuery(data={"unexpected": "private response"})
    repository = MonitoringSnapshotRepository(FakeClient(query))

    with pytest.raises(DatabaseInvalidResponseError) as error:
        asyncio.run(repository.append(make_snapshot()))

    assert "private response" not in str(error.value)


class FakeDatabaseException(Exception):
    def __init__(self, code):
        self.code = code
        super().__init__("private-detail=must-not-escape")
