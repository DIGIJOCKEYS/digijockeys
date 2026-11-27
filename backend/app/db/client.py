from __future__ import annotations

from dataclasses import dataclass

import httpx
from supabase import AsyncClient, create_async_client
from supabase.lib.client_options import AsyncClientOptions

from app.core.config import Settings
from app.db.exceptions import DatabaseClientInitializationError


@dataclass(slots=True)
class SupabaseDatabaseClient:
    """Own the SDK client and its shared async HTTP connection pool."""

    client: AsyncClient
    http_client: httpx.AsyncClient

    def table(self, table_name: str):
        return self.client.table(table_name)

    async def aclose(self) -> None:
        await self.http_client.aclose()


async def create_database_client(settings: Settings) -> SupabaseDatabaseClient | None:
    """Create a server-only client; absent credentials leave the app unconfigured."""

    if not settings.supabase_database_configured:
        return None

    assert settings.supabase_url is not None
    assert settings.supabase_service_role_key is not None

    http_client = httpx.AsyncClient(
        timeout=settings.supabase_request_timeout_seconds,
    )
    try:
        client = await create_async_client(
            str(settings.supabase_url),
            settings.supabase_service_role_key.get_secret_value(),
            options=AsyncClientOptions(
                auto_refresh_token=False,
                persist_session=False,
                postgrest_client_timeout=settings.supabase_request_timeout_seconds,
                httpx_client=http_client,
            ),
        )
        return SupabaseDatabaseClient(client=client, http_client=http_client)
    except Exception:  # noqa: BLE001 - do not expose SDK initialization details
        await http_client.aclose()
        raise DatabaseClientInitializationError from None
