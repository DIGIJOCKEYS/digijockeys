from __future__ import annotations

import asyncio
import re
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Literal

from app.collectors.base import BaseCollector
from app.schemas.common import (
    DataProvenance,
    ServiceHealth,
    SourceType,
)
from app.schemas.monitoring import (
    AgentIdentity,
    AgentSessionInfo,
    HermesAgentRecord,
    HermesGatewayState,
    HermesMonitoringData,
)

HERMES_HOME = Path.home() / ".hermes"

_QUERY_TIMEOUT_SECONDS = 5.0
_SYSTEMCTL_TIMEOUT_SECONDS = 3.0
_MAX_AGENTS = 16

# A session whose newest message is older than this is not "working" any more.
ACTIVE_WINDOW = timedelta(minutes=15)

AgentStatus = Literal["working", "reviewing", "collaborating", "idle", "unknown"]


class HermesCollector(BaseCollector[HermesMonitoringData]):
    """Read-only Hermes runtime view from each profile's own ``state.db``.

    Agents are discovered from the filesystem (``~/.hermes`` plus every folder
    under ``~/.hermes/profiles``) rather than configured, so a new profile shows
    up automatically. Session rows are read over ``mode=ro`` connections; the
    only subprocess is ``systemctl --user is-active`` with a fixed argument list
    and no shell. Gateway health is reported separately from agent state.
    """

    source_id = "hermes"
    source_name = "Hermes Agent"
    source_type = SourceType.AGENT_RUNTIME
    collector_id = "hermes-read-only"
    data_model = HermesMonitoringData

    def __init__(
        self,
        *,
        timeout_seconds: float = 10,
        hermes_home: Path | None = None,
        active_window: timedelta = ACTIVE_WINDOW,
        systemctl: str | None = "systemctl",
        configured: bool | None = None,
    ) -> None:
        super().__init__(timeout_seconds=timeout_seconds)
        if not isinstance(active_window, timedelta) or active_window <= timedelta(0):
            raise ValueError("active_window must be a positive timedelta.")
        self.hermes_home = hermes_home or HERMES_HOME
        self.active_window = active_window
        self.systemctl = systemctl
        # Collection is opt-in: only an explicit configuration decision enables it.
        self.configured = False if configured is None else configured

    async def collect_data(self) -> HermesMonitoringData:
        now = datetime.now(UTC)
        profiles = self._discover_profiles()
        agents: list[HermesAgentRecord] = []
        gateway_states: list[ServiceHealth] = []

        for profile in profiles[:_MAX_AGENTS]:
            state = self._profile_state(profile, now)
            gateway = await self._gateway_health(profile)
            if gateway is not None:
                gateway_states.append(gateway)
            agents.append(
                HermesAgentRecord(
                    identity=AgentIdentity(
                        agent_id=profile.name,
                        profile_id=profile.name,
                        display_name=profile.display_name,
                        registered=True,
                    ),
                    status=state.status,
                    current_task=None,
                    session=state.session,
                    model_id=state.model_id,
                    last_activity_at=state.last_activity_at,
                    provenance=DataProvenance(
                        source_id=self.source_id,
                        collector_id=self.collector_id,
                        record_id=state.session_id,
                        observed_at=now,
                    ),
                )
            )

        return HermesMonitoringData(
            gateway=(
                HermesGatewayState(
                    health=_aggregate_gateway_health(gateway_states),
                    observed_at=now,
                    provenance=DataProvenance(
                        source_id=self.source_id,
                        collector_id=self.collector_id,
                        observed_at=now,
                    ),
                )
                if gateway_states
                else HermesGatewayState(health=ServiceHealth.NOT_AVAILABLE)
            ),
            agents=agents or None,
        )

    # -- discovery ---------------------------------------------------------

    def _discover_profiles(self) -> list[_Profile]:
        profiles: list[_Profile] = []
        if self.hermes_home.is_dir():
            profiles.append(
                _Profile(
                    name="default",
                    directory=self.hermes_home,
                    display_name="default",
                    gateway_unit="hermes-gateway",
                )
            )
        profiles_root = self.hermes_home / "profiles"
        if profiles_root.is_dir():
            try:
                entries = sorted(
                    (entry for entry in profiles_root.iterdir() if entry.is_dir()),
                    key=lambda entry: entry.name,
                )
            except OSError:
                entries = []
            for entry in entries:
                if not _SAFE_PROFILE.fullmatch(entry.name):
                    continue
                profiles.append(
                    _Profile(
                        name=entry.name,
                        directory=entry,
                        display_name=entry.name,
                        gateway_unit=f"hermes-gateway-{entry.name}",
                    )
                )
        return profiles

    # -- per-profile reads -------------------------------------------------

    def _profile_state(self, profile: _Profile, now: datetime) -> _ProfileState:
        database = profile.directory / "state.db"
        if not database.is_file():
            return _ProfileState(status="unknown")
        try:
            with self._connect(database) as connection:
                row = connection.execute(
                    "SELECT s.id, s.model, s.source, "
                    "s.message_count, s.tool_call_count, s.started_at, s.ended_at, "
                    "s.input_tokens, s.output_tokens, s.estimated_cost_usd, "
                    "s.cost_status, MAX(m.timestamp) AS last_message_at "
                    "FROM sessions s LEFT JOIN messages m ON m.session_id = s.id "
                    "GROUP BY s.id ORDER BY COALESCE(MAX(m.timestamp), s.started_at) DESC "
                    "LIMIT 1"
                ).fetchone()
        except sqlite3.Error:
            return _ProfileState(status="unknown")

        if row is None:
            return _ProfileState(status="idle")

        last_activity = _epoch_to_datetime(
            row["last_message_at"]
        ) or _epoch_to_datetime(row["started_at"])
        session_id = row["id"] if isinstance(row["id"], str) else None
        model_id = row["model"] if isinstance(row["model"], str) else None
        is_open = row["ended_at"] is None

        status: AgentStatus = "unknown"
        if last_activity is not None:
            fresh = now - last_activity <= self.active_window
            if fresh and is_open:
                status = "collaborating" if row["source"] == "telegram" else "working"
            elif fresh:
                status = "working"
            else:
                status = "idle"
        elif is_open:
            status = "idle"

        return _ProfileState(
            status=status,
            session_id=session_id,
            model_id=model_id,
            last_activity_at=last_activity,
            session=(
                AgentSessionInfo(
                    session_id=session_id,
                    started_at=_epoch_to_datetime(row["started_at"]),
                    last_activity_at=last_activity,
                )
                if session_id
                else None
            ),
        )

    @contextmanager
    def _connect(self, database: Path) -> Iterator[sqlite3.Connection]:
        connection = sqlite3.connect(
            f"file:{database}?mode=ro",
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

    # -- gateway health ----------------------------------------------------

    async def _gateway_health(self, profile: _Profile) -> ServiceHealth | None:
        if not self.systemctl:
            return None
        if not _SAFE_UNIT.fullmatch(profile.gateway_unit):
            return None
        try:
            process = await asyncio.create_subprocess_exec(
                self.systemctl,
                "--user",
                "is-active",
                profile.gateway_unit,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.DEVNULL,
            )
            stdout, _ = await asyncio.wait_for(
                process.communicate(), timeout=_SYSTEMCTL_TIMEOUT_SECONDS
            )
        except (OSError, TimeoutError):
            return None
        answer = stdout.decode("utf-8", "replace").strip()
        if answer == "active":
            return ServiceHealth.HEALTHY
        if answer in {"inactive", "failed", "activating", "deactivating"}:
            return ServiceHealth.UNHEALTHY
        return ServiceHealth.UNKNOWN


_SAFE_PROFILE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$")
_SAFE_UNIT = re.compile(r"^[A-Za-z0-9@._:-]{1,120}$")


class _Profile:
    __slots__ = ("directory", "display_name", "gateway_unit", "name")

    def __init__(
        self, *, name: str, directory: Path, display_name: str, gateway_unit: str
    ) -> None:
        self.name = name
        self.directory = directory
        self.display_name = display_name
        self.gateway_unit = gateway_unit


class _ProfileState:
    __slots__ = ("last_activity_at", "model_id", "session", "session_id", "status")

    def __init__(
        self,
        *,
        status: AgentStatus,
        session_id: str | None = None,
        model_id: str | None = None,
        last_activity_at: datetime | None = None,
        session: AgentSessionInfo | None = None,
    ) -> None:
        self.status = status
        self.session_id = session_id
        self.model_id = model_id
        self.last_activity_at = last_activity_at
        self.session = session


def _aggregate_gateway_health(states: list[ServiceHealth]) -> ServiceHealth:
    """Report the worst observed gateway state; absence is never health.

    Every profile runs its own gateway unit, so a single running unit must not
    make a stopped one invisible.
    """
    if not states:
        return ServiceHealth.NOT_AVAILABLE
    if ServiceHealth.UNHEALTHY in states:
        return ServiceHealth.UNHEALTHY
    if ServiceHealth.DEGRADED in states or ServiceHealth.UNKNOWN in states:
        return ServiceHealth.DEGRADED
    return ServiceHealth.HEALTHY


def _epoch_to_datetime(value: object) -> datetime | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if value <= 0:
        return None
    try:
        return datetime.fromtimestamp(float(value), tz=UTC)
    except (OverflowError, OSError, ValueError):
        return None
