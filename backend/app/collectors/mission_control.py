"""Bounded, read-only collection for the mission-control dashboard pages.

The monitoring collectors answer "is the infrastructure healthy right now" and
persist append-only history into ``monitoring_snapshots``. The pages this module
feeds answer a different question — "what are my agents doing, what have they
cost, what do they remember, where are their files" — and only the newest
reading is ever useful. Those payloads go to ``dashboard_state`` instead, one row
per source, replaced on each run.

Everything here is a read: SQLite connections are opened ``mode=ro`` with
``query_only``, files are read with a hard byte cap, and no shell is involved.
A source that cannot be read is reported as absent rather than as zero, so the
UI can say "unavailable" instead of inventing a reassuring number.
"""

from __future__ import annotations

import json
import logging
import math
import os
import re
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import quote

from app.core.logging import redact_sensitive_text

logger = logging.getLogger("digijockyes.backend.mission_control")

_QUERY_TIMEOUT_SECONDS = 5.0
_MAX_TEXT = 4000
_MAX_TASKS = 200
_MAX_SESSIONS = 40
_MAX_MESSAGES_PER_SESSION = 0
_MAX_LOG_FILES = 6
_MAX_LOG_LINES = 200
_MAX_LOG_BYTES = 512 * 1024
_MAX_MEMORY_FILE_BYTES = 256 * 1024
_MAX_MEMORY_FILES = 40
_MAX_MEMORY_TOTAL_BYTES = 2 * 1024 * 1024
_MAX_FOLDER_ENTRIES = 300
_MAX_USAGE_ROWS = 60

# Anything the dashboard echoes back into HTML must not be able to smuggle
# control characters or enormous strings through a JSON payload.
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _safe_stat(path: Path) -> os.stat_result | None:
    """stat() that tolerates a dangling symlink or a file rotating under us."""
    try:
        return path.stat()
    except OSError:
        return None


def _contained(path: Path, root: Path) -> bool:
    """True when ``path`` really lives under ``root`` after resolving symlinks.

    ``Path.is_file`` follows symlinks, so a symlink planted inside the Hermes
    home (``logs/agent.log -> /etc/passwd``) would otherwise be read and shipped
    to the dashboard. Resolve both sides and compare, which also covers ``..``.
    """
    try:
        resolved = path.resolve(strict=True)
        base = root.resolve(strict=True)
    except OSError:
        return False
    return resolved == base or base in resolved.parents


def _text(value: object, *, limit: int = _MAX_TEXT) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = _CONTROL.sub("", value).strip()
    if not cleaned:
        return None
    return cleaned[:limit]


def _number(value: object) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    number = float(value)
    if not math.isfinite(number):
        return None
    return number


def _int(value: object) -> int | None:
    number = _number(value)
    return int(number) if number is not None else None


def _epoch(value: object) -> str | None:
    """Render a SQLite epoch timestamp as ISO-8601 UTC, or nothing."""
    number = _number(value)
    if number is None or number <= 0:
        return None
    try:
        return datetime.fromtimestamp(number, tz=UTC).isoformat()
    except (OverflowError, OSError, ValueError):
        return None


def _iso(value: object) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = datetime.fromisoformat(value.strip())
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    return parsed.isoformat()


@contextmanager
def _connect(database: Path) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(
        # A path containing `?` or `#` would otherwise inject URI parameters
        # (`mode=rw`, `immutable=1`). Quote it so it stays a path.
        f"file:{quote(str(database))}?mode=ro",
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


def _read_json(path: Path, *, max_bytes: int = _MAX_LOG_BYTES) -> Any | None:
    try:
        if not path.is_file() or path.stat().st_size > max_bytes:
            return None
        with path.open("r", encoding="utf-8-sig") as handle:
            return json.load(handle)
    except (OSError, ValueError):
        return None


# -- tasks -----------------------------------------------------------------


def collect_tasks(kanban_db: Path) -> dict[str, Any] | None:
    """Read the kanban board: tasks, their runs, and recent events."""
    if not kanban_db.is_file():
        return None
    try:
        with _connect(kanban_db) as connection:
            rows = connection.execute(
                "SELECT id, title, body, assignee, status, priority, created_by, "
                "created_at, started_at, completed_at, workspace_kind, project_id, "
                "consecutive_failures, last_failure_error, skills, model_override, "
                "session_id, block_kind "
                "FROM tasks ORDER BY COALESCE(completed_at, started_at, created_at) DESC "
                "LIMIT ?",
                (_MAX_TASKS,),
            ).fetchall()

            task_ids = [row["id"] for row in rows if isinstance(row["id"], str)]
            run_counts: dict[str, dict[str, int]] = {}
            if task_ids:
                placeholders = ",".join("?" for _ in task_ids)
                for run in connection.execute(
                    "SELECT task_id, status, COUNT(*) AS n FROM task_runs "
                    f"WHERE task_id IN ({placeholders}) GROUP BY task_id, status",
                    task_ids,
                ):
                    bucket = run_counts.setdefault(str(run["task_id"]), {})
                    bucket[str(run["status"])] = _int(run["n"]) or 0

            events: list[dict[str, Any]] = []
            for event in connection.execute(
                "SELECT task_id, kind, created_at FROM task_events "
                "ORDER BY created_at DESC LIMIT 40"
            ):
                events.append(
                    {
                        "task_id": _text(event["task_id"], limit=160),
                        "kind": _text(event["kind"], limit=80),
                        "at": _epoch(event["created_at"]),
                    }
                )
    except sqlite3.Error:
        return None

    tasks: list[dict[str, Any]] = []
    counts: dict[str, int] = {}
    for row in rows:
        status = _text(row["status"], limit=40) or "unknown"
        counts[status] = counts.get(status, 0) + 1
        skills = row["skills"]
        if isinstance(skills, str):
            try:
                parsed_skills = json.loads(skills)
            except ValueError:
                parsed_skills = [skills]
        else:
            parsed_skills = skills
        tasks.append(
            {
                "id": _text(row["id"], limit=160),
                "title": _text(row["title"], limit=200) or "(untitled)",
                "body": _text(row["body"], limit=800),
                "assignee": _text(row["assignee"], limit=120),
                "status": status,
                "priority": _text(row["priority"], limit=40),
                "created_by": _text(row["created_by"], limit=120),
                "created_at": _epoch(row["created_at"]),
                "started_at": _epoch(row["started_at"]),
                "completed_at": _epoch(row["completed_at"]),
                "workspace_kind": _text(row["workspace_kind"], limit=40),
                "project_id": _text(row["project_id"], limit=120),
                "consecutive_failures": _int(row["consecutive_failures"]),
                "last_failure_error": _text(row["last_failure_error"], limit=400),
                "skills": [
                    s for s in (parsed_skills or []) if isinstance(s, str)
                ][:12]
                if isinstance(parsed_skills, list)
                else [],
                "model_override": _text(row["model_override"], limit=120),
                "session_id": _text(row["session_id"], limit=160),
                "block_kind": _text(row["block_kind"], limit=40),
                "runs": run_counts.get(str(row["id"]), {}),
            }
        )

    return {
        "tasks": tasks,
        "counts": counts,
        "events": events,
        "total": len(tasks),
        "truncated": len(rows) >= _MAX_TASKS,
    }


# -- profile discovery -----------------------------------------------------


def _profile_state_dbs(hermes_home: Path) -> list[tuple[str, Path]]:
    """Every profile's state database, paired with the profile name.

    The default profile stores ``profile_name`` as NULL in its own database while
    sibling profiles fill it in, so the profile identity has to come from *which*
    database a row was read from. Without this every session from the default
    profile would be unattributable and the Agents page would show each agent as
    having no activity.
    """
    pairs: list[tuple[str, Path]] = []
    default_db = hermes_home / "state.db"
    if default_db.is_file():
        pairs.append(("default", default_db))

    profiles_root = hermes_home / "profiles"
    if profiles_root.is_dir():
        try:
            entries = sorted(profiles_root.iterdir(), key=lambda p: p.name)
        except OSError:
            entries = []
        for entry in entries:
            if not entry.is_dir():
                continue
            if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}", entry.name):
                continue
            # The name is validated but the target was not: `profiles/x -> /tmp`
            # would publish any SQLite file on the box. Resolve and confine.
            if not _contained(entry, profiles_root):
                continue
            candidate = entry / "state.db"
            if candidate.is_file() and _contained(candidate, profiles_root):
                pairs.append((entry.name, candidate))
    return pairs


# -- sessions / activity ---------------------------------------------------


def collect_sessions(state_db: Path, profile_name: str | None = None) -> dict[str, Any] | None:
    """Read recent sessions and the message feed that makes up 'activity'.

    ``profile_name`` is the fallback attribution for rows whose own
    ``profile_name`` column is NULL, which is how the default profile records
    itself.
    """
    if not state_db.is_file():
        return None
    try:
        with _connect(state_db) as connection:
            rows = connection.execute(
                "SELECT id, source, model, title, started_at, ended_at, message_count, "
                "tool_call_count, input_tokens, output_tokens, cache_read_tokens, "
                "cache_write_tokens, reasoning_tokens, estimated_cost_usd, actual_cost_usd, "
                "cost_status, api_call_count, profile_name, chat_type, cwd "
                "FROM sessions ORDER BY started_at DESC LIMIT ?",
                (_MAX_SESSIONS,),
            ).fetchall()

            recent_messages: list[dict[str, Any]] = []
            for message in connection.execute(
                "SELECT session_id, role, tool_name, timestamp, "
                "length(content) AS size FROM messages "
                "WHERE role IN ('user','assistant') ORDER BY timestamp DESC LIMIT 60"
            ):
                recent_messages.append(
                    {
                        "session_id": _text(message["session_id"], limit=160),
                        "role": _text(message["role"], limit=20),
                        "tool_name": _text(message["tool_name"], limit=80),
                        "at": _epoch(message["timestamp"]),
                        "size": _int(message["size"]),
                    }
                )
    except sqlite3.Error:
        return None

    sessions: list[dict[str, Any]] = []
    for row in rows:
        sessions.append(
            {
                "id": _text(row["id"], limit=160),
                "source": _text(row["source"], limit=40),
                "model": _text(row["model"], limit=160),
                "title": _text(row["title"], limit=200),
                "started_at": _epoch(row["started_at"]),
                "ended_at": _epoch(row["ended_at"]),
                "open": row["ended_at"] is None,
                "message_count": _int(row["message_count"]),
                "tool_call_count": _int(row["tool_call_count"]),
                "input_tokens": _int(row["input_tokens"]),
                "output_tokens": _int(row["output_tokens"]),
                "cache_read_tokens": _int(row["cache_read_tokens"]),
                "cache_write_tokens": _int(row["cache_write_tokens"]),
                "reasoning_tokens": _int(row["reasoning_tokens"]),
                "estimated_cost_usd": _number(row["estimated_cost_usd"]),
                "actual_cost_usd": _number(row["actual_cost_usd"]),
                "cost_status": _text(row["cost_status"], limit=40),
                "api_call_count": _int(row["api_call_count"]),
                "profile_name": _text(row["profile_name"], limit=120) or profile_name,
                "chat_type": _text(row["chat_type"], limit=40),
                "cwd": _text(row["cwd"], limit=240),
            }
        )

    return {
        "sessions": sessions,
        "recent_messages": recent_messages,
        "open_sessions": sum(1 for s in sessions if s["open"]),
        "truncated": len(rows) >= _MAX_SESSIONS,
    }


# -- usage -----------------------------------------------------------------


def collect_usage(
    state_db: Path,
    profile_name: str | None = None,
    *,
    exclude_session_ids: frozenset[str] | set[str] | None = None,
) -> dict[str, Any] | None:
    """Aggregate token and cost accounting per model and per session.

    ``profile_name`` tags the aggregate so per-agent totals can be summed across
    profiles instead of only ever describing the default one.

    ``exclude_session_ids`` drops sessions already counted from another profile.
    A profile copied or migrated from a sibling keeps the original session ids;
    summing both databases would report the same tokens twice. Filtering here is
    exact, whereas filtering after the pre-aggregated totals are added is not.
    """
    if not state_db.is_file():
        return None
    excluded = tuple(sorted(exclude_session_ids or ()))
    placeholders = ",".join("?" * len(excluded))
    where = f" WHERE id NOT IN ({placeholders})" if excluded else ""
    usage_where = f" WHERE session_id NOT IN ({placeholders})" if excluded else ""
    try:
        with _connect(state_db) as connection:
            by_model = connection.execute(
                "SELECT model, billing_provider, billing_mode, "
                "SUM(api_call_count) AS calls, SUM(input_tokens) AS input_tokens, "
                "SUM(output_tokens) AS output_tokens, "
                "SUM(cache_read_tokens) AS cache_read_tokens, "
                "SUM(cache_write_tokens) AS cache_write_tokens, "
                "SUM(reasoning_tokens) AS reasoning_tokens, "
                "SUM(estimated_cost_usd) AS estimated_cost_usd, "
                "SUM(actual_cost_usd) AS actual_cost_usd, "
                "MAX(last_seen) AS last_seen "
                "FROM session_model_usage"
                + usage_where
                + " GROUP BY model, billing_provider, billing_mode "
                "ORDER BY input_tokens DESC LIMIT ?",
                (*excluded, _MAX_USAGE_ROWS),
            ).fetchall()

            totals = connection.execute(
                "SELECT COUNT(*) AS sessions, "
                # No COALESCE: an all-NULL column means the router never
                # reported it, and 0 would read as "spent nothing".
                "SUM(input_tokens) AS input_tokens, "
                "SUM(output_tokens) AS output_tokens, "
                "SUM(cache_read_tokens) AS cache_read_tokens, "
                "SUM(cache_write_tokens) AS cache_write_tokens, "
                "SUM(reasoning_tokens) AS reasoning_tokens, "
                "SUM(estimated_cost_usd) AS estimated_cost_usd, "
                "SUM(actual_cost_usd) AS actual_cost_usd, "
                "SUM(api_call_count) AS api_calls "
                f"FROM sessions{where}",
                excluded,
            ).fetchone()

            by_source = connection.execute(
                "SELECT source, COUNT(*) AS sessions, "
                "SUM(input_tokens) AS input_tokens, "
                "SUM(output_tokens) AS output_tokens "
                f"FROM sessions{where} GROUP BY source ORDER BY sessions DESC",
                excluded,
            ).fetchall()

            # Which sessions these totals describe. A profile cloned from
            # another holds the same ids; without this the merge adds its
            # tokens a second time and reports double the spend.
            session_ids = [
                row["id"]
                for row in connection.execute(
                    f"SELECT id FROM sessions{where}", excluded
                ).fetchall()
                if isinstance(row["id"], str) and row["id"]
            ]
    except sqlite3.Error:
        return None

    models = [
        {
            "model": _text(row["model"], limit=160) or "(unknown)",
            "provider": _text(row["billing_provider"], limit=80) or "",
            "billing_mode": _text(row["billing_mode"], limit=40),
            "calls": _int(row["calls"]),
            "input_tokens": _int(row["input_tokens"]),
            "output_tokens": _int(row["output_tokens"]),
            "cache_read_tokens": _int(row["cache_read_tokens"]),
            "cache_write_tokens": _int(row["cache_write_tokens"]),
            "reasoning_tokens": _int(row["reasoning_tokens"]),
            "estimated_cost_usd": _number(row["estimated_cost_usd"]),
            "actual_cost_usd": _number(row["actual_cost_usd"]),
            "last_seen": _epoch(row["last_seen"]),
        }
        for row in by_model
    ]

    # A cost of 0.00 across the board almost always means the router did not
    # report pricing, not that inference was free. Say which it is.
    priced = any((m["actual_cost_usd"] or m["estimated_cost_usd"] or 0) > 0 for m in models)

    return {
        "models": models,
        "by_source": [
            {
                "source": _text(row["source"], limit=40) or "(unknown)",
                "sessions": _int(row["sessions"]),
                "input_tokens": _int(row["input_tokens"]),
                "output_tokens": _int(row["output_tokens"]),
            }
            for row in by_source
        ],
        "session_ids": session_ids,
        "totals": {
            "sessions": _int(totals["sessions"]) if totals else None,
            "api_calls": _int(totals["api_calls"]) if totals else None,
            "input_tokens": _int(totals["input_tokens"]) if totals else None,
            "output_tokens": _int(totals["output_tokens"]) if totals else None,
            "cache_read_tokens": _int(totals["cache_read_tokens"]) if totals else None,
            "cache_write_tokens": _int(totals["cache_write_tokens"]) if totals else None,
            "reasoning_tokens": _int(totals["reasoning_tokens"]) if totals else None,
            "estimated_cost_usd": _number(totals["estimated_cost_usd"]) if totals else None,
            "actual_cost_usd": _number(totals["actual_cost_usd"]) if totals else None,
        },
        "cost_priced": priced,
    }


def _merge_sessions(payloads: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Merge per-profile session reads into one activity feed."""
    if not payloads:
        return None
    sessions: list[dict[str, Any]] = []
    messages: list[dict[str, Any]] = []
    truncated = False
    # A profile copied or migrated from another carries the same session ids.
    # Concatenating would list the session twice and, in the usage totals, bill
    # its tokens twice. First occurrence wins — the default profile is read
    # first, and it is the one the id actually belongs to.
    seen: set[str] = set()
    for payload in payloads:
        for row in payload.get("sessions") or []:
            key = row.get("id")
            if isinstance(key, str) and key:
                if key in seen:
                    continue
                seen.add(key)
            sessions.append(row)
        messages.extend(payload.get("recent_messages") or [])
        truncated = truncated or bool(payload.get("truncated"))

    # Newest first across every profile, then capped — a single profile's feed
    # must not push another profile's recent work out of the window.
    sessions.sort(key=lambda row: row.get("started_at") or "", reverse=True)
    messages.sort(key=lambda row: row.get("at") or "", reverse=True)
    sessions = sessions[:_MAX_SESSIONS]
    return {
        "sessions": sessions,
        "recent_messages": messages[:60],
        "open_sessions": sum(1 for row in sessions if row.get("open")),
        "truncated": truncated,
    }


def _merge_usage(payloads: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Sum per-profile usage reads into one accounting view."""
    if not payloads:
        return None

    models: dict[tuple[str, str, str], dict[str, Any]] = {}
    sources: dict[str, dict[str, Any]] = {}
    totals = {
        "sessions": 0,
        "api_calls": 0,
        "input_tokens": 0,
        "output_tokens": 0,
        "cache_read_tokens": 0,
        "cache_write_tokens": 0,
        "reasoning_tokens": 0,
        "estimated_cost_usd": 0.0,
        "actual_cost_usd": 0.0,
    }
    priced = False

    for payload in payloads:
        priced = priced or bool(payload.get("cost_priced"))
        for model in payload.get("models") or []:
            key = (
                model.get("model") or "(unknown)",
                model.get("provider") or "",
                model.get("billing_mode") or "",
            )
            entry = models.get(key)
            if entry is None:
                models[key] = dict(model)
                continue
            for field in (
                "calls",
                "input_tokens",
                "output_tokens",
                "cache_read_tokens",
                "cache_write_tokens",
                "reasoning_tokens",
            ):
                reported = model.get(field)
                if reported is None and entry.get(field) is None:
                    continue
                entry[field] = (entry.get(field) or 0) + (reported or 0)
            for field in ("estimated_cost_usd", "actual_cost_usd"):
                if model.get(field) is not None:
                    entry[field] = (entry.get(field) or 0.0) + model[field]
            if (model.get("last_seen") or "") > (entry.get("last_seen") or ""):
                entry["last_seen"] = model["last_seen"]

        for source in payload.get("by_source") or []:
            key = source.get("source") or "(unknown)"
            entry = sources.setdefault(
                key, {"source": key, "sessions": 0, "input_tokens": 0, "output_tokens": 0}
            )
            for field in ("sessions", "input_tokens", "output_tokens"):
                value = source.get(field)
                if value is None:
                    # Unknown must stay unknown; 0 would read as "no spend".
                    entry[field] = None
                elif entry[field] is not None:
                    entry[field] += value

        for field, value in (payload.get("totals") or {}).items():
            if field in totals and value is not None:
                totals[field] += value

    return {
        "models": sorted(
            models.values(), key=lambda row: row.get("input_tokens") or 0, reverse=True
        )[:_MAX_USAGE_ROWS],
        "by_source": sorted(
            sources.values(), key=lambda row: row.get("sessions") or 0, reverse=True
        ),
        "totals": totals,
        "cost_priced": priced,
    }


# -- memory ----------------------------------------------------------------


def collect_memory(hermes_home: Path) -> dict[str, Any] | None:
    """Read the agent's durable memory files, verbatim but size-capped."""
    memories_dir = hermes_home / "memories"
    if not memories_dir.is_dir():
        return None
    files: list[dict[str, Any]] = []
    truncated = False
    try:
        entries = sorted(
            (p for p in memories_dir.glob("*.md") if _contained(p, memories_dir)),
            key=lambda p: p.name,
        )
    except OSError:
        return None
    # Per-file caps alone leave the payload unbounded: 60 files of 200 KB is a
    # 12 MB row posted to Supabase every five minutes. Cap the set too.
    if len(entries) > _MAX_MEMORY_FILES:
        truncated = True
        entries = entries[:_MAX_MEMORY_FILES]
    total_bytes = 0
    for path in entries:
        if total_bytes >= _MAX_MEMORY_TOTAL_BYTES:
            truncated = True
            break
        try:
            size = path.stat().st_size
            if size > _MAX_MEMORY_FILE_BYTES:
                files.append(
                    {
                        "name": path.name,
                        "size_bytes": size,
                        "content": None,
                        "truncated": True,
                    }
                )
                continue
            content = path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            # Unreadable is not absent: record the file so the page can say so
            # instead of quietly showing a shorter, complete-looking list.
            files.append(
                {"name": path.name, "size_bytes": None, "content": None, "truncated": True}
            )
            continue
        total_bytes += size
        files.append(
            {
                "name": path.name,
                "size_bytes": size,
                # Memory files routinely hold API keys. This content is published
                # to Supabase and rendered in a browser, so it is redacted first.
                "content": redact_sensitive_text(content),
                "truncated": False,
            }
        )
    return {
        "files": files,
        # None when any member's size is unknown — a partial sum would read as
        # a complete total.
        "total_bytes": (
            None
            if any(f["size_bytes"] is None for f in files)
            else sum(f["size_bytes"] for f in files)
        ),
        "truncated": truncated,
    }


# -- folders ---------------------------------------------------------------


def collect_folders(hermes_home: Path) -> dict[str, Any] | None:
    """Inventory the on-disk layout an operator would otherwise have to SSH for."""
    if not hermes_home.is_dir():
        return None
    roots = ("skills", "plugins", "cron", "logs", "memories")
    groups: list[dict[str, Any]] = []
    for name in roots:
        root = hermes_home / name
        if not root.is_dir():
            continue
        entries: list[dict[str, Any]] = []
        try:
            children = sorted(root.iterdir(), key=lambda p: p.name)
        except OSError:
            continue
        for child in children[:_MAX_FOLDER_ENTRIES]:
            try:
                stat = child.stat()
            except OSError:
                continue
            entries.append(
                {
                    "name": child.name,
                    "kind": "dir" if child.is_dir() else "file",
                    "size_bytes": None if child.is_dir() else stat.st_size,
                    "modified_at": datetime.fromtimestamp(stat.st_mtime, tz=UTC).isoformat(),
                }
            )
        groups.append({"name": name, "path": str(root), "entries": entries})
    return {"groups": groups}


# -- logs ------------------------------------------------------------------


def collect_logs(hermes_home: Path) -> dict[str, Any] | None:
    """Tail the newest log files; newest lines first, bounded in size."""
    logs_dir = hermes_home / "logs"
    if not logs_dir.is_dir():
        return None
    try:
        candidates = sorted(
            (p for p in logs_dir.glob("*.log") if p.is_file() and _contained(p, logs_dir)),
            # stat() can still fail here for a dangling symlink or a file being
            # rotated; fall back to 0 so one broken file cannot blank the source.
            key=lambda p: p.stat().st_mtime if _safe_stat(p) else 0,
            reverse=True,
        )[:_MAX_LOG_FILES]
    except OSError:
        return None

    files: list[dict[str, Any]] = []
    for path in candidates:
        try:
            stat = path.stat()
            with path.open("rb") as handle:
                handle.seek(max(0, stat.st_size - _MAX_LOG_BYTES))
                chunk = handle.read()
        except OSError:
            continue
        lines = chunk.decode("utf-8", "replace").splitlines()
        if len(lines) > _MAX_LOG_LINES:
            lines = lines[-_MAX_LOG_LINES:]
        files.append(
            {
                "name": path.name,
                "size_bytes": stat.st_size,
                "modified_at": datetime.fromtimestamp(stat.st_mtime, tz=UTC).isoformat(),
                # Every line leaves this host: to Supabase and then to a
                # browser. A token pasted into a log must not travel with it.
                "lines": [redact_sensitive_text(_CONTROL.sub("", line))[:600] for line in lines],
            }
        )
    return {"files": files}


# -- schedules -------------------------------------------------------------


def collect_schedules(hermes_home: Path) -> dict[str, Any] | None:
    """Read declared cron jobs across the default profile and its siblings."""
    profiles: list[tuple[str, Path]] = []
    if hermes_home.is_dir():
        profiles.append(("default", hermes_home))
    profiles_root = hermes_home / "profiles"
    if profiles_root.is_dir():
        try:
            for entry in sorted(profiles_root.iterdir(), key=lambda p: p.name):
                if entry.is_dir() and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}", entry.name):
                    profiles.append((entry.name, entry))
        except OSError:
            pass

    jobs: list[dict[str, Any]] = []
    for profile_name, directory in profiles:
        payload = _read_json(directory / "cron" / "jobs.json", max_bytes=1_000_000)
        if not isinstance(payload, dict):
            continue
        raw_jobs = payload.get("jobs")
        if not isinstance(raw_jobs, list):
            continue
        for entry in raw_jobs[:100]:
            if not isinstance(entry, dict):
                continue
            job_id = _text(entry.get("id"), limit=160)
            if not job_id:
                continue
            schedule = entry.get("schedule_display")
            if not isinstance(schedule, str):
                raw_schedule = entry.get("schedule")
                schedule = raw_schedule.get("display") if isinstance(raw_schedule, dict) else None
            jobs.append(
                {
                    "job_id": job_id,
                    "name": _text(entry.get("name"), limit=200),
                    "schedule": _text(schedule, limit=120),
                    "enabled": entry.get("enabled") is not False,
                    "state": _text(entry.get("state"), limit=40),
                    "next_run_at": _iso(entry.get("next_run_at")),
                    "last_run_at": _iso(entry.get("last_run_at")),
                    "last_status": _text(entry.get("last_status"), limit=40),
                    "profile_id": profile_name,
                    "deliver": _text(entry.get("deliver"), limit=120),
                    "no_agent": entry.get("no_agent") is True,
                }
            )
    return {"jobs": jobs}


# -- assembly --------------------------------------------------------------


def collect_dashboard_state(hermes_home: Path | None = None) -> dict[str, dict[str, Any]]:
    """Collect every mission-control source that is readable.

    Sources that cannot be read are omitted entirely — the publisher keeps the
    previous row rather than overwriting good data with an empty object.
    """
    home = hermes_home or Path(os.environ.get("DJ_HERMES_HOME", Path.home() / ".hermes"))
    state: dict[str, dict[str, Any]] = {}

    # Sessions and usage span every profile, so they read each profile's own
    # database and merge. Everything else is host-level and reads once.
    profile_dbs = _profile_state_dbs(home)

    def _read_profiles(reader, *, dedupe_sessions: bool = False) -> list[dict[str, Any]]:
        payloads = []
        # Usage totals arrive pre-aggregated per database, so a session shared by
        # two profiles can only be excluded while reading the second one.
        counted: set[str] = set()
        for profile_name, database in profile_dbs:
            try:
                if dedupe_sessions:
                    payload = reader(
                        database, profile_name, exclude_session_ids=frozenset(counted)
                    )
                else:
                    payload = reader(database, profile_name)
            except Exception:  # noqa: BLE001 - one bad profile must not sink the rest
                logger.warning(
                    "mission_control_profile_failed",
                    extra={"event": "mission_control_profile_failed", "profile": profile_name},
                )
                continue
            if payload is not None:
                payloads.append(payload)
                if dedupe_sessions:
                    counted.update(payload.get("session_ids") or ())
        return payloads

    collectors = {
        "tasks": lambda: collect_tasks(home / "kanban.db"),
        "sessions": lambda: _merge_sessions(_read_profiles(collect_sessions)),
        "usage": lambda: _merge_usage(_read_profiles(collect_usage, dedupe_sessions=True)),
        "memory": lambda: collect_memory(home),
        "folders": lambda: collect_folders(home),
        "logs": lambda: collect_logs(home),
        "schedules": lambda: collect_schedules(home),
    }

    for source_id, collect in collectors.items():
        try:
            payload = collect()
        except Exception:  # noqa: BLE001 - one bad source must not sink the rest
            logger.warning(
                "mission_control_source_failed",
                extra={"event": "mission_control_source_failed", "source_id": source_id},
            )
            continue
        if payload is not None:
            state[source_id] = payload
    return state
