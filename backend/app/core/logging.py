from __future__ import annotations

import json
import logging
import re
from contextvars import ContextVar
from datetime import UTC, datetime
from typing import Any

request_id_context: ContextVar[str | None] = ContextVar("request_id", default=None)

_SECRET_ASSIGNMENT = re.compile(
    r"(?i)\b("
    r"[A-Za-z0-9_.-]*(?:password|passwd|secret|token|api[_-]?key|authorization"
    r"|credential|private[_-]?key|access[_-]?key)"
    r")\b([\"']?\s*[:=]\s*[\"']?)([^\s,;\"'}]+)"
)
_BEARER_TOKEN = re.compile(r"(?i)\bBearer\s+[A-Za-z0-9._~+/-]+=*")
_URL_CREDENTIALS = re.compile(
    r"(?i)([a-z][a-z0-9+.\-]*://)[^/@\s:]*:[^/@\s]+@"
)
_SENSITIVE_PATH = re.compile(
    r"(?i)(?:[A-Z]:\\(?:Users|home|root|etc|var|opt|srv)\\[^\s\"']+|/(?:home|root|etc|var|opt|srv)/[^\s\"']+)"
)


def redact_sensitive_text(value: str) -> str:
    """Remove common secret assignments, bearer credentials, and sensitive paths."""

    redacted = _BEARER_TOKEN.sub("Bearer [REDACTED]", value)
    redacted = _URL_CREDENTIALS.sub(r"\1[REDACTED]@", redacted)
    redacted = _SECRET_ASSIGNMENT.sub(r"\1\2[REDACTED]", redacted)
    return _SENSITIVE_PATH.sub("[REDACTED_PATH]", redacted)


class JsonLogFormatter(logging.Formatter):
    """Emit a small, allowlisted JSON record without exception or request payloads."""

    safe_extra_fields = ("event", "source_id", "status_code")

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
            "level": record.levelname,
            "logger": record.name,
            "message": redact_sensitive_text(record.getMessage()),
        }
        request_id = request_id_context.get()
        if request_id:
            payload["request_id"] = request_id
        for field in self.safe_extra_fields:
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = redact_sensitive_text(str(value))
        return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


def configure_logging(level: str) -> logging.Logger:
    logger = logging.getLogger("digijockyes.backend")
    logger.handlers.clear()
    handler = logging.StreamHandler()
    handler.setFormatter(JsonLogFormatter())
    logger.addHandler(handler)
    logger.setLevel(level)
    logger.propagate = False
    return logger
