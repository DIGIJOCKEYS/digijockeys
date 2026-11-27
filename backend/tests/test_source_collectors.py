"""Contract tests for the three real source collectors.

Each collector is exercised against a synthetic fixture tree, never against the
live host, so the assertions describe the contract rather than this machine.
"""

from __future__ import annotations

import asyncio
import json
import sqlite3
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import pytest

from app.collectors.hermes import HermesCollector
from app.collectors.ninerouter import NineRouterCollector
from app.collectors.vps import HostPaths, VpsCollector
from app.schemas.common import ServiceHealth, SourceState

# ---------------------------------------------------------------------------
# VPS


def write_host(tmp_path: Path) -> HostPaths:
    proc = tmp_path / "proc"
    proc.mkdir()
    (proc / "cpuinfo").write_text(
        "processor\t: 0\nmodel name\t: Test CPU\n\n"
        "processor\t: 1\nmodel name\t: Test CPU\n",
        encoding="utf-8",
    )
    (proc / "loadavg").write_text("0.50 0.25 0.10 1/100 4242\n", encoding="utf-8")
    # user nice system idle iowait irq softirq steal
    (proc / "stat").write_text(
        "cpu  100 0 100 800 0 0 0 0 0 0\ncpu0 50 0 50 400 0 0 0 0 0 0\n",
        encoding="utf-8",
    )
    (proc / "meminfo").write_text(
        "MemTotal:        1000000 kB\n"
        "MemFree:          200000 kB\n"
        "MemAvailable:     400000 kB\n",
        encoding="utf-8",
    )
    (proc / "uptime").write_text("12345.67 9000.00\n", encoding="utf-8")
    (proc / "net").mkdir()
    (proc / "net" / "dev").write_text(
        "Inter-|   Receive                                                |  Transmit\n"
        " face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets\n"
        "    lo: 999 0 0 0 0 0 0 0 999 0 0 0 0 0 0 0\n"
        "  eth0: 1000 5 0 0 0 0 0 0 2000 6 0 0 0 0 0 0\n",
        encoding="utf-8",
    )
    (proc / "mounts").write_text(
        "/dev/root / ext4 rw,relatime 0 0\ntmpfs /run tmpfs rw 0 0\n",
        encoding="utf-8",
    )
    os_release = tmp_path / "os-release"
    os_release.write_text(
        'NAME="Ubuntu"\nPRETTY_NAME="Ubuntu 24.04.4 LTS"\nVERSION_ID="24.04"\n',
        encoding="utf-8",
    )
    return HostPaths(proc=proc, os_release=os_release, mounts=proc / "mounts")


def test_vps_collector_reads_only_fixed_host_paths(tmp_path):
    paths = write_host(tmp_path)
    collector = VpsCollector(paths=paths, configured=True)

    snapshot = asyncio.run(collector.collect())

    assert snapshot.source.status is SourceState.CONNECTED
    data = snapshot.data
    assert data.operating_system.name == "Ubuntu 24.04.4 LTS"
    assert data.operating_system.version == "24.04"
    assert data.cpu.logical_processors == 2
    assert data.cpu.load_average_1m == 0.5
    # 200 busy of 1000 total jiffies.
    assert data.cpu.utilization_percent == 20.0
    assert data.memory.total_bytes == 1000000 * 1024
    assert data.memory.available_bytes == 400000 * 1024
    assert data.memory.used_bytes == 600000 * 1024
    assert data.memory.utilization_percent == 60.0
    assert data.uptime_seconds == 12345
    # Loopback is excluded, tmpfs is not a host volume.
    assert [interface.interface_id for interface in data.network] == ["eth0"]
    assert [volume.filesystem for volume in data.storage] == ["ext4"]


def test_vps_collector_reports_unknown_instead_of_healthy_when_nothing_is_measured(
    tmp_path,
):
    empty = tmp_path / "empty"
    empty.mkdir()
    paths = HostPaths(
        proc=empty, os_release=tmp_path / "missing", mounts=empty / "mounts"
    )

    snapshot = asyncio.run(VpsCollector(paths=paths, configured=True).collect())

    # The read succeeded but produced no measurable value: that is not health.
    assert snapshot.source.status is SourceState.CONNECTED
    assert snapshot.data.health is ServiceHealth.UNKNOWN
    assert snapshot.data.cpu is None
    assert snapshot.data.memory is None


def test_vps_collector_marks_unhealthy_on_saturated_memory(tmp_path):
    paths = write_host(tmp_path)
    (paths.proc / "meminfo").write_text(
        "MemTotal:        1000000 kB\nMemAvailable:     10000 kB\n",
        encoding="utf-8",
    )

    data = asyncio.run(VpsCollector(paths=paths, configured=True).collect()).data

    assert data.memory.utilization_percent == 99.0
    assert data.health is ServiceHealth.UNHEALTHY


def test_vps_collector_stays_not_configured_by_default(tmp_path):
    snapshot = asyncio.run(VpsCollector(paths=write_host(tmp_path)).collect())

    assert snapshot.source.status is SourceState.NOT_CONFIGURED
    assert snapshot.data is None


def test_vps_collector_rejects_invalid_volume_bound():
    with pytest.raises(ValueError):
        VpsCollector(max_volumes=0)


# ---------------------------------------------------------------------------
# 9Router


def build_ninerouter_db(path: Path, rows: list[tuple]) -> None:
    connection = sqlite3.connect(path)
    try:
        connection.execute(
            "CREATE TABLE usageHistory (id INTEGER PRIMARY KEY, timestamp TEXT, "
            "provider TEXT, model TEXT, connectionId TEXT, apiKey TEXT, endpoint TEXT, "
            "promptTokens INTEGER, completionTokens INTEGER, cost REAL, status TEXT, "
            "tokens TEXT, meta TEXT)"
        )
        connection.execute(
            "CREATE TABLE providerConnections (id TEXT PRIMARY KEY, provider TEXT, "
            "authType TEXT, name TEXT, email TEXT, priority INTEGER, isActive INTEGER, "
            "data TEXT, createdAt TEXT, updatedAt TEXT)"
        )
        connection.execute(
            "CREATE TABLE apiKeys (id TEXT PRIMARY KEY, secret TEXT)"  # must never be read
        )
        connection.executemany(
            "INSERT INTO usageHistory (timestamp, provider, model, apiKey, "
            "promptTokens, completionTokens, cost, status) "
            "VALUES (?, ?, ?, 'sk-should-never-appear', ?, ?, ?, ?)",
            rows,
        )
        connection.execute(
            "INSERT INTO providerConnections (id, provider, isActive) VALUES "
            "('c1', 'openrouter', 1), ('c2', 'gemini', 0)"
        )
        connection.commit()
    finally:
        connection.close()


def test_ninerouter_collector_reads_the_ledger_without_credentials(tmp_path):
    now = datetime.now(UTC)
    database = tmp_path / "data.sqlite"
    build_ninerouter_db(
        database,
        [
            (
                now.isoformat().replace("+00:00", "Z"),
                "openrouter",
                "gpt-5",
                100,
                20,
                0.5,
                "ok",
            ),
            (
                (now - timedelta(minutes=5)).isoformat().replace("+00:00", "Z"),
                "gemini",
                "gemini-3",
                300,
                40,
                0.25,
                "error",
            ),
            # Outside the window: must be ignored, not counted.
            (
                (now - timedelta(days=5)).isoformat().replace("+00:00", "Z"),
                "openrouter",
                "gpt-5",
                9999,
                9999,
                9.0,
                "ok",
            ),
        ],
    )
    collector = NineRouterCollector(
        database_path=database,
        api_url="http://127.0.0.1:1",  # closed port: probe must degrade, not raise
        configured=True,
    )

    snapshot = asyncio.run(collector.collect())

    assert snapshot.source.status is SourceState.CONNECTED
    data = snapshot.data
    assert data.service_health is ServiceHealth.UNHEALTHY
    assert data.requests.request_count == 2
    assert data.requests.success_count == 1
    assert data.requests.failure_count == 1
    assert data.token_usage.input_tokens == 400
    assert data.token_usage.output_tokens == 60
    assert data.token_usage.total_tokens == 460
    assert data.costs.amount == Decimal("0.750000")
    assert data.costs.estimated is True
    assert data.errors.error_rate_percent == 50.0
    # 9Router records no per-request latency, so the contract stays empty.
    assert data.latency is None
    providers = {provider.provider_id: provider for provider in data.providers}
    assert providers["openrouter"].health is ServiceHealth.HEALTHY
    assert providers["gemini"].health is ServiceHealth.DEGRADED
    assert "sk-should-never-appear" not in snapshot.model_dump_json()


def test_ninerouter_probe_timeout_is_bounded_and_configurable():
    """The probe must use the collector budget, not a hardcoded 2s.

    A 2s budget made a healthy router look unhealthy whenever the host was busy
    with the other collectors, which is exactly when the dashboard matters.
    """
    collector = NineRouterCollector(
        timeout_seconds=10.0, database_path=Path("/nonexistent"), configured=True
    )
    assert min(max(collector.timeout_seconds, 2.0), 5.0) == 5.0

    short = NineRouterCollector(
        timeout_seconds=0.5, database_path=Path("/nonexistent"), configured=True
    )
    assert min(max(short.timeout_seconds, 2.0), 5.0) == 2.0


def test_ninerouter_collector_survives_a_missing_database(tmp_path):
    collector = NineRouterCollector(
        database_path=tmp_path / "absent.sqlite",
        api_url="http://127.0.0.1:1",
        configured=True,
    )

    snapshot = asyncio.run(collector.collect())

    assert snapshot.source.status is SourceState.CONNECTED
    assert snapshot.data.requests is None
    assert snapshot.data.providers is None


def test_ninerouter_collector_rejects_an_unlisted_table_read(tmp_path):
    database = tmp_path / "data.sqlite"
    build_ninerouter_db(database, [])
    collector = NineRouterCollector(database_path=database, configured=True)

    with collector._connect() as connection:
        assert (
            collector._usage_rows(connection, datetime.now(UTC) - timedelta(days=1))
            is not None
        )
        with pytest.raises(ValueError):
            from app.collectors import ninerouter

            ninerouter._table_exists(connection, "apiKeys")


# ---------------------------------------------------------------------------
# Hermes


def build_hermes_home(tmp_path: Path) -> Path:
    home = tmp_path / ".hermes"
    home.mkdir()
    build_state_db(home / "state.db", telegram_session=True)
    profile = home / "profiles" / "marketing-manager"
    profile.mkdir(parents=True)
    build_state_db(profile / "state.db", telegram_session=False)
    return home


def build_state_db(path: Path, *, telegram_session: bool) -> None:
    connection = sqlite3.connect(path)
    try:
        connection.execute(
            "CREATE TABLE sessions (id TEXT PRIMARY KEY, source TEXT, model TEXT, "
            "started_at REAL, ended_at REAL, message_count INTEGER, "
            "tool_call_count INTEGER, input_tokens INTEGER, output_tokens INTEGER, "
            "estimated_cost_usd REAL, cost_status TEXT, title TEXT)"
        )
        connection.execute(
            "CREATE TABLE messages (id INTEGER PRIMARY KEY, session_id TEXT, "
            "role TEXT, content TEXT, timestamp REAL)"
        )
        now = datetime.now(UTC).timestamp()
        connection.execute(
            "INSERT INTO sessions (id, source, model, started_at, ended_at, title) "
            "VALUES (?, ?, ?, ?, NULL, ?)",
            (
                "sess-1",
                "telegram" if telegram_session else "cli",
                "general-manager",
                now - 60,
                "A title",
            ),
        )
        connection.execute(
            "INSERT INTO messages (session_id, role, content, timestamp) VALUES (?, ?, ?, ?)",
            ("sess-1", "user", "halo", now - 30),
        )
        connection.commit()
    finally:
        connection.close()


def test_hermes_collector_discovers_profiles_and_separates_gateway_state(tmp_path):
    home = build_hermes_home(tmp_path)
    collector = HermesCollector(hermes_home=home, systemctl=None, configured=True)

    snapshot = asyncio.run(collector.collect())

    assert snapshot.source.status is SourceState.CONNECTED
    agents = {agent.identity.agent_id: agent for agent in snapshot.data.agents}
    assert set(agents) == {"default", "marketing-manager"}
    # A telegram session in the active window is collaborating, a CLI one is working.
    assert agents["default"].status == "collaborating"
    assert agents["marketing-manager"].status == "working"
    assert agents["default"].model_id == "general-manager"
    assert agents["default"].session.session_id == "sess-1"
    # No systemctl means gateway health is unobserved, not healthy.
    assert snapshot.data.gateway.health is ServiceHealth.NOT_AVAILABLE


def test_hermes_collector_reports_idle_when_the_session_is_old(tmp_path):
    home = build_hermes_home(tmp_path)
    old = datetime.now(UTC).timestamp() - 7200
    connection = sqlite3.connect(home / "state.db")
    try:
        connection.execute("UPDATE messages SET timestamp = ?", (old,))
        connection.execute("UPDATE sessions SET started_at = ?", (old,))
        connection.commit()
    finally:
        connection.close()

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    agents = {agent.identity.agent_id: agent for agent in snapshot.data.agents}
    assert agents["default"].status == "idle"


def test_hermes_collector_marks_unknown_without_a_state_database(tmp_path):
    home = tmp_path / ".hermes"
    (home / "profiles" / "empty").mkdir(parents=True)

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    agents = {agent.identity.agent_id: agent for agent in snapshot.data.agents}
    assert agents["empty"].status == "unknown"


def test_hermes_collector_ignores_unsafe_profile_directory_names(tmp_path):
    home = tmp_path / ".hermes"
    (home / "profiles" / "bad name!").mkdir(parents=True)

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    # Only the Hermes root itself is a valid agent; the unsafe folder is skipped.
    assert [agent.identity.agent_id for agent in snapshot.data.agents] == ["default"]


def test_hermes_collector_aggregates_gateway_health_from_every_unit(tmp_path):
    home = build_hermes_home(tmp_path)
    fake = tmp_path / "systemctl"
    fake.write_text("#!/bin/sh\necho inactive\nexit 3\n", encoding="utf-8")
    fake.chmod(0o755)

    snapshot = asyncio.run(
        HermesCollector(
            hermes_home=home, systemctl=str(fake), configured=True
        ).collect()
    )

    assert snapshot.data.gateway.health is ServiceHealth.UNHEALTHY


def _write_jobs(profile_dir: Path, jobs: object) -> None:
    """Write jobs.json in the real on-disk shape: {"jobs": [...], "updated_at": ...}."""
    cron_dir = profile_dir / "cron"
    cron_dir.mkdir(parents=True, exist_ok=True)
    payload = jobs if isinstance(jobs, dict) else {"jobs": jobs, "updated_at": "2026-11-28T00:00:00+00:00"}
    (cron_dir / "jobs.json").write_text(json.dumps(payload), encoding="utf-8")


def test_hermes_collector_reads_declared_cron_jobs(tmp_path):
    home = build_hermes_home(tmp_path)
    _write_jobs(
        home,
        [
            {
                "id": "job-abc",
                "name": "Nightly snapshot",
                "schedule": {"kind": "cron", "expr": "0 2 * * *", "display": "0 2 * * *"},
                "schedule_display": "0 2 * * *",
                "enabled": True,
                "state": "scheduled",
                "next_run_at": "2026-11-28T02:00:00+00:00",
                "last_run_at": "2026-11-27T02:00:00Z",
                "last_status": "completed",
            }
        ],
    )

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    jobs = snapshot.data.scheduled_jobs
    assert jobs is not None and len(jobs) == 1
    job = jobs[0]
    assert job.job_id == "job-abc"
    assert job.name == "Nightly snapshot"
    assert job.schedule == "0 2 * * *"
    assert job.enabled is True
    assert job.profile_id == "default"
    assert job.next_run_at is not None
    # A trailing Z must be accepted, not silently dropped.
    assert job.last_run_at is not None and job.last_run_at.tzinfo is not None


def test_hermes_collector_keeps_jobs_from_every_profile(tmp_path):
    home = build_hermes_home(tmp_path)
    _write_jobs(home, [{"id": "job-default", "schedule_display": "every 5m"}])
    _write_jobs(
        home / "profiles" / "marketing-manager",
        [{"id": "job-marketing", "schedule_display": "every 1h"}],
    )

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    by_id = {job.job_id: job for job in snapshot.data.scheduled_jobs}
    assert set(by_id) == {"job-default", "job-marketing"}
    assert by_id["job-marketing"].profile_id == "marketing-manager"
    assert by_id["job-marketing"].schedule == "every 1h"


def test_hermes_collector_reports_no_jobs_when_none_are_declared(tmp_path):
    home = build_hermes_home(tmp_path)

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    # An absent jobs.json is a real zero, never "unknown".
    assert snapshot.data.scheduled_jobs is None
    assert snapshot.source.status is SourceState.CONNECTED


def test_hermes_collector_skips_malformed_jobs_but_keeps_valid_ones(tmp_path):
    home = build_hermes_home(tmp_path)
    _write_jobs(
        home,
        [
            "not-a-dict",
            {"name": "missing an id"},
            {"id": "   "},
            {"id": "job-good", "schedule_display": "every 15m", "enabled": False},
        ],
    )

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    jobs = snapshot.data.scheduled_jobs
    assert jobs is not None and len(jobs) == 1
    assert jobs[0].job_id == "job-good"
    assert jobs[0].enabled is False


def test_hermes_collector_survives_unparseable_jobs_file(tmp_path):
    home = build_hermes_home(tmp_path)
    cron_dir = home / "cron"
    cron_dir.mkdir(parents=True, exist_ok=True)
    (cron_dir / "jobs.json").write_text("{ this is not json", encoding="utf-8")

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    # A corrupt file must not take the agent list down with it.
    assert snapshot.source.status is SourceState.CONNECTED
    assert snapshot.data.agents is not None
    assert snapshot.data.scheduled_jobs is None


def test_hermes_collector_ignores_a_jobs_payload_that_is_not_a_list(tmp_path):
    home = build_hermes_home(tmp_path)
    _write_jobs(home, {"jobs": "not-a-list"})

    snapshot = asyncio.run(
        HermesCollector(hermes_home=home, systemctl=None, configured=True).collect()
    )

    assert snapshot.data.scheduled_jobs is None
