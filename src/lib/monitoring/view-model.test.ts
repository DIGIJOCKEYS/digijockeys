import { describe, expect, it, vi } from "vitest";
import {
  buildAgents,
  buildMetrics,
  buildProviders,
  buildOfficeState,
  buildSchedules,
  buildSourceCards,
  buildVpsSummary,
  formatCurrency,
  formatTokens,
  formatUptime,
  overallFreshness,
  toDisplayHealth,
} from "./view-model";
import type { MonitoringSnapshotBundle, MonitoringSourceStatus } from "@/lib/api/types";

const source = (id: string, status: MonitoringSourceStatus["status"]): MonitoringSourceStatus => ({
  source_id: id,
  source_name: id,
  source_type: "collector",
  status,
  freshness: status === "connected" ? "fresh" : "not_available",
  collected_at: status === "connected" ? "2026-11-28T03:00:00Z" : null,
  last_success_at: status === "connected" ? "2026-11-28T03:00:00Z" : null,
  error: null,
});

const bundle: MonitoringSnapshotBundle = {
  vps: {
    source: source("vps", "connected"),
    data: {
      health: "healthy",
      operating_system: { name: "Ubuntu", version: "24.04.4", architecture: "x86_64" },
      cpu: { utilization_percent: 2, logical_processors: 2, load_average_1m: 0.1 },
      memory: { utilization_percent: 42.5, total_bytes: 2_000_000_000, used_bytes: 850_000_000, available_bytes: 1_150_000_000 },
      storage: [{ volume_id: "/", filesystem: "ext4", utilization_percent: 36.7, total_bytes: 100_000_000_000, used_bytes: 36_700_000_000 }],
      uptime_seconds: 100_000,
      network: null,
    },
    provenance: null,
  },
  hermes: {
    source: source("hermes", "connected"),
    data: {
      gateway: { health: "healthy", observed_at: "2026-11-28T03:00:00Z", provenance: null },
      scheduled_jobs: [
        {
          job_id: "job-abc",
          name: "DJ snapshot persist",
          schedule: "every 5m",
          enabled: true,
          state: "scheduled",
          next_run_at: "2026-11-28T04:13:00Z",
          last_run_at: null,
          last_status: null,
          profile_id: "default",
        },
      ],
      agents: [
        {
          identity: { agent_id: "default", profile_id: "default", display_name: "default", registered: true },
          status: "collaborating",
          current_task: null,
          session: null,
          model_id: "general-manager",
          last_activity_at: "2026-11-28T02:59:00Z",
          provenance: null,
        },
        {
          identity: { agent_id: "marketing-manager", profile_id: "marketing-manager", display_name: "marketing-manager", registered: true },
          status: "idle",
          current_task: null,
          session: null,
          model_id: "marketing-manager",
          last_activity_at: null,
          provenance: null,
        },
      ],
    },
    provenance: null,
  },
  ninerouter: {
    source: source("ninerouter", "connected"),
    data: {
      service_health: "healthy",
      providers: [
        { provider_id: "zeta", model_id: null, health: "healthy" },
        { provider_id: "alpha", model_id: "gpt-6-luna", health: "degraded" },
      ],
      requests: { window_started_at: "2026-11-27T03:00:00Z", window_ended_at: "2026-11-28T03:00:00Z", request_count: 175, success_count: 170, failure_count: 5 },
      token_usage: { input_tokens: 1_000_000, output_tokens: 8_220_000, total_tokens: 9_220_000 },
      costs: { amount: "0.6315", currency: "USD", estimated: true, source_note: null },
      errors: { error_count: 5, error_rate_percent: 2.9 },
      latency: null,
    },
    provenance: null,
  },
};

describe("monitoring view model", () => {
  it("treats a missing snapshot as not configured rather than healthy", () => {
    const cards = buildSourceCards(null);
    expect(cards.every((card) => card.state === "not_configured")).toBe(true);
    expect(buildMetrics(null).every((metric) => !metric.available)).toBe(true);
    expect(buildAgents(null)).toBeNull();
    expect(buildProviders(null)).toBeNull();
    expect(buildVpsSummary(null)).toBeNull();
  });

  it("never reports a value for a source that failed", () => {
    const failed: MonitoringSnapshotBundle = {
      ...bundle,
      ninerouter: { source: { ...source("ninerouter", "error"), error: { code: "unreachable", message: "Router did not answer" } }, data: null, provenance: null },
    };
    const card = buildSourceCards(failed).find((entry) => entry.id === "ninerouter");
    expect(card?.state).toBe("error");
    expect(card?.description).toBe("Router did not answer");

    const costs = buildMetrics(failed).find((metric) => metric.id === "estimated-costs");
    expect(costs).toMatchObject({ available: false, value: "Not available" });
  });

  it("derives real counts and figures from a connected bundle", () => {
    const metrics = buildMetrics(bundle);
    expect(metrics.find((m) => m.id === "active-agents")).toMatchObject({ value: "1", available: true, detail: "of 2 registered" });
    expect(metrics.find((m) => m.id === "running-tasks")).toMatchObject({ value: "0", available: true });
    expect(metrics.find((m) => m.id === "failed-tasks")).toMatchObject({ value: "5", available: true });
    expect(metrics.find((m) => m.id === "token-usage")).toMatchObject({ value: "9.22M", available: true });
    expect(metrics.find((m) => m.id === "estimated-costs")).toMatchObject({ value: "$0.63", available: true });
    // Scheduled jobs now come from the cron file, so the fixture's one enabled job is counted.
    expect(metrics.find((m) => m.id === "scheduled-jobs")).toMatchObject({ value: "1", available: true });
  });

  it("sorts providers and maps health without inventing values", () => {
    expect(buildProviders(bundle)?.map((provider) => provider.id)).toEqual(["alpha", "zeta"]);
    expect(toDisplayHealth("degraded")).toBe("degraded");
    expect(toDisplayHealth("not_available")).toBe("unknown");
    expect(toDisplayHealth(null)).toBe("unknown");
  });

  it("summarises the host from real fields only", () => {
    const summary = buildVpsSummary(bundle);
    expect(summary).toMatchObject({
      os: "Ubuntu",
      cpuPercent: 2,
      cpuCores: 2,
      memoryPercent: 42.5,
      diskPercent: 36.7,
      health: "healthy",
    });
    expect(summary?.memoryTotal).toBe("1.9 GB");
    expect(summary?.uptime).toBe("1d 3h");
  });

  it("reports freshness from the stalest source, not the newest", () => {
    expect(overallFreshness(null).state).toBe("unavailable");

    // Pin the clock so the assertion tests the rule, not the wall time.
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-11-28T03:00:20Z"));
      expect(overallFreshness(bundle)).toMatchObject({ label: "Live", state: "fresh" });

      vi.setSystemTime(new Date("2026-11-28T03:30:00Z"));
      expect(overallFreshness(bundle)).toMatchObject({ label: "Stale", state: "stale", detail: "30m ago" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not turn an empty cost amount into a zero spend", () => {
    const noAmount = structuredClone(bundle);
    noAmount.ninerouter.data!.costs = {
      amount: "",
      currency: "USD",
      estimated: true,
      source_note: null,
    };
    const card = buildMetrics(noAmount).find((metric) => metric.id === "estimated-costs");
    // `{amount: ""}` used to format as "$0.00" and be flagged available.
    expect(card).toMatchObject({ available: false, value: "Not available" });
  });

  it("does not turn a null token total into zero tokens", () => {
    const nullTokens = structuredClone(bundle);
    nullTokens.ninerouter.data!.token_usage = {
      input_tokens: 0,
      output_tokens: 0,
      total_tokens: null,
    } as never;
    const card = buildMetrics(nullTokens).find((metric) => metric.id === "token-usage");
    expect(card).toMatchObject({ available: false, value: "Not available" });
  });

  it("keeps a source description honest when a count is null", () => {
    const nullCount = structuredClone(bundle);
    nullCount.ninerouter.data!.requests = { request_count: null } as never;
    const card = buildSourceCards(nullCount).find((entry) => entry.id === "ninerouter");
    // `count === undefined` missed null, so this rendered "0 requests · 24h".
    expect(card?.description).toBe("Service reachable");
  });

  it("does not crash the source list when memory usage is null", () => {
    const nullMemory = structuredClone(bundle);
    nullMemory.vps.data!.memory = { utilization_percent: null } as never;
    const card = buildSourceCards(nullMemory).find((entry) => entry.id === "vps");
    expect(card?.description).toBe("Host reachable");
  });

  it("counts only enabled cron jobs and keeps paused ones visible", () => {
    const withPaused = structuredClone(bundle);
    withPaused.hermes.data!.scheduled_jobs = [
      ...(withPaused.hermes.data!.scheduled_jobs ?? []),
      {
        job_id: "job-paused",
        name: "Paused job",
        schedule: "every 1h",
        enabled: false,
        state: "paused",
        next_run_at: null,
        last_run_at: null,
        last_status: "completed",
        profile_id: "default",
      },
    ];

    // The metric counts enabled work; the list still shows the paused job.
    expect(buildMetrics(withPaused).find((m) => m.id === "scheduled-jobs")).toMatchObject({ value: "1" });
    const rows = buildSchedules(withPaused);
    expect(rows).toHaveLength(2);
    expect(rows?.[0].enabled).toBe(true);
    expect(rows?.[1].enabled).toBe(false);
  });

  it("separates an unread cron source from an empty schedule", () => {
    // No hermes data at all: unknown, not zero.
    expect(buildSchedules(null)).toBeNull();
    expect(buildMetrics(null).find((m) => m.id === "scheduled-jobs")).toMatchObject({
      available: false,
      value: "Not available",
    });

    // Source read, no jobs: a real zero.
    const empty = structuredClone(bundle);
    empty.hermes.data!.scheduled_jobs = [];
    expect(buildSchedules(empty)).toEqual([]);
    expect(buildMetrics(empty).find((m) => m.id === "scheduled-jobs")).toMatchObject({
      value: "0",
      available: true,
    });
  });

  it("sorts schedules by enabled state then next run", () => {
    const jobs = [
      { job_id: "later", name: "Later", schedule: "every 1h", enabled: true, state: "scheduled", next_run_at: "2026-11-28T09:00:00Z", last_run_at: null, last_status: null, profile_id: "default" },
      { job_id: "sooner", name: "Sooner", schedule: "every 5m", enabled: true, state: "scheduled", next_run_at: "2026-11-28T04:00:00Z", last_run_at: null, last_status: null, profile_id: "default" },
      { job_id: "paused", name: "Paused", schedule: "every 1d", enabled: false, state: "paused", next_run_at: null, last_run_at: null, last_status: null, profile_id: "default" },
    ];
    const fixture = structuredClone(bundle);
    fixture.hermes.data!.scheduled_jobs = jobs;

    expect(buildSchedules(fixture)?.map((row) => row.id)).toEqual(["sooner", "later", "paused"]);
  });

  it("formats numbers without lying about them", () => {
    expect(formatTokens(999)).toBe("999");
    expect(formatTokens(1_500)).toBe("1.5k");
    expect(formatTokens(2_500_000)).toBe("2.50M");
    expect(formatUptime(90)).toBe("1m");
    expect(formatUptime(3_600)).toBe("1h 0m");
    expect(formatCurrency("0.6315", "USD")).toBe("$0.63");
    expect(formatCurrency("not-a-number", "USD")).toBe("Unavailable");
  });
});

describe("buildOfficeState", () => {
  it("seats only agents the collector actually reported", () => {
    const office = buildOfficeState(bundle, 6);
    expect(office).not.toBeNull();
    expect(office?.agents.map((a) => a.name)).toEqual(["default", "marketing-manager"]);
    expect(office?.agents[0].station).toBe(1);
    expect(office?.agents[1].station).toBe(2);
    expect(office?.deskCount).toBe(6);
  });

  it("passes verified status through untouched instead of assuming work", () => {
    const office = buildOfficeState(bundle, 6);
    // The fixture reports one collaborating agent and one idle agent. If the
    // builder defaulted anything to "working", this would fail.
    expect(office?.agents[0].status).toBe("collaborating");
    expect(office?.agents[1].status).toBe("idle");
    expect(office?.activeCount).toBe(1);
    expect(office?.idleCount).toBe(1);
    expect(office?.unknownCount).toBe(0);
  });

  it("leaves agents unseated when there are more agents than desks", () => {
    const office = buildOfficeState(bundle, 1);
    expect(office?.agents[0].station).toBe(1);
    expect(office?.agents[1].station).toBeNull();
  });

  it("returns null when the cron source was never configured", () => {
    const unconfigured: MonitoringSnapshotBundle = {
      ...bundle,
      hermes: { ...bundle.hermes, source: source("hermes", "not_configured"), data: null },
    };
    expect(buildOfficeState(unconfigured, 6)).toBeNull();
  });

  it("reports an empty office as empty, not as unavailable", () => {
    const empty: MonitoringSnapshotBundle = {
      ...bundle,
      hermes: {
        ...bundle.hermes,
        data: bundle.hermes.data ? { ...bundle.hermes.data, agents: [] } : null,
      },
    };
    const office = buildOfficeState(empty, 6);
    expect(office).not.toBeNull();
    expect(office?.agents).toEqual([]);
    expect(office?.activeCount).toBe(0);
  });
});
