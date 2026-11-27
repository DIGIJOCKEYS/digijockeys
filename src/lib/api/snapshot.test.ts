import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMonitoringSnapshot } from "./client";

const validBundle: {
  vps: Record<string, unknown>;
  hermes: Record<string, unknown>;
  ninerouter: Record<string, unknown>;
} = {
  vps: {
    source: {
      source_id: "vps",
      source_name: "VPS",
      source_type: "vps_infrastructure",
      status: "connected",
      freshness: "fresh",
      collected_at: "2026-11-28T03:00:00Z",
      last_success_at: "2026-11-28T03:00:00Z",
      error: null,
    },
    data: {
      health: "healthy",
      operating_system: null,
      cpu: { utilization_percent: 2, logical_processors: 2, load_average_1m: 0.1 },
      memory: { utilization_percent: 42, total_bytes: 1000, used_bytes: 420, available_bytes: 580 },
      storage: [],
      uptime_seconds: 100,
      network: null,
    },
    provenance: null,
  },
  hermes: {
    source: {
      source_id: "hermes",
      source_name: "Hermes",
      source_type: "agent_runtime",
      status: "connected",
      freshness: "fresh",
      collected_at: "2026-11-28T03:00:00Z",
      last_success_at: "2026-11-28T03:00:00Z",
      error: null,
    },
    data: { gateway: { health: "healthy", observed_at: null, provenance: null }, agents: [] },
    provenance: null,
  },
  ninerouter: {
    source: {
      source_id: "ninerouter",
      source_name: "9Router",
      source_type: "routing_service",
      status: "connected",
      freshness: "fresh",
      collected_at: "2026-11-28T03:00:00Z",
      last_success_at: "2026-11-28T03:00:00Z",
      error: null,
    },
    data: {
      service_health: "healthy",
      providers: null,
      requests: null,
      token_usage: null,
      costs: null,
      errors: null,
      latency: null,
    },
    provenance: null,
  },
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("fetchMonitoringSnapshot", () => {
  it("does not call the API when no base URL is configured", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchMonitoringSnapshot("token")).resolves.toMatchObject({
      ok: false,
      error: { kind: "not_configured" },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards the access token as a bearer credential", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ data: validBundle, request_id: "r1" }));
    vi.stubGlobal("fetch", fetchMock);

    await fetchMonitoringSnapshot("jwt-abc");

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer jwt-abc");
    expect(init.cache).toBe("no-store");
  });

  it("maps 401 to unauthorized and 503 to not configured", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ detail: "nope" }, 401)));
    await expect(fetchMonitoringSnapshot("t")).resolves.toMatchObject({ ok: false, error: { kind: "unauthorized" } });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ detail: "off" }, 503)));
    await expect(fetchMonitoringSnapshot("t")).resolves.toMatchObject({ ok: false, error: { kind: "not_configured" } });
  });

  it("rejects a payload whose source status is outside the contract", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    const broken = structuredClone(validBundle);
    (broken.vps.source as Record<string, unknown>).status = "totally-fine";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ data: broken, request_id: "r" })));

    await expect(fetchMonitoringSnapshot("t")).resolves.toMatchObject({
      ok: false,
      error: { kind: "invalid_response" },
    });
  });

  it("rejects a payload missing a source entirely", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    const broken = { ...validBundle, hermes: undefined };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ data: broken, request_id: "r" })));

    await expect(fetchMonitoringSnapshot("t")).resolves.toMatchObject({
      ok: false,
      error: { kind: "invalid_response" },
    });
  });

  it("accepts a null data body as a valid unavailable source", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    const unavailable = structuredClone(validBundle);
    (unavailable.ninerouter as Record<string, unknown>).data = null;
    (unavailable.ninerouter.source as Record<string, unknown>).status = "error";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ data: unavailable, request_id: "r" })));

    const result = await fetchMonitoringSnapshot("t");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.ninerouter.data).toBeNull();
  });
});
