"""Cross-profile attribution for sessions and usage.

The default profile records ``profile_name`` as NULL in its own database while
sibling profiles fill it in. These tests pin the behaviour that makes the Agents
page correct: a session is attributed to the profile whose database it came from,
and usage totals are summed across profiles instead of describing only the
default one.
"""

from __future__ import annotations

import sqlite3
from pathlib import Path

from app.collectors.mission_control import (
    _merge_sessions,
    _merge_usage,
    _profile_state_dbs,
    collect_dashboard_state,
    collect_sessions,
    collect_usage,
)


def _write_state(path: Path, *, profile_name: str | None, session_id: str, tokens: int) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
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
            content TEXT, timestamp REAL
        );
        CREATE TABLE session_model_usage (
            id INTEGER PRIMARY KEY, session_id TEXT, model TEXT,
            billing_provider TEXT, billing_mode TEXT, api_call_count INTEGER,
            input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER,
            cache_write_tokens INTEGER, reasoning_tokens INTEGER,
            estimated_cost_usd REAL, actual_cost_usd REAL, last_seen REAL
        );
        """
    )
    connection.execute(
        "INSERT INTO sessions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            session_id,
            "telegram",
            "general-manager",
            "Title",
            1795700000.0,
            None,
            2,
            1,
            tokens,
            100,
            0,
            0,
            0,
            0.0,
            0.0,
            "estimated",
            3,
            profile_name,
            "dm",
            "/home/ubuntu",
        ),
    )
    connection.execute(
        "INSERT INTO session_model_usage VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            1,
            session_id,
            "general-manager",
            "custom",
            "subscription",
            3,
            tokens,
            100,
            0,
            0,
            0,
            0.0,
            0.0,
            1795700000.0,
        ),
    )
    connection.commit()
    connection.close()
    return path


def test_profile_state_dbs_pairs_each_database_with_its_profile(tmp_path: Path):
    home = tmp_path / "hermes"
    _write_state(home / "state.db", profile_name=None, session_id="s-default", tokens=10)
    _write_state(
        home / "profiles" / "marketing-manager" / "state.db",
        profile_name="marketing-manager",
        session_id="s-mkt",
        tokens=20,
    )

    pairs = {name: path for name, path in _profile_state_dbs(home)}

    assert set(pairs) == {"default", "marketing-manager"}
    assert pairs["default"].name == "state.db"


def test_default_profile_sessions_are_attributed_by_their_database(tmp_path: Path):
    """A NULL profile_name in the default DB must still resolve to 'default'."""
    database = _write_state(tmp_path / "state.db", profile_name=None, session_id="s1", tokens=10)

    payload = collect_sessions(database, "default")

    assert payload is not None
    assert payload["sessions"][0]["profile_name"] == "default"


def test_explicit_profile_name_in_the_row_wins_over_the_database_default(tmp_path: Path):
    database = _write_state(
        tmp_path / "state.db", profile_name="explicit-profile", session_id="s1", tokens=10
    )

    payload = collect_sessions(database, "default")

    assert payload is not None
    assert payload["sessions"][0]["profile_name"] == "explicit-profile"


def test_merge_sessions_combines_profiles_newest_first(tmp_path: Path):
    first = collect_sessions(
        _write_state(tmp_path / "a.db", profile_name=None, session_id="old", tokens=10), "default"
    )
    second = collect_sessions(
        _write_state(tmp_path / "b.db", profile_name=None, session_id="new", tokens=20),
        "marketing-manager",
    )
    # Push the second profile's session ahead of the first in time.
    second["sessions"][0]["started_at"] = "2026-11-28T00:00:00+00:00"
    first["sessions"][0]["started_at"] = "2026-11-27T00:00:00+00:00"

    merged = _merge_sessions([first, second])

    assert merged is not None
    assert [row["id"] for row in merged["sessions"]] == ["new", "old"]
    assert {row["profile_name"] for row in merged["sessions"]} == {
        "default",
        "marketing-manager",
    }


def test_merge_sessions_reports_none_when_nothing_was_readable():
    assert _merge_sessions([]) is None


def test_merge_usage_sums_across_profiles(tmp_path: Path):
    first = collect_usage(
        _write_state(tmp_path / "a.db", profile_name=None, session_id="s1", tokens=1000), "default"
    )
    second = collect_usage(
        _write_state(tmp_path / "b.db", profile_name=None, session_id="s2", tokens=500),
        "marketing-manager",
    )

    merged = _merge_usage([first, second])

    assert merged is not None
    assert merged["totals"]["input_tokens"] == 1500
    assert merged["totals"]["sessions"] == 2
    # Both profiles ran the same model, so it must collapse into one row.
    assert len(merged["models"]) == 1
    assert merged["models"][0]["input_tokens"] == 1500


def test_dashboard_state_attributes_default_profile_sessions(tmp_path: Path):
    home = tmp_path / "hermes"
    home.mkdir()
    _write_state(home / "state.db", profile_name=None, session_id="s-default", tokens=10)
    _write_state(
        home / "profiles" / "marketing-manager" / "state.db",
        profile_name="marketing-manager",
        session_id="s-mkt",
        tokens=20,
    )

    state = collect_dashboard_state(home)

    names = {row["profile_name"] for row in state["sessions"]["sessions"]}
    assert names == {"default", "marketing-manager"}
    assert state["usage"]["totals"]["input_tokens"] == 30
