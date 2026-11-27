import json
import logging

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.logging import JsonLogFormatter, redact_sensitive_text


def test_settings_load_validated_backend_environment(monkeypatch):
    monkeypatch.setenv("DJ_ENVIRONMENT", "test")
    monkeypatch.setenv("DJ_API_BASE_PATH", "/api/v2")
    monkeypatch.setenv("DJ_CORS_ALLOWED_ORIGINS", '["https://office.example"]')
    monkeypatch.setenv("DJ_COLLECTION_TIMEOUT_SECONDS", "5")

    settings = Settings(_env_file=None)

    assert settings.environment == "test"
    assert settings.api_base_path == "/api/v2"
    assert settings.cors_allowed_origins == ["https://office.example"]
    assert settings.collection_timeout_seconds == 5


@pytest.mark.parametrize(
    "origins", [["*"], ["https://office.example/private"], ["ftp://office.example"]]
)
def test_cors_rejects_wildcards_and_non_origin_values(origins):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, cors_allowed_origins=origins)


@pytest.mark.parametrize("path", ["api/v1", "/api//v1", "/api/../admin", "/api/v1/"])
def test_api_base_path_rejects_ambiguous_paths(path):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, api_base_path=path)


def test_production_can_disable_cors_for_same_origin_access():
    settings = Settings(
        _env_file=None, environment="production", cors_allowed_origins=[]
    )

    assert settings.cors_allowed_origins == []


def test_secret_and_sensitive_path_redaction():
    value = 'api_key="hidden" Bearer abc.def C:\\Users\\ACER\\private.txt'
    redacted = redact_sensitive_text(value)

    assert "hidden" not in redacted
    assert "abc.def" not in redacted
    assert "C:\\Users\\ACER" not in redacted
    assert "[REDACTED]" in redacted
    assert "[REDACTED_PATH]" in redacted


def test_json_logging_uses_allowlisted_fields_and_redacts_secrets():
    record = logging.LogRecord(
        name="digijockyes.backend",
        level=logging.ERROR,
        pathname=__file__,
        lineno=1,
        msg="collection failed token=do-not-log",
        args=(),
        exc_info=None,
    )
    record.event = "collector_failed"
    record.source_id = "hermes"
    record.authorization = "must-not-be-emitted"

    payload = json.loads(JsonLogFormatter().format(record))

    assert payload["level"] == "ERROR"
    assert payload["event"] == "collector_failed"
    assert payload["source_id"] == "hermes"
    assert "do-not-log" not in json.dumps(payload)
    assert "must-not-be-emitted" not in json.dumps(payload)
    assert "authorization" not in payload
