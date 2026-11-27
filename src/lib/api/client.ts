import "server-only";

import type { ApiEnvelope, ApiResult, BackendHealth, BackendMetadata } from "./types";

const REQUEST_TIMEOUT_MS = 5_000;
const HEALTH_PATH = "/api/v1/health";
const METADATA_PATH = "/api/v1/metadata";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isApiEnvelope<T>(value: unknown, isData: (data: unknown) => data is T): value is ApiEnvelope<T> {
  return isRecord(value)
    && typeof value.request_id === "string"
    && value.request_id.length > 0
    && isData(value.data);
}

function isBackendHealth(value: unknown): value is BackendHealth {
  return isRecord(value)
    && value.status === "ok"
    && typeof value.application === "string"
    && typeof value.timestamp === "string"
    && Number.isFinite(Date.parse(value.timestamp))
    && typeof value.version === "string";
}

const monitoringModuleStates = (value: unknown) =>
  isRecord(value)
  && typeof value.source_id === "string"
  && typeof value.source_name === "string"
  && value.contract_status === "implemented"
  && value.collector_status === "interface_only"
  && value.integration_status === "not_implemented";

function isBackendMetadata(value: unknown): value is BackendMetadata {
  return isRecord(value)
    && typeof value.application === "string"
    && typeof value.version === "string"
    && typeof value.api_version === "string"
    && ["development", "test", "staging", "production"].includes(String(value.environment))
    && Array.isArray(value.capabilities)
    && value.capabilities.every((item) => typeof item === "string")
    && Array.isArray(value.monitoring_modules)
    && value.monitoring_modules.every(monitoringModuleStates)
    && value.integration_readiness === "foundation_only";
}

function resolveBaseUrl(configuredBaseUrl: string | undefined): URL | null {
  if (!configuredBaseUrl?.trim()) return null;

  const url = new URL(configuredBaseUrl.trim());
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    !["http:", "https:"].includes(url.protocol)
    || (url.protocol !== "https:" && !loopback)
    || url.username
    || url.password
    || url.search
    || url.hash
  ) {
    throw new Error("Monitoring API configuration is invalid.");
  }

  return url;
}

async function get<T>(
  path: string,
  isData: (data: unknown) => data is T,
  configuredBaseUrl = process.env.DJ_MONITORING_API_BASE_URL,
): Promise<ApiResult<T>> {
  let baseUrl: URL | null;
  try {
    baseUrl = resolveBaseUrl(configuredBaseUrl);
  } catch {
    return { ok: false, error: { kind: "not_configured", message: "Monitoring API configuration is invalid." } };
  }
  if (!baseUrl) {
    return { ok: false, error: { kind: "not_configured", message: "Monitoring API is not configured." } };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const base = baseUrl.toString().replace(/\/+$/, "");
    const url = new URL(`${base}${path}`);
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: { kind: "unauthorized", message: "Monitoring API access is unauthorized." } };
    }
    if (!response.ok) {
      return { ok: false, error: { kind: "http_error", message: "Monitoring API request failed." } };
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { ok: false, error: { kind: "invalid_response", message: "Monitoring API returned invalid JSON." } };
    }
    if (!isApiEnvelope(body, isData)) {
      return { ok: false, error: { kind: "invalid_response", message: "Monitoring API response did not match its contract." } };
    }
    return { ok: true, data: body.data, requestId: body.request_id };
  } catch {
    if (controller.signal.aborted) {
      return { ok: false, error: { kind: "timeout", message: "Monitoring API request timed out." } };
    }
    return { ok: false, error: { kind: "unavailable", message: "Monitoring API is unavailable." } };
  } finally {
    clearTimeout(timeout);
  }
}

export function fetchBackendHealth(): Promise<ApiResult<BackendHealth>> {
  return get(HEALTH_PATH, isBackendHealth);
}

export function fetchBackendMetadata(): Promise<ApiResult<BackendMetadata>> {
  return get(METADATA_PATH, isBackendMetadata);
}
