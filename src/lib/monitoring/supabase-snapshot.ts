import "server-only";

import type {
  ApiResult,
  DataProvenance,
  DataFreshness,
  MonitoringSnapshot,
  MonitoringSnapshotBundle,
  MonitoringSourceState,
  MonitoringSourceStatus,
} from "@/lib/api/types";

/**
 * Read the latest persisted snapshot straight from Supabase.
 *
 * Vercel cannot reach the collector on the VPS loopback interface, so the
 * dashboard has two possible data planes: the live API (self-hosted) and the
 * append-only table the cron job fills every five minutes (Vercel). This module
 * is the second one. It reconstructs the same `MonitoringSnapshot` envelope the
 * API returns, so nothing downstream knows which plane it is reading.
 *
 * Rows are read with the caller's own access token, never a service key: RLS
 * grants `authenticated` SELECT and nothing else, so the browser can never read
 * another tenant's rows even if a token leaks.
 */

type SnapshotRow = {
  source_id: string;
  source_name: string | null;
  source_type: string | null;
  status: string | null;
  collected_at: string | null;
  last_success_at: string | null;
  freshness: string | null;
  error_code: string | null;
  error_message: string | null;
  provenance_source_id: string | null;
  provenance_collector_id: string | null;
  provenance_record_id: string | null;
  provenance_observed_at: string | null;
  payload: unknown;
};

const SOURCE_IDS = ["vps", "hermes", "ninerouter"] as const;
type SourceId = (typeof SOURCE_IDS)[number];

const SOURCE_STATES: MonitoringSourceState[] = [
  "connected",
  "disconnected",
  "unknown",
  "stale",
  "error",
  "not_configured",
];

const FRESHNESS_STATES: DataFreshness[] = ["fresh", "stale", "unknown", "not_available"];

const SNAPSHOT_TIMEOUT_MS = 8_000;

type SupabaseConfig = { url: string; publishableKey: string };

function readConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) return null;
  return { url: url.replace(/\/+$/, ""), publishableKey };
}

function asSourceState(value: string | null): MonitoringSourceState {
  return SOURCE_STATES.includes(value as MonitoringSourceState)
    ? (value as MonitoringSourceState)
    : "unknown";
}

function asFreshness(value: string | null): DataFreshness {
  return FRESHNESS_STATES.includes(value as DataFreshness)
    ? (value as DataFreshness)
    : "unknown";
}

function buildSourceStatus(row: SnapshotRow): MonitoringSourceStatus {
  return {
    source_id: row.source_id,
    source_name: row.source_name ?? row.source_id,
    source_type: (row.source_type ?? "collector") as MonitoringSourceStatus["source_type"],
    status: asSourceState(row.status),
    freshness: asFreshness(row.freshness),
    collected_at: row.collected_at,
    last_success_at: row.last_success_at,
    error:
      row.error_code || row.error_message
        ? {
            code: row.error_code ?? "unknown",
            message: row.error_message ?? "The source reported an error.",
          }
        : null,
  };
}

function buildProvenance(row: SnapshotRow): DataProvenance | null {
  if (!row.provenance_source_id) return null;
  return {
    source_id: row.provenance_source_id,
    collector_id: row.provenance_collector_id,
    record_id: row.provenance_record_id,
    observed_at: row.provenance_observed_at,
  };
}

/**
 * Keep the newest row per source.
 *
 * The table is append-only, so one cron run leaves three rows and the previous
 * runs remain. Sorting client-side avoids a per-source round trip.
 */
function newestPerSource(rows: SnapshotRow[]): Map<string, SnapshotRow> {
  const newest = new Map<string, SnapshotRow>();
  for (const row of rows) {
    const existing = newest.get(row.source_id);
    if (!existing) {
      newest.set(row.source_id, row);
      continue;
    }
    const left = row.collected_at ? Date.parse(row.collected_at) : Number.NEGATIVE_INFINITY;
    const right = existing.collected_at
      ? Date.parse(existing.collected_at)
      : Number.NEGATIVE_INFINITY;
    if (left > right) newest.set(row.source_id, row);
  }
  return newest;
}

function toSnapshot<T>(row: SnapshotRow | undefined): MonitoringSnapshot<T> {
  if (!row) {
    // No persisted row for this source is "not configured", not "empty": the
    // dashboard must not render a zero it never measured.
    return {
      source: {
        source_id: "unknown",
        source_name: "Unknown source",
        source_type: "collector",
        status: "not_configured",
        freshness: "not_available",
        collected_at: null,
        last_success_at: null,
        error: null,
      },
      data: null,
      provenance: null,
    };
  }
  return {
    source: buildSourceStatus(row),
    data: (row.payload ?? null) as T | null,
    provenance: buildProvenance(row),
  };
}

/**
 * Fetch the latest snapshot rows for every known source.
 *
 * `order` + `limit` are applied per query; the table is small (three rows per
 * five-minute run), so one bounded query per source is both cheap and simple.
 */
export async function fetchSnapshotFromSupabase(
  accessToken: string,
): Promise<ApiResult<MonitoringSnapshotBundle>> {
  const config = readConfig();
  if (!config) {
    return {
      ok: false,
      error: { kind: "not_configured", message: "Supabase is not configured for this deployment." },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SNAPSHOT_TIMEOUT_MS);

  try {
    const query = new URLSearchParams({
      select: "*",
      source_id: `in.(${SOURCE_IDS.join(",")})`,
      order: "collected_at.desc",
      limit: "30",
    });

    const response = await fetch(
      `${config.url}/rest/v1/monitoring_snapshots?${query.toString()}`,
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
        error: { kind: "unauthorized", message: "The session is not allowed to read monitoring data." },
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        error: {
          kind: "http_error",
          message: `Supabase returned ${response.status} while reading the snapshot.`,
        },
      };
    }

    const rows = (await response.json()) as SnapshotRow[];
    if (!Array.isArray(rows)) {
      return {
        ok: false,
        error: { kind: "invalid_response", message: "Supabase returned an unexpected snapshot shape." },
      };
    }

    const newest = newestPerSource(rows);
    return {
      ok: true,
      requestId: `supabase:${newest.size}`,
      data: {
        vps: toSnapshot(newest.get("vps" satisfies SourceId)),
        hermes: toSnapshot(newest.get("hermes" satisfies SourceId)),
        ninerouter: toSnapshot(newest.get("ninerouter" satisfies SourceId)),
      },
    };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return {
      ok: false,
      error: {
        kind: aborted ? "timeout" : "unavailable",
        message: aborted
          ? "Reading the persisted snapshot timed out."
          : "Could not reach Supabase to read the snapshot.",
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}
