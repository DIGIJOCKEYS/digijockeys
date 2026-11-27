import "server-only";

import type { User } from "@supabase/supabase-js";
import { fetchMonitoringSnapshot } from "@/lib/api/client";
import type { ApiResult, MonitoringSnapshotBundle } from "@/lib/api/types";
import { fetchSnapshotFromSupabase } from "@/lib/monitoring/supabase-snapshot";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SnapshotAccess = {
  user: User | null;
  accessToken: string | null;
};

/**
 * Read the caller's Supabase session on the server.
 *
 * Returns a null user when Supabase is unconfigured or the session is absent.
 * The access token is only ever forwarded server-to-server, never sent to the
 * browser, so a stolen cookie cannot be replayed from another origin.
 */
export async function readSnapshotAccess(): Promise<SnapshotAccess> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { user: null, accessToken: null };

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return { user: null, accessToken: null };

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token ?? null;
    if (!accessToken) return { user: null, accessToken: null };

    return { user: userData.user, accessToken };
  } catch {
    return { user: null, accessToken: null };
  }
}

export type MonitoringView = {
  status: "ok" | "signed_out" | "unavailable";
  result?: ApiResult<MonitoringSnapshotBundle>;
  email?: string | null;
  /** Which data plane answered. Surfaced so the UI can state its own freshness honestly. */
  plane?: "api" | "supabase";
};

/**
 * Decide which data plane to read.
 *
 * A self-hosted deployment reaches the live API on loopback and gets fresh
 * readings. A Vercel deployment has no route to that loopback, so it reads the
 * append-only table the cron job fills. Choosing by configuration rather than by
 * failure keeps a slow API from silently downgrading to five-minute-old data.
 */
function resolvePlane(): "api" | "supabase" {
  const configured = process.env.DJ_MONITORING_DATA_PLANE?.trim().toLowerCase();
  if (configured === "api" || configured === "supabase") return configured;
  // No explicit choice: a configured API base URL means self-hosted.
  return process.env.DJ_MONITORING_API_BASE_URL?.trim() ? "api" : "supabase";
}

/**
 * Load the dashboard snapshot for the current caller.
 *
 * A signed-out visitor is told to sign in rather than shown an empty dashboard,
 * because "no data" and "not allowed" are different states and must not be
 * presented as the same thing.
 */
export async function loadMonitoringView(): Promise<MonitoringView> {
  const { user, accessToken } = await readSnapshotAccess();
  if (!user || !accessToken) return { status: "signed_out" };

  const plane = resolvePlane();
  const result =
    plane === "supabase"
      ? await fetchSnapshotFromSupabase(accessToken)
      : await fetchMonitoringSnapshot(accessToken);

  if (!result.ok) {
    if (result.error.kind === "unauthorized") {
      return { status: "signed_out", email: user.email ?? null, plane };
    }
    return { status: "unavailable", result, email: user.email ?? null, plane };
  }
  return { status: "ok", result, email: user.email ?? null, plane };
}
