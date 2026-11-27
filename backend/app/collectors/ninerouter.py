from __future__ import annotations

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import httpx

from app.collectors.base import BaseCollector
from app.schemas.common import ServiceHealth, SourceType
from app.schemas.monitoring import (
    ErrorStatistics,
    NineRouterMonitoringData,
    ProviderModelInfo,
    RequestStatistics,
    TokenUsage,
    UsageCost,
)

DEFAULT_DATABASE_PATH = Path.home() / ".9router" / "db" / "data.sqlite"
DEFAULT_API_URL = "http://127.0.0.1:20128"

# The ledger tables this collector is allowed to read. Anything else is a bug.
_READABLE_TABLES = frozenset(
    {"usageHistory", "usageDaily", "providerConnections", "combos"}
)

_QUERY_TIMEOUT_SECONDS = 5.0
_MAX_PROVIDERS = 32


class NineRouterCollector(BaseCollector[NineRouterMonitoringData]):
    """Read-only 9Router telemetry from its own SQLite ledger plus a models probe.

    Reads ``usageHistory``/``usageDaily``/``providerConnections`` over a
    ``mode=ro`` connection and asks ``/v1/models`` for service health. It never
    reads API keys, provider credentials, or request payloads, and never writes.
    """

    source_id = "ninerouter"
    source_name = "9Router"
    source_type = SourceType.ROUTING_SERVICE
    collector_id = "ninerouter-read-only"
    data_model = NineRouterMonitoringData

    def __init__(
        self,
        *,
        timeout_seconds: float = 10,
        database_path: Path | None = None,
        api_url: str | None = None,
        window_hours: int = 24,
        configured: bool | None = None,
    ) -> None:
        super().__init__(timeout_seconds=timeout_seconds)
        if not isinstance(window_hours, int) or not 1 <= window_hours <= 24 * 30:
            raise ValueError("window_hours must be between 1 and 720.")
        self.database_path = database_path or DEFAULT_DATABASE_PATH
        self.api_url = (api_url or DEFAULT_API_URL).rstrip("/")
        self.window_hours = window_hours
        # Collection is opt-in: only an explicit configuration decision enables it.
        self.configured = False if configured is None else configured

    async def collect_data(self) -> NineRouterMonitoringData:
        now = datetime.now(UTC)
        window_start = now - timedelta(hours=self.window_hours)
        service_health = await self._probe_service_health()

        if not self.database_path.is_file():
            return NineRouterMonitoringData(service_health=service_health)

        with self._connect() as connection:
            rows = list(self._usage_rows(connection, window_start))
            providers = self._providers(connection, rows)

        return NineRouterMonitoringData(
            service_health=service_health,
            providers=providers or None,
            requests=_request_statistics(rows, window_start, now),
            token_usage=_token_usage(rows),
            costs=_usage_cost(rows),
            errors=_error_statistics(rows),
            # 9Router's ledger records no per-request latency, so the contract
            # stays explicitly empty rather than guessed.
            latency=None,
        )

    # -- reads -------------------------------------------------------------

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        uri = f"file:{self.database_path}?mode=ro"
        connection = sqlite3.connect(
            uri,
            uri=True,
            timeout=_QUERY_TIMEOUT_SECONDS,
            isolation_level=None,
        )
        try:
            connection.row_factory = sqlite3.Row
            connection.execute("PRAGMA query_only = ON")
            yield connection
        finally:
            connection.close()

    def _usage_rows(
        self, connection: sqlite3.Connection, window_start: datetime
    ) -> Iterator[dict[str, object]]:
        if not _table_exists(connection, "usageHistory"):
            return
        cursor = connection.execute(
            "SELECT timestamp, provider, model, promptTokens, completionTokens, "
            "cost, status FROM usageHistory ORDER BY id DESC LIMIT 5000"
        )
        for row in cursor:
            timestamp = _parse_timestamp(row["timestamp"])
            if timestamp is None or timestamp < window_start:
                continue
            yield {
                "timestamp": timestamp,
                "provider": _text(row["provider"]),
                "model": _text(row["model"]),
                "prompt_tokens": _count(row["promptTokens"]),
                "completion_tokens": _count(row["completionTokens"]),
                "cost": _decimal(row["cost"]),
                "status": _text(row["status"]),
            }

    def _providers(
        self, connection: sqlite3.Connection, rows: list[dict[str, object]]
    ) -> list[ProviderModelInfo]:
        seen: dict[str, ProviderModelInfo] = {}
        if _table_exists(connection, "providerConnections"):
            for row in connection.execute(
                "SELECT provider, isActive FROM providerConnections"
            ):
                provider_id = _text(row["provider"])
                if not provider_id:
                    continue
                active = bool(row["isActive"])
                seen.setdefault(
                    provider_id,
                    ProviderModelInfo(
                        provider_id=provider_id[:160],
                        health=ServiceHealth.HEALTHY
                        if active
                        else ServiceHealth.DEGRADED,
                    ),
                )
        for row in rows:
            provider_id = row["provider"]
            model_id = row["model"]
            if not isinstance(provider_id, str) or not provider_id:
                continue
            existing = seen.get(provider_id)
            if existing is None:
                seen[provider_id] = ProviderModelInfo(
                    provider_id=provider_id[:160],
                    model_id=model_id[:200] if isinstance(model_id, str) else None,
                )
            elif existing.model_id is None and isinstance(model_id, str):
                seen[provider_id] = existing.model_copy(
                    update={"model_id": model_id[:200]}
                )
        return list(seen.values())[:_MAX_PROVIDERS]

    async def _probe_service_health(self) -> ServiceHealth:
        # A 2s budget was too tight on a 2-vCPU host while the other collectors
        # were reading /proc and SQLite: the probe timed out and reported
        # "unhealthy" for a router that was answering in milliseconds. The
        # probe now gets the collector's own budget, capped so a hung service
        # still cannot stall the whole snapshot.
        probe_timeout = min(max(self.timeout_seconds, 2.0), 5.0)
        try:
            async with httpx.AsyncClient(timeout=probe_timeout) as client:
                response = await client.get(f"{self.api_url}/v1/models")
        except httpx.HTTPError:
            return ServiceHealth.UNHEALTHY
        if response.status_code != 200:
            return ServiceHealth.DEGRADED
        try:
            payload = response.json()
        except ValueError:
            return ServiceHealth.DEGRADED
        return (
            ServiceHealth.HEALTHY
            if isinstance(payload, dict) and isinstance(payload.get("data"), list)
            else ServiceHealth.DEGRADED
        )


def _table_exists(connection: sqlite3.Connection, table: str) -> bool:
    if table not in _READABLE_TABLES:
        raise ValueError("The collector may only read its allowlisted tables.")
    row = connection.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", (table,)
    ).fetchone()
    return row is not None


def _parse_timestamp(value: object) -> datetime | None:
    if not isinstance(value, str) or not value:
        return None
    candidate = value.strip()
    if candidate.endswith("Z"):
        candidate = f"{candidate[:-1]}+00:00"
    try:
        parsed = datetime.fromisoformat(candidate)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.astimezone(UTC)


def _text(value: object) -> str | None:
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def _count(value: object) -> int | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value >= 0 else None
    if isinstance(value, float):
        return int(value) if value >= 0 else None
    return None


def _decimal(value: object) -> Decimal | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if value < 0:
        return None
    return Decimal(str(round(float(value), 6)))


def _request_statistics(
    rows: list[dict[str, object]], window_start: datetime, window_end: datetime
) -> RequestStatistics | None:
    if not rows:
        return None
    success = sum(1 for row in rows if row["status"] in {"ok", "success"})
    failure = sum(
        1
        for row in rows
        if row["status"] is not None and row["status"] not in {"ok", "success"}
    )
    return RequestStatistics(
        window_started_at=window_start,
        window_ended_at=window_end,
        request_count=len(rows),
        success_count=success,
        failure_count=failure,
    )


def _token_usage(rows: list[dict[str, object]]) -> TokenUsage | None:
    if not rows:
        return None
    input_tokens = sum(row["prompt_tokens"] or 0 for row in rows)
    output_tokens = sum(row["completion_tokens"] or 0 for row in rows)
    return TokenUsage(
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        total_tokens=input_tokens + output_tokens,
    )


def _usage_cost(rows: list[dict[str, object]]) -> UsageCost | None:
    amounts = [row["cost"] for row in rows if isinstance(row["cost"], Decimal)]
    if not amounts:
        return None
    total = sum(amounts, Decimal(0))
    return UsageCost(
        amount=total.quantize(Decimal("0.000001")),
        currency="USD",
        estimated=True,
        source_note="9Router usageHistory ledger; provider-reported per-request cost",
    )


def _error_statistics(rows: list[dict[str, object]]) -> ErrorStatistics | None:
    if not rows:
        return None
    failures = sum(
        1
        for row in rows
        if row["status"] is not None and row["status"] not in {"ok", "success"}
    )
    return ErrorStatistics(
        error_count=failures,
        error_rate_percent=round(failures / len(rows) * 100.0, 2),
    )
