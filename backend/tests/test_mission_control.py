"""Contract tests for the mission-control collectors.

Every test builds a synthetic Hermes home in ``tmp_path``; nothing here reads the
live host. The point is to pin the contract the dashboard depends on: missing
data must surface as absent, never as a plausible zero.
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

from app.collectors.mission_control import (
    collect_dashboard_state,
    collect_folders,
    collect_logs,
    collect_memory,
    collect_schedules,
    collect_sessions,
    collect_tasks,
    collect_usage,
)

# -- fixtures --------------------------------------------------------------


def make_kanban(tmp_path: Path) -> Path:
    path = tmp_path / "kanban.db"
    connection = sqlite3.connect(path)
    connection.executescript(
        """
        CREATE TABLE tasks (
            id TEXT PRIMARY KEY, title TEXT, body TEXT, assignee TEXT, status TEXT,
            priority TEXT, created_by TEXT, created_at REAL, started_at REAL,
            completed_at REAL, workspace_kind TEXT, project_id TEXT,
            consecutive_failures INTEGER, last_failure_error TEXT, skills TEXT,
            model_override TEXT, session_id TEXT, block_kind TEXT
        );
        CREATE TABLE task_runs (
            id INTEGER PRIMARY KEY, task_id TEXT, status TEXT
        );
        CREATE TABLE task_events (
            id INTEGER PRIMARY KEY, task_id TEXT, kind TEXT, created_at REAL
        );
        """
    )
    connection.execute(
        "INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            "t1",
            "Ship dashboard",
            "Body text",
            "default",
            "done",
            "high",
            "operator",
            1795700000.0,
            1795700100.0,
            1795700200.0,
            "git",
            "digijockyes-office",
            0,
            None,
            json.dumps(["hermes-agent"]),
            None,
            "sess-1",
            None,
        ),
    )
    connection.execute(
        "INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            "t2",
            "Blocked task",
            None,
            "marketing-manager",
            "blocked",
            None,
            None,
            1795710000.0,
            None,
            None,
            None,
            None,
            3,
            "router unreachable",
            None,
            None,
            None,
            "dependency",
        ),
    )
    connection.execute("INSERT INTO task_runs VALUES (1,'t1','succeeded')")
    connection.execute("INSERT INTO task_runs VALUES (2,'t2','failed')")
    connection.execute("INSERT INTO task_events VALUES (1,'t1','completed',1795700200.0)")
    connection.commit()
    connection.close()
    return path


def make_state(tmp_path: Path) -> Path:
    path = tmp_path / "state.db"
    connection = sqlite3.connect(path)
    connection.executescript(
        """
        CREATE TABLE sessions (
            id TEXT PRIMARY KEY, source TEXT, model TEXT, title TEXT,
            started_at REAL, ended_at REAL, message_count INTEGER,
            tool_call_count INTEGER, input_tokens INTEGER, output_tokens INTEGER,
            cache_read_tokens INTEGER, cache_write_tokens INTEGER,
            reasoning_tokens INTEGER, estimated_cost_usd REAL,
            actual_cost_usd REAL, cost_status TEXT, api_call_count INTEGER,
            profile_name TEXT, chat_type TEXT, cwd TEXT
        );
        CREATE TABLE messages (
            id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, tool_name TEXT,
            timestamp REAL, content TEXT
        );
        CREATE TABLE session_model_usage (
            session_id TEXT, model TEXT, billing_provider TEXT, billing_mode TEXT,
            task TEXT, api_call_count INTEGER, input_tokens INTEGER,
            output_tokens INTEGER, cache_read_tokens INTEGER,
            cache_write_tokens INTEGER, reasoning_tokens INTEGER,
            estimated_cost_usd REAL, actual_cost_usd REAL, cost_status TEXT,
            cost_source TEXT, first_seen REAL, last_seen REAL
        );
        """
    )
    connection.execute(
        "INSERT INTO sessions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            "s1",
            "telegram",
            "general-manager",
            "Test session",
            1795700000.0,
            None,
            12,
            5,
            1000,
            200,
            50,
            0,
            10,
            0.0,
            0.0,
            "unknown",
            7,
            None,
            "private",
            "/home/ubuntu",
        ),
    )
    connection.execute(
        "INSERT INTO messages VALUES (1,'s1','user',NULL,1795700100.0,'hello')"
    )
    connection.execute(
        "INSERT INTO messages VALUES (2,'s1','assistant','terminal',1795700200.0,'done')"
    )
    connection.execute(
        "INSERT INTO session_model_usage VALUES "
        "('s1','general-manager','custom','payg','task',7,1000,200,50,0,10,0.0,0.0,"
        "'unknown','router',1795700000.0,1795700200.0)"
    )
    connection.commit()
    connection.close()
    return path


def make_hermes_home(tmp_path: Path) -> Path:
    home = tmp_path / "hermes"
    (home / "memories").mkdir(parents=True)
    (home / "memories" / "MEMORY.md").write_text("# Notes\nkeep this\n")
    (home / "memories" / "USER.md").write_text("terse style\n")
    (home / "cron").mkdir()
    (home / "cron" / "jobs.json").write_text(
        json.dumps(
            {
                "jobs": [
                    {
                        "id": "job-1",
                        "name": "Nightly",
                        "schedule_display": "every 5m",
                        "enabled": True,
                        "next_run_at": "2026-11-28T05:07:00+00:00",
                        "last_status": "ok",
                    },
                    {"id": "job-2", "enabled": False},
                ]
            }
        )
    )
    (home / "logs").mkdir()
    (home / "logs" / "agent.log").write_text("line one\nline two\n")
    (home / "skills").mkdir()
    (home / "skills" / "some-skill").mkdir()
    make_kanban(home)
    make_state(home)
    return home


# -- tasks -----------------------------------------------------------------


def test_tasks_reads_board_and_counts_by_status(tmp_path: Path):
    payload = collect_tasks(make_kanban(tmp_path))

    assert payload is not None
    assert payload["total"] == 2
    assert payload["counts"] == {"done": 1, "blocked": 1}

    blocked = next(task for task in payload["tasks"] if task["id"] == "t2")
    assert blocked["consecutive_failures"] == 3
    assert blocked["last_failure_error"] == "router unreachable"
    assert blocked["runs"] == {"failed": 1}

    done = next(task for task in payload["tasks"] if task["id"] == "t1")
    assert done["skills"] == ["hermes-agent"]
    assert done["completed_at"] is not None


def test_tasks_absent_database_is_unavailable_not_empty(tmp_path: Path):
    # A missing kanban.db means "cannot read", which the UI must not render as
    # "zero tasks" — that would look like a healthy empty board.
    assert collect_tasks(tmp_path / "nope.db") is None


def test_tasks_unreadable_schema_is_unavailable(tmp_path: Path):
    broken = tmp_path / "kanban.db"
    sqlite3.connect(broken).close()
    assert collect_tasks(broken) is None


# -- sessions / usage ------------------------------------------------------


def test_sessions_reports_open_state_and_recent_messages(tmp_path: Path):
    payload = collect_sessions(make_state(tmp_path))

    assert payload is not None
    assert payload["open_sessions"] == 1
    session = payload["sessions"][0]
    assert session["open"] is True
    assert session["model"] == "general-manager"
    assert session["started_at"].startswith("2026-")
    assert [m["role"] for m in payload["recent_messages"]] == ["assistant", "user"]


def test_usage_marks_unpriced_costs_rather_than_claiming_zero_spend(tmp_path: Path):
    payload = collect_usage(make_state(tmp_path))

    assert payload is not None
    assert payload["cost_priced"] is False
    assert payload["models"][0]["model"] == "general-manager"
    assert payload["totals"]["input_tokens"] == 1000


def test_usage_flags_pricing_when_router_reports_a_cost(tmp_path: Path):
    database = make_state(tmp_path)
    connection = sqlite3.connect(database)
    connection.execute(
        "UPDATE session_model_usage SET estimated_cost_usd = 0.42"
    )
    connection.commit()
    connection.close()

    payload = collect_usage(database)

    assert payload is not None
    assert payload["cost_priced"] is True


# -- memory / folders / logs -----------------------------------------------


def test_memory_reads_files_and_caps_oversized_ones(tmp_path: Path):
    home = tmp_path / "hermes"
    (home / "memories").mkdir(parents=True)
    (home / "memories" / "MEMORY.md").write_text("small")
    (home / "memories" / "HUGE.md").write_text("x" * 300_000)

    payload = collect_memory(home)

    assert payload is not None
    names = {entry["name"]: entry for entry in payload["files"]}
    assert names["MEMORY.md"]["content"] == "small"
    assert names["HUGE.md"]["truncated"] is True
    assert names["HUGE.md"]["content"] is None


def test_folders_lists_groups_and_marks_kinds(tmp_path: Path):
    home = make_hermes_home(tmp_path)
    payload = collect_folders(home)

    assert payload is not None
    groups = {group["name"]: group for group in payload["groups"]}
    assert "memories" in groups
    kinds = {entry["name"]: entry["kind"] for entry in groups["memories"]["entries"]}
    assert kinds["MEMORY.md"] == "file"


def test_logs_tails_newest_lines(tmp_path: Path):
    home = make_hermes_home(tmp_path)
    payload = collect_logs(home)

    assert payload is not None
    agent = next(f for f in payload["files"] if f["name"] == "agent.log")
    assert agent["lines"] == ["line one", "line two"]


def test_logs_strips_control_characters(tmp_path: Path):
    home = tmp_path / "hermes"
    (home / "logs").mkdir(parents=True)
    (home / "logs" / "agent.log").write_text("ok\x00\x1b[31mbad\n")

    payload = collect_logs(home)

    assert payload is not None
    assert "\x00" not in payload["files"][0]["lines"][0]
    assert "\x1b" not in payload["files"][0]["lines"][0]


# -- schedules -------------------------------------------------------------


def test_schedules_reads_jobs_across_profiles(tmp_path: Path):
    home = make_hermes_home(tmp_path)
    profile = home / "profiles" / "marketing-manager" / "cron"
    profile.mkdir(parents=True)
    (profile / "jobs.json").write_text(
        json.dumps({"jobs": [{"id": "mkt-1", "schedule_display": "0 9 * * *"}]})
    )

    payload = collect_schedules(home)

    assert payload is not None
    by_id = {job["job_id"]: job for job in payload["jobs"]}
    assert by_id["job-1"]["profile_id"] == "default"
    assert by_id["job-1"]["last_status"] == "ok"
    assert by_id["job-2"]["enabled"] is False
    assert by_id["mkt-1"]["profile_id"] == "marketing-manager"


def test_schedules_ignores_unparseable_jobs_file(tmp_path: Path):
    home = tmp_path / "hermes"
    (home / "cron").mkdir(parents=True)
    (home / "cron" / "jobs.json").write_text("{not json")

    payload = collect_schedules(home)

    assert payload == {"jobs": []}


# -- assembly --------------------------------------------------------------


def test_collect_dashboard_state_omits_unreadable_sources(tmp_path: Path):
    home = make_hermes_home(tmp_path)
    state = collect_dashboard_state(home)

    assert set(state) == {
        "tasks",
        "sessions",
        "usage",
        "memory",
        "folders",
        "logs",
        "schedules",
    }

    # With the databases gone, the derived sources must vanish rather than
    # reporting empty boards and zero spend.
    (home / "kanban.db").unlink()
    (home / "state.db").unlink()
    state = collect_dashboard_state(home)

    assert "tasks" not in state
    assert "sessions" not in state
    assert "usage" not in state
    assert "memory" in state


def test_collect_dashboard_state_survives_a_failing_source(tmp_path: Path, monkeypatch):
    home = make_hermes_home(tmp_path)

    def explode(_path: Path):
        raise RuntimeError("boom")

    monkeypatch.setattr(
        "app.collectors.mission_control.collect_tasks", explode
    )

    state = collect_dashboard_state(home)

    # One broken source must not take the whole dashboard down.
    assert "tasks" not in state
    assert "sessions" in state
