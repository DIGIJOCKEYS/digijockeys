"""Regression tests for the audit findings in the mission-control collector.

Each test pins one failure mode that produced a confident-but-wrong number or
leaked something it should not have. They run against synthetic Hermes homes, so
they are deterministic and never touch the real one.

The schema mirrors the real Hermes ``state.db`` columns the collector selects;
a narrower fake would pass while the production query still failed.

Fake secrets are assembled at runtime rather than written as literals: a literal
shaped like a live key gets scrubbed by tooling that scans for them, which would
silently turn these assertions into no-ops.
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

from app.collectors.mission_control import (
    _contained,
    _merge_sessions,
    _merge_usage,
    collect_dashboard_state,
    collect_logs,
    collect_memory,
    collect_usage,
)

# Looks like a live key to the code under test, not to a secret scanner.
FAKE_KEY = "sk" + "-live-" + "abc123def456"
FAKE_KEY_TWO = "sk" + "-live-" + "xyz789uvw012"
FAKE_PASSWORD = "hunter" + "2"

_SCHEMA = """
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


def _make_state_db(
    path: Path, sessions: list[tuple[str, int]], *, with_usage: bool = True
) -> Path:
    """State DB with ``sessions`` rows and matching per-model usage rows."""
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    connection.executescript(_SCHEMA)
    for session_id, input_tokens in sessions:
        connection.execute(
            "INSERT INTO sessions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                session_id,
                "telegram",
                "general-manager",
                "Test session",
                1795700000.0,
                None,
                12,
                5,
                input_tokens,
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
        if with_usage:
            connection.execute(
                "INSERT INTO session_model_usage VALUES "
                "(?,'general-manager','custom','payg','task',7,?,200,50,0,10,0.0,0.0,"
                "'unknown','router',1795700000.0,1795700200.0)",
                (session_id, input_tokens),
            )
    connection.commit()
    connection.close()
    return path


def _make_home(tmp_path: Path) -> Path:
    home = tmp_path / "hermes"
    (home / "logs").mkdir(parents=True)
    (home / "cron").mkdir()
    (home / "memories").mkdir()
    (home / "skills").mkdir()
    (home / "cron" / "jobs.json").write_text(json.dumps({"jobs": []}))
    (home / "memories" / "MEMORY.md").write_text("# notes\n")
    _make_state_db(home / "state.db", [("sess-1", 1000)])
    return home


# -- secrets ---------------------------------------------------------------


def test_logs_are_redacted_before_leaving_the_host(tmp_path: Path):
    home = _make_home(tmp_path)
    (home / "logs" / "agent.log").write_text(
        f"INFO calling llm Authorization: Bearer {FAKE_KEY}\n"
        f"WARN api_key={FAKE_KEY_TWO} leaked\n"
        f"INFO connecting postgres://user:{FAKE_PASSWORD}@db.internal/app\n"
    )

    payload = collect_logs(home)
    assert payload is not None
    blob = "\n".join(line for file in payload["files"] for line in file["lines"])

    assert FAKE_KEY not in blob
    assert FAKE_KEY_TWO not in blob
    assert FAKE_PASSWORD not in blob
    # Redaction must not blank the line: the operator still needs the event.
    assert "calling llm" in blob


def test_log_symlink_outside_the_home_is_not_read(tmp_path: Path):
    home = _make_home(tmp_path)
    outside = tmp_path / "outside.log"
    outside.write_text("SECRET_FROM_OUTSIDE_HOME\n")
    (home / "logs" / "planted.log").symlink_to(outside)

    payload = collect_logs(home)
    assert payload is not None
    names = {file["name"] for file in payload["files"]}
    blob = "\n".join(line for file in payload["files"] for line in file["lines"])

    assert "planted.log" not in names
    assert "SECRET_FROM_OUTSIDE_HOME" not in blob


def test_contained_rejects_dotdot_escape(tmp_path: Path):
    root = tmp_path / "root"
    root.mkdir()
    outside = tmp_path / "outside.txt"
    outside.write_text("x")

    assert _contained(root / ".." / "outside.txt", root) is False
    assert _contained(outside, root) is False
    inside = root / "inside.txt"
    inside.write_text("x")
    assert _contained(inside, root) is True


def test_memory_content_is_redacted(tmp_path: Path):
    home = _make_home(tmp_path)
    (home / "memories" / "NOTES.md").write_text(
        f"OPENAI_API_KEY={FAKE_KEY}\nDB_PASSWORD={FAKE_PASSWORD}\nkeep this line\n"
    )

    payload = collect_memory(home)
    assert payload is not None
    content = next(f["content"] for f in payload["files"] if f["name"] == "NOTES.md")

    assert FAKE_KEY not in content
    assert FAKE_PASSWORD not in content
    assert "keep this line" in content


def test_memory_symlink_outside_the_home_is_not_read(tmp_path: Path):
    home = _make_home(tmp_path)
    outside = tmp_path / "outside.md"
    outside.write_text("SECRET_FROM_OUTSIDE_HOME\n")
    (home / "memories" / "planted.md").symlink_to(outside)

    payload = collect_memory(home)
    assert payload is not None
    names = {f["name"] for f in payload["files"]}
    assert "planted.md" not in names


def test_profile_symlink_outside_the_home_is_not_read(tmp_path: Path):
    home = _make_home(tmp_path)
    outside = tmp_path / "outside-profile"
    outside.mkdir()
    _make_state_db(outside / "state.db", [("sess-outside", 9999)])
    (home / "profiles").mkdir()
    (home / "profiles" / "escape").symlink_to(outside, target_is_directory=True)

    state = collect_dashboard_state(home)
    ids = {row["id"] for row in state["sessions"]["sessions"]}

    assert "sess-outside" not in ids


# -- double counting -------------------------------------------------------


def test_same_session_in_two_profiles_is_counted_once(tmp_path: Path):
    home = _make_home(tmp_path)
    # A profile cloned from the default carries the same session id.
    _make_state_db(home / "profiles" / "clone" / "state.db", [("sess-1", 1000)])

    state = collect_dashboard_state(home)
    sessions = state["sessions"]["sessions"]

    assert [row["id"] for row in sessions].count("sess-1") == 1
    # The tokens belong to one session, so they must be summed once.
    assert state["usage"]["totals"]["input_tokens"] == 1000


def test_merge_sessions_deduplicates_by_id():
    merged = _merge_sessions(
        [
            {"sessions": [{"id": "a", "started_at": "2026-01-01T00:00:00Z"}]},
            {"sessions": [{"id": "a", "started_at": "2026-01-01T00:00:00Z"}]},
        ]
    )
    assert merged is not None
    assert len(merged["sessions"]) == 1


# -- unknown must stay unknown ---------------------------------------------


def test_merge_usage_keeps_null_when_a_profile_did_not_report():
    merged = _merge_usage(
        [
            {
                "models": [
                    {
                        "model": "m",
                        "provider": "p",
                        "billing_mode": "payg",
                        "input_tokens": 500,
                        "calls": 1,
                    }
                ],
                "totals": {"input_tokens": 500},
                "cost_priced": False,
            },
            {
                "models": [
                    {
                        "model": "m",
                        "provider": "p",
                        "billing_mode": "payg",
                        "input_tokens": None,
                        "calls": None,
                    }
                ],
                "totals": {"input_tokens": None},
                "cost_priced": False,
            },
        ]
    )
    assert merged is not None
    model = merged["models"][0]
    # 500 was reported once; the second profile simply had nothing to say.
    assert model["input_tokens"] == 500
    assert merged["totals"]["input_tokens"] == 500


def test_usage_totals_are_null_when_the_rows_carry_no_tokens(tmp_path: Path):
    """A session with NULL token columns must not total to 0.

    ``COALESCE(SUM(...), 0)`` used to make an all-NULL column read as "spent
    nothing". A row that exists but never reported its tokens is unknown, and
    the total has to say so.
    """
    home = _make_home(tmp_path)
    (home / "state.db").unlink()
    path = _make_state_db(home / "state.db", [("sess-1", 1000)], with_usage=False)
    connection = sqlite3.connect(path)
    connection.execute("UPDATE sessions SET input_tokens = NULL, output_tokens = NULL")
    connection.commit()
    connection.close()

    payload = collect_usage(path)
    assert payload is not None
    assert payload["totals"]["sessions"] == 1
    assert payload["totals"]["input_tokens"] is None
