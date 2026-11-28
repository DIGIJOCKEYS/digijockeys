import type {
  HermesAgentRecord,
  MonitoringSnapshotBundle,
  MonitoringSourceState,
  NineRouterMonitoringData,
  ServiceHealth,
  VpsMonitoringData,
} from "@/lib/api/types";

export type DisplayHealth = "healthy" | "degraded" | "unhealthy" | "unknown";

export type SourceCard = {
  id: "hermes" | "ninerouter" | "vps";
  name: string;
  state: MonitoringSourceState;
  description: string;
};

export type MetricCard = {
  id: "active-agents" | "running-tasks" | "scheduled-jobs" | "failed-tasks" | "token-usage" | "estimated-costs";
  value: string;
  available: boolean;
  detail: string;
};

export type AgentRow = {
  id: string;
  name: string;
  status: HermesAgentRecord["status"];
  model: string | null;
  lastActivity: string | null;
};

export type ActivityRow = {
  agent: string;
  detail: string;
  at: string;
};

export type ProviderRow = {
  id: string;
  health: DisplayHealth;
  model: string | null;
};

const numberFormat = new Intl.NumberFormat("en-US");

export function formatCount(value: number): string {
  return numberFormat.format(value);
}

export function formatTokens(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return numberFormat.format(value);
}

export function formatBytes(value: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let amount = value;
  let unit = 0;
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024;
    unit += 1;
  }
  return `${amount.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(value < 10 ? 1 : 0)}%`;
}

export function formatCurrency(amount: string, currency: string): string {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return "Unavailable";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(numeric);
  } catch {
    return `${numeric.toFixed(2)} ${currency}`;
  }
}

export function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  if (days > 0) return `${days}d ${hours}h`;
  const minutes = Math.floor((seconds % 3_600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Health is never inferred from a missing value: absent data stays "unknown". */
export function toDisplayHealth(value: ServiceHealth | null | undefined): DisplayHealth {
  if (value === "healthy") return "healthy";
  if (value === "degraded") return "degraded";
  if (value === "unhealthy") return "unhealthy";
  return "unknown";
}

export function buildSourceCards(bundle: MonitoringSnapshotBundle | null): SourceCard[] {
  const describe = (
    id: SourceCard["id"],
    name: string,
    snapshot: { source: { status: MonitoringSourceState; error: { message: string } | null }; data: unknown } | undefined,
    summary: (data: unknown) => string,
  ): SourceCard => {
    if (!snapshot) {
      return { id, name, state: "not_configured", description: "Not enabled on the monitoring API" };
    }
    const state = snapshot.source.status;
    if (state === "connected") {
      // Summaries read the payload, not the envelope: passing the envelope here
      // silently produced "no agents reported" while two agents were present.
      return { id, name, state, description: snapshot.data === null ? "No verified reading" : summary(snapshot.data) };
    }
    if (state === "error") {
      return { id, name, state, description: snapshot.source.error?.message ?? "Collection failed" };
    }
    if (state === "not_configured") {
      return { id, name, state, description: "Not enabled on the monitoring API" };
    }
    return { id, name, state, description: "No verified reading" };
  };

  return [
    describe("hermes", "Hermes Agent", bundle?.hermes, (data) => {
      const agents = (data as { agents: HermesAgentRecord[] | null }).agents;
      if (!agents) return "Runtime reachable, no registry read";
      return agents.length === 0 ? "No agents registered" : `${agents.length} agent${agents.length === 1 ? "" : "s"} registered`;
    }),
    describe("ninerouter", "9Router", bundle?.ninerouter, (data) => {
      const router = data as NineRouterMonitoringData;
      const count = router.requests?.request_count;
      if (count === undefined || count === null) return "Service reachable";
      return `${formatCount(count)} requests · 24h`;
    }),
    describe("vps", "VPS Infrastructure", bundle?.vps, (data) => {
      const vps = data as VpsMonitoringData;
      if (!vps.memory) return "Host reachable";
      // Unvalidated payload: a null here used to throw and blank the Overview.
      const used = vps.memory.utilization_percent;
      if (typeof used !== "number" || !Number.isFinite(used)) return "Host reachable";
      return `${formatPercent(used)} memory used`;
    }),
  ];
}

/**
 * True only when the router reported a usable amount.
 *
 * The block's presence is not evidence of a cost: `{amount: ""}` formatted to
 * "$0.00" and was flagged available, which reads as a verified zero spend.
 */
function hasCostAmount(
  costs: { amount: string; currency: string } | null | undefined,
): costs is { amount: string; currency: string } {
  if (!costs) return false;
  const amount = Number(costs.amount);
  return costs.amount.trim() !== "" && Number.isFinite(amount);
}

export function buildMetrics(bundle: MonitoringSnapshotBundle | null): MetricCard[] {
  const agents = bundle?.hermes.data?.agents ?? null;
  const active = agents?.filter((agent) => agent.status !== "idle" && agent.status !== "offline" && agent.status !== "unknown") ?? null;
  const router = bundle?.ninerouter.data ?? null;
  const errors = router?.errors ?? null;
  const scheduled = bundle?.hermes.data?.scheduled_jobs ?? null;
  const enabledJobs = scheduled?.filter((job) => job.enabled) ?? null;

  return [
    {
      id: "active-agents",
      value: active ? formatCount(active.length) : "Not available",
      available: active !== null,
      detail: active ? `of ${formatCount(agents?.length ?? 0)} registered` : "Hermes runtime not reporting",
    },
    {
      id: "running-tasks",
      value: agents ? formatCount(agents.filter((agent) => agent.status === "working").length) : "Not available",
      available: agents !== null,
      detail: agents ? "Agents currently working" : "No task source connected",
    },
    {
      id: "scheduled-jobs",
      value: enabledJobs ? formatCount(enabledJobs.length) : "Not available",
      available: enabledJobs !== null,
      detail: enabledJobs
        ? enabledJobs.length === 1
          ? "Enabled cron schedule"
          : "Enabled cron schedules"
        : "No cron source connected",
    },
    {
      id: "failed-tasks",
      value: errors ? formatCount(errors.error_count) : "Not available",
      available: errors !== null,
      detail: errors ? `${formatPercent(errors.error_rate_percent)} of router requests` : "No router ledger read",
    },
    {
      id: "token-usage",
      value:
        typeof router?.token_usage?.total_tokens === "number"
          ? formatTokens(router.token_usage.total_tokens)
          : "Not available",
      available: typeof router?.token_usage?.total_tokens === "number",
      detail:
        typeof router?.token_usage?.total_tokens === "number"
          ? "Last 24 hours, all providers"
          : "No token telemetry",
    },
    {
      id: "estimated-costs",
      value: hasCostAmount(router?.costs)
        ? formatCurrency(router!.costs!.amount, router!.costs!.currency)
        : "Not available",
      // Presence of the block is not evidence of a cost: an empty amount used to
      // render "$0.00" as a measurement.
      available: hasCostAmount(router?.costs),
      detail: router?.costs?.estimated ? "Provider-reported, estimated" : "No verified cost source",
    },
  ];
}

export function buildAgents(bundle: MonitoringSnapshotBundle | null): AgentRow[] | null {
  const agents = bundle?.hermes.data?.agents ?? null;
  if (!agents) return null;
  return agents.map((agent) => ({
    id: agent.identity.agent_id,
    name: agent.identity.display_name,
    status: agent.status,
    model: agent.model_id,
    lastActivity: agent.last_activity_at,
  }));
}

export function buildActivity(bundle: MonitoringSnapshotBundle | null): ActivityRow[] {
  const agents = bundle?.hermes.data?.agents ?? null;
  if (!agents) return [];
  return agents
    .filter((agent) => agent.last_activity_at !== null)
    .map((agent) => ({
      agent: agent.identity.display_name,
      detail: agent.status,
      at: agent.last_activity_at as string,
    }))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 6);
}

export type ScheduleRow = {
  id: string;
  name: string;
  schedule: string;
  enabled: boolean;
  nextRunAt: string | null;
  lastStatus: string | null;
  profile: string | null;
};

export function buildSchedules(bundle: MonitoringSnapshotBundle | null): ScheduleRow[] | null {
  const jobs = bundle?.hermes.data?.scheduled_jobs ?? null;
  if (!jobs) return null;
  return jobs
    .map((job) => ({
      id: job.job_id,
      name: job.name ?? job.job_id,
      schedule: job.schedule ?? "Schedule unavailable",
      enabled: job.enabled,
      nextRunAt: job.next_run_at,
      lastStatus: job.last_status,
      profile: job.profile_id,
    }))
    .sort((a, b) => {
      // Enabled jobs first, then whichever fires soonest.
      if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
      const left = a.nextRunAt ? Date.parse(a.nextRunAt) : Number.POSITIVE_INFINITY;
      const right = b.nextRunAt ? Date.parse(b.nextRunAt) : Number.POSITIVE_INFINITY;
      return left - right;
    });
}

export function buildProviders(bundle: MonitoringSnapshotBundle | null): ProviderRow[] | null {
  const providers = bundle?.ninerouter.data?.providers ?? null;
  if (!providers) return null;
  return providers
    .map((provider) => ({
      id: provider.provider_id,
      health: toDisplayHealth(provider.health),
      model: provider.model_id,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export type VpsSummary = {
  os: string | null;
  cpuPercent: number | null;
  cpuCores: number | null;
  loadAverage: number | null;
  memoryPercent: number | null;
  memoryUsed: string | null;
  memoryTotal: string | null;
  diskPercent: number | null;
  diskUsed: string | null;
  diskTotal: string | null;
  uptime: string | null;
  health: DisplayHealth;
};

export function buildVpsSummary(bundle: MonitoringSnapshotBundle | null): VpsSummary | null {
  const vps = bundle?.vps.data;
  if (!vps) return null;
  const root = vps.storage?.[0] ?? null;
  return {
    os: vps.operating_system?.name ?? null,
    cpuPercent: vps.cpu?.utilization_percent ?? null,
    cpuCores: vps.cpu?.logical_processors ?? null,
    loadAverage: vps.cpu?.load_average_1m ?? null,
    memoryPercent: vps.memory?.utilization_percent ?? null,
    memoryUsed: vps.memory ? formatBytes(vps.memory.used_bytes) : null,
    memoryTotal: vps.memory ? formatBytes(vps.memory.total_bytes) : null,
    diskPercent: root?.utilization_percent ?? null,
    diskUsed: root ? formatBytes(root.used_bytes) : null,
    diskTotal: root ? formatBytes(root.total_bytes) : null,
    uptime: vps.uptime_seconds !== null ? formatUptime(vps.uptime_seconds) : null,
    health: toDisplayHealth(vps.health),
  };
}

export type OfficeAgentState = {
  id: string;
  name: string;
  /** Verified runtime state. Never inferred, never defaulted to "working". */
  status: HermesAgentRecord["status"];
  profile: string;
  registered: boolean;
  model: string | null;
  currentTask: string | null;
  lastActivity: string | null;
  /** Desk index in `workstationPositions`, or null when the office has no free desk. */
  station: number | null;
};

export type OfficeState = {
  agents: OfficeAgentState[];
  /** Desks the office actually has, so "unassigned" means a real empty desk. */
  deskCount: number;
  gateway: { health: DisplayHealth; observedAt: string | null } | null;
  schedules: ScheduleRow[] | null;
  activeCount: number;
  idleCount: number;
  unknownCount: number;
};

/**
 * Map verified agents onto desks.
 *
 * DESIGN.md requires "individual workstation per discovered agent" and "state
 * must come from verified telemetry". So an agent only gets a desk when the
 * collector actually reported it, and its status is passed through untouched —
 * an offline agent stays offline rather than being rendered as quietly idle.
 */
export function buildOfficeState(
  bundle: MonitoringSnapshotBundle | null,
  deskCount: number,
): OfficeState | null {
  const hermes = bundle?.hermes;
  if (!hermes || hermes.source.status === "not_configured") return null;

  const records = hermes.data?.agents ?? [];
  const agents: OfficeAgentState[] = records.map((agent, index) => ({
    id: agent.identity.agent_id,
    name: agent.identity.display_name,
    status: agent.status,
    profile: agent.identity.profile_id,
    registered: agent.identity.registered,
    model: agent.model_id,
    currentTask: agent.current_task,
    lastActivity: agent.last_activity_at,
    // First N agents get desks; the rest are still listed, just unseated.
    station: index < deskCount ? index + 1 : null,
  }));

  const gateway = hermes.data?.gateway
    ? {
        health: toDisplayHealth(hermes.data.gateway.health),
        observedAt: hermes.data.gateway.observed_at,
      }
    : null;

  return {
    agents,
    deskCount,
    gateway,
    schedules: buildSchedules(bundle),
    activeCount: agents.filter((a) => a.status === "working" || a.status === "collaborating" || a.status === "reviewing").length,
    idleCount: agents.filter((a) => a.status === "idle").length,
    unknownCount: agents.filter((a) => a.status === "unknown" || a.status === "offline").length,
  };
}

export function overallFreshness(bundle: MonitoringSnapshotBundle | null): {
  label: string;
  detail: string;
  state: "fresh" | "stale" | "unavailable";
} {
  if (!bundle) return { label: "Not available", detail: "No source responded", state: "unavailable" };
  const timestamps = [bundle.vps, bundle.hermes, bundle.ninerouter]
    .map((snapshot) => snapshot.source.last_success_at)
    .filter((value): value is string => typeof value === "string")
    .map((value) => Date.parse(value))
    .filter((value) => Number.isFinite(value));

  if (timestamps.length === 0) {
    return { label: "Not available", detail: "No source has reported", state: "unavailable" };
  }
  // The stack is only as fresh as its stalest configured source: taking the
  // newest timestamp labelled everything "Live" while hermes and ninerouter
  // were hours behind.
  const oldest = Math.min(...timestamps);
  const ageSeconds = Math.max(0, Math.round((Date.now() - oldest) / 1000));
  const stale = ageSeconds > 300;
  return {
    label: stale ? "Stale" : "Live",
    detail: ageSeconds < 60 ? `${ageSeconds}s ago` : `${Math.round(ageSeconds / 60)}m ago`,
    state: stale ? "stale" : "fresh",
  };
}

/**
 * Map verified agents onto 3D office stations.
 *
 * Ported scene expects the reference project's `OfficeStation` shape. The state
 * mapping is deliberate and one-way: `working`/`reviewing`/`collaborating` become
 * the corresponding busy state, `idle` stays `Idle`, and anything the collector
 * could not verify becomes `Unknown` — never a busy-looking default, which is the
 * failure mode DESIGN.md explicitly warns about.
 */
export function buildOfficeStations(
  bundle: MonitoringSnapshotBundle | null,
): OfficeStationView[] {
  const office = buildOfficeState(bundle, Number.MAX_SAFE_INTEGER);
  if (!office) return [];

  return office.agents.map((agent, index) => {
    const state = toOfficeState(agent.status);
    // An idle agent sits in the lounge so the scene's wander logic can move it;
    // a busy one stays at its desk. This is presentation only — `state` still
    // comes from telemetry.
    const room: OfficeRoomView = state === "Idle" ? "Lounge" : "Workspace";
    return {
      id: agent.id,
      name: agent.name,
      role: agent.model ?? "Hermes profile",
      room,
      roomPosition: room === "Lounge" ? "lounge-seat" : "desk",
      state,
      currentTask: agent.currentTask ?? "",
      recentActivity: agent.lastActivity ?? "",
      activity:
        state === "Collaborating"
          ? "In a live session"
          : state === "Working" || state === "Reviewing"
            ? (agent.currentTask ?? "Working through a session")
            : "",
      seat: index + 1,
      provenance: agent.profile,
      freshness: agent.lastActivity ?? "",
    };
  });
}

export type OfficeRoomView = "Workspace" | "Lounge";

export type OfficeStationView = {
  id: string;
  name: string;
  role: string;
  room: OfficeRoomView;
  roomPosition: string;
  state: "Idle" | "Working" | "Reviewing" | "Collaborating" | "Offline" | "Unknown";
  currentTask: string;
  recentActivity: string;
  activity: string;
  seat: number;
  provenance: string;
  freshness: string;
};

function toOfficeState(status: HermesAgentRecord["status"]): OfficeStationView["state"] {
  switch (status) {
    case "working":
      return "Working";
    case "reviewing":
      return "Reviewing";
    case "collaborating":
      return "Collaborating";
    case "idle":
      return "Idle";
    case "offline":
      return "Offline";
    default:
      return "Unknown";
  }
}
