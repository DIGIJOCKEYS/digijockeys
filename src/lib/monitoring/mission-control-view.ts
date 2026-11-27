import "server-only";

import type { ApiResult } from "@/lib/api/types";
import {
  fetchDashboardState,
  isDashboardStateConfigured,
  type DashboardStateBundle,
} from "@/lib/monitoring/dashboard-state";
import {
  parseFolders,
  parseLogs,
  parseMemory,
  parseSchedules,
  parseSessions,
  parseTasks,
  parseUsage,
  type MissionFolders,
  type MissionLogs,
  type MissionMemory,
  type MissionSchedules,
  type MissionSessions,
  type MissionTasks,
  type MissionUsage,
} from "@/lib/monitoring/mission-control";
import { readSnapshotAccess } from "@/lib/monitoring/snapshot";

/**
 * Load and parse the mission-control blocks for the current caller.
 *
 * Everything is read in one Supabase round trip (the table has one row per
 * source), then parsed defensively. Each block is `null` when the collector
 * could not read that source, which the pages render as "unavailable" — never as
 * an empty list, because an empty board and an unreadable board mean very
 * different things to whoever is on call.
 */
export type MissionControlView = {
  status: "ok" | "signed_out" | "unavailable";
  email?: string | null;
  collectedAt?: Record<string, string | null>;
  tasks?: MissionTasks | null;
  sessions?: MissionSessions | null;
  usage?: MissionUsage | null;
  memory?: MissionMemory | null;
  folders?: MissionFolders | null;
  logs?: MissionLogs | null;
  schedules?: MissionSchedules | null;
  error?: string;
};

export function isMissionControlConfigured(): boolean {
  return isDashboardStateConfigured();
}

export async function loadMissionControlView(): Promise<MissionControlView> {
  const { user, accessToken } = await readSnapshotAccess();
  if (!user || !accessToken) return { status: "signed_out" };

  const result: ApiResult<DashboardStateBundle> =
    await fetchDashboardState(accessToken);

  if (!result.ok) {
    if (result.error.kind === "unauthorized") {
      return { status: "signed_out", email: user.email ?? null };
    }
    return {
      status: "unavailable",
      email: user.email ?? null,
      error: result.error.message,
    };
  }

  const bundle = result.data;
  return {
    status: "ok",
    email: user.email ?? null,
    collectedAt: bundle.collectedAt,
    tasks: parseTasks(bundle.tasks),
    sessions: parseSessions(bundle.sessions),
    usage: parseUsage(bundle.usage),
    memory: parseMemory(bundle.memory),
    folders: parseFolders(bundle.folders),
    logs: parseLogs(bundle.logs),
    schedules: parseSchedules(bundle.schedules),
  };
}
