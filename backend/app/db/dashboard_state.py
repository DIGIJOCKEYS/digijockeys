"""Publish mission-control state into Supabase ``dashboard_state``.

Kept separate from the collectors so collection stays a pure read that is easy to
test, and so a Supabase outage cannot make collection look broken.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Any

import httpx

logger = logging.getLogger("digijockyes.backend.dashboard_state")

_TABLE = "dashboard_state"
_REQUEST_TIMEOUT_SECONDS = 20.0


class DashboardStatePublisher:
    """Upsert one row per source; a failed source keeps its previous row."""

    def __init__(self, supabase_url: str, service_role_key: str) -> None:
        self._endpoint = f"{supabase_url.rstrip('/')}/rest/v1/{_TABLE}"
        self._key = service_role_key

    async def publish(self, state: dict[str, dict[str, Any]]) -> dict[str, Any]:
        if not state:
            return {"published": [], "failed": []}

        collected_at = _now_iso()
        rows = [
            {
                "source_id": source_id,
                "collected_at": collected_at,
                "payload": payload,
            }
            for source_id, payload in state.items()
        ]
        headers = {
            "apikey": self._key,
            "Authorization": f"Bearer {self._key}",
            "Content-Type": "application/json",
            # merge-duplicates turns the insert into an upsert on the primary key,
            # which is what keeps exactly one row per source.
            "Prefer": "resolution=merge-duplicates,return=minimal",
        }
        try:
            async with httpx.AsyncClient(timeout=_REQUEST_TIMEOUT_SECONDS) as client:
                response = await client.post(
                    self._endpoint, json=rows, headers=headers
                )
            response.raise_for_status()
        except httpx.HTTPError as error:
            logger.warning(
                "dashboard_state_publish_failed",
                extra={
                    "event": "dashboard_state_publish_failed",
                    "source_count": len(rows),
                    "error_type": type(error).__name__,
                },
            )
            return {
                "published": [],
                "failed": sorted(state),
                "error": "Supabase rejected the dashboard state upsert.",
            }

        return {"published": sorted(state), "failed": []}


def _now_iso() -> str:
    return datetime.now(UTC).isoformat()
