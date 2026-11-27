import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchBackendHealth, fetchBackendMetadata } from "./client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("monitoring API client", () => {
  it("does not make a request when the server API URL is not configured", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchBackendHealth()).resolves.toMatchObject({
      ok: false,
      error: { kind: "not_configured" },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads only the existing public health route with GET", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      data: {
        status: "ok",
        application: "DigiJockeys Office Monitoring API",
        timestamp: "2026-11-28T00:00:00Z",
        version: "0.1.0",
      },
      request_id: "request-1",
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchBackendHealth();

    expect(result).toMatchObject({ ok: true, requestId: "request-1", data: { status: "ok" } });
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("https://monitor.example.test/api/v1/health"),
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
  });

  it("rejects response data that does not match the API contract", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { status: "healthy" }, request_id: "r" }), { status: 200 })));

    await expect(fetchBackendHealth()).resolves.toMatchObject({
      ok: false,
      error: { kind: "invalid_response" },
    });
  });

  it("maps unauthorized responses without exposing the response body", async () => {
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("sensitive detail", { status: 401 })));

    await expect(fetchBackendMetadata()).resolves.toMatchObject({
      ok: false,
      error: { kind: "unauthorized", message: "Monitoring API access is unauthorized." },
    });
  });

  it("returns a bounded timeout result", async () => {
    vi.useFakeTimers();
    vi.stubEnv("DJ_MONITORING_API_BASE_URL", "https://monitor.example.test");
    vi.stubGlobal("fetch", vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise((_, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    })));

    const pending = fetchBackendHealth();
    await vi.advanceTimersByTimeAsync(5_000);

    await expect(pending).resolves.toMatchObject({ ok: false, error: { kind: "timeout" } });
  });
});
