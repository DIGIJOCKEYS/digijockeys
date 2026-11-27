import "server-only";

import type { ApiResult } from "@/lib/api/types";

/**
 * Read the latest-only `dashboard_state` rows straight from Supabase.
 *
 * These feed the mission-control pages (tasks, sessions, usage, memory, folders,
 * logs, schedules). Unlike `monitoring_snapshots`, this table holds exactly one
 * row per source — the collector upserts — so a single bounded query returns
 * everything and there is no history to fold.
 *
 * Rows are read with the caller's own access token. RLS grants `authenticated`
 * SELECT only; writes are the collector's service role. A missing row means the
 * collector could not read that source, which is deliberately different from an
 * empty payload: the UI must say "unavailable" rather than show a confident zero.
 */

export type DashboardStateRow = {
  source_id: string;
  collected_at: string | null;
  payload: unknown;
};

export type DashboardStateBundle = {
  tasks: unknown | null;
  sessions: unknown | null;
  usage: unknown | null;
  memory: unknown | null;
  folders: unknown | null;
  logs: unknown | null;
  schedules: unknown | null;
  /** Per-source collection timestamp, so a page can show how fresh each block is. */
  collectedAt: Record<string, string | null>;
};

const SOURCE_IDS = [
  "tasks",
  "sessions",
  "usage",
  "memory",
  "folders",
  "logs",
  "schedules",
] as const;

type DashboardSourceId = (typeof SOURCE_IDS)[number];

const STATE_TIMEOUT_MS = 8_000;

type SupabaseConfig = { url: string; publishableKey: string };

function readConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) return null;
  return { url: url.replace(/\/+$/, ""), publishableKey };
}

export function isDashboardStateConfigured(): boolean {
  return readConfig() !== null;
}

export async function fetchDashboardState(
  accessToken: string,
): Promise<ApiResult<DashboardStateBundle>> {
  const config = readConfig();
  if (!config) {
    return {
      ok: false,
      error: {
        kind: "not_configured",
        message: "Supabase is not configured for this deployment.",
      },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), STATE_TIMEOUT_MS);

  try {
    const query = new URLSearchParams({
      select: "source_id,collected_at,payload",
      source_id: `in.(${SOURCE_IDS.join(",")})`,
    });

    const response = await fetch(
      `${config.url}/rest/v1/dashboard_state?${query.toString()}`,
      {
        headers: {
          apikey: config.publishableKey,
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: controller.signal,
      },
    );

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        error: {
          kind: "unauthorized",
          message: "The session is not allowed to read dashboard state.",
        },
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        error: {
          kind: "http_error",
          message: `Supabase returned ${response.status} while reading dashboard state.`,
        },
      };
    }

    const rows = (await response.json()) as DashboardStateRow[];
    if (!Array.isArray(rows)) {
      return {
        ok: false,
        error: {
          kind: "invalid_response",
          message: "Supabase returned an unexpected dashboard state shape.",
        },
      };
    }

    const byId = new Map<string, DashboardStateRow>();
    for (const row of rows) {
      if (typeof row?.source_id === "string") byId.set(row.source_id, row);
    }

    const payloadOf = (id: DashboardSourceId) => byId.get(id)?.payload ?? null;
    const collectedAt: Record<string, string | null> = {};
    for (const id of SOURCE_IDS) {
      collectedAt[id] = byId.get(id)?.collected_at ?? null;
    }

    return {
      ok: true,
      requestId: `supabase-state:${byId.size}`,
      data: {
        tasks: payloadOf("tasks"),
        sessions: payloadOf("sessions"),
        usage: payloadOf("usage"),
        memory: payloadOf("memory"),
        folders: payloadOf("folders"),
        logs: payloadOf("logs"),
        schedules: payloadOf("schedules"),
        collectedAt,
      },
    };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      error: {
        kind: aborted ? "timeout" : "unavailable",
        message: aborted
          ? "Reading dashboard state timed out."
          : "Could not reach Supabase to read dashboard state.",
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}
