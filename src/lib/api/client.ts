import "server-only";

import type {
  ApiEnvelope,
  ApiResult,
  BackendHealth,
  BackendMetadata,
  CostMetrics,
  HermesAgentRecord,
  HermesGatewayState,
  MonitoringSnapshot,
  MonitoringSnapshotBundle,
  MonitoringSourceStatus,
  NineRouterMonitoringData,
  ProviderHealthRecord,
  VpsMonitoringData,
} from "./types";

const REQUEST_TIMEOUT_MS = 5_000;
const SNAPSHOT_TIMEOUT_MS = 20_000;
const HEALTH_PATH = "/api/v1/health";
const METADATA_PATH = "/api/v1/metadata";
const SNAPSHOT_PATH = "/api/v1/monitoring/snapshot";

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
  options: { accessToken?: string; timeoutMs?: number } = {},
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

  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const base = baseUrl.toString().replace(/\/+$/, "");
    const url = new URL(`${base}${path}`);
    const headers: Record<string, string> = { Accept: "application/json" };
    // The token stays on the server: it is read from the Supabase session cookie
    // and forwarded to the private API, never handed to the browser.
    if (options.accessToken) headers.Authorization = `Bearer ${options.accessToken}`;

    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers,
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: { kind: "unauthorized", message: "Monitoring API access is unauthorized." } };
    }
    if (response.status === 503) {
      return { ok: false, error: { kind: "not_configured", message: "Monitoring API has not enabled access control yet." } };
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

// --- monitoring snapshot -----------------------------------------------------
// Every field is re-checked here rather than trusted: the API is a separate
// process, and a wrong shape must degrade to "unavailable", never crash a page.

const SOURCE_STATES = ["connected", "disconnected", "unknown", "stale", "error", "not_configured"];
const FRESHNESS_STATES = ["fresh", "stale", "unknown", "not_available"];
const HEALTH_STATES = ["healthy", "degraded", "unhealthy", "unknown", "not_available"];

const isSourceStatus = (value: unknown): value is MonitoringSourceStatus =>
  isRecord(value)
  && typeof value.source_id === "string"
  && typeof value.source_name === "string"
  && typeof value.source_type === "string"
  && SOURCE_STATES.includes(String(value.status))
  && FRESHNESS_STATES.includes(String(value.freshness))
  && (value.collected_at === null || typeof value.collected_at === "string")
  && (value.last_success_at === null || typeof value.last_success_at === "string")
  && (value.error === null || (isRecord(value.error) && typeof value.error.code === "string"));

function isSnapshotOf<T>(value: unknown, isData: (data: unknown) => data is T): value is MonitoringSnapshot<T> {
  if (!isRecord(value) || !isSourceStatus(value.source)) return false;
  if (value.data === null) return true;
  return isData(value.data);
}

const isNullableNumber = (value: unknown) => value === null || (typeof value === "number" && Number.isFinite(value));

const isVpsData = (value: unknown): value is VpsMonitoringData =>
  isRecord(value)
  && HEALTH_STATES.includes(String(value.health))
  && (value.cpu === null || (isRecord(value.cpu) && typeof value.cpu.utilization_percent === "number"))
  && (value.memory === null || (isRecord(value.memory) && typeof value.memory.total_bytes === "number"))
  && (value.storage === null || Array.isArray(value.storage))
  && isNullableNumber(value.uptime_seconds);

const isAgentRecord = (value: unknown): value is HermesAgentRecord =>
  isRecord(value)
  && isRecord(value.identity)
  && typeof value.identity.agent_id === "string"
  && typeof value.status === "string";

const isGatewayState = (value: unknown): value is HermesGatewayState =>
  isRecord(value) && HEALTH_STATES.includes(String(value.health));

const isHermesData = (value: unknown): value is import("./types").HermesMonitoringData =>
  isRecord(value)
  && (value.gateway === null || isGatewayState(value.gateway))
  && (value.agents === null || (Array.isArray(value.agents) && value.agents.every(isAgentRecord)));

const isCosts = (value: unknown): value is CostMetrics =>
  isRecord(value) && typeof value.amount === "string" && typeof value.currency === "string";

const isProviderRecord = (value: unknown): value is ProviderHealthRecord =>
  isRecord(value)
  && typeof value.provider_id === "string"
  && HEALTH_STATES.includes(String(value.health));

const isNineRouterData = (value: unknown): value is NineRouterMonitoringData =>
  isRecord(value)
  && HEALTH_STATES.includes(String(value.service_health))
  && (value.providers === null || (Array.isArray(value.providers) && value.providers.every(isProviderRecord)))
  && (value.requests === null || isRecord(value.requests))
  && (value.token_usage === null || isRecord(value.token_usage))
  && (value.costs === null || isCosts(value.costs));

const isSnapshotBundle = (value: unknown): value is MonitoringSnapshotBundle =>
  isRecord(value)
  && isSnapshotOf(value.vps, isVpsData)
  && isSnapshotOf(value.hermes, isHermesData)
  && isSnapshotOf(value.ninerouter, isNineRouterData);

export function fetchMonitoringSnapshot(accessToken?: string): Promise<ApiResult<MonitoringSnapshotBundle>> {
  return get(SNAPSHOT_PATH, isSnapshotBundle, process.env.DJ_MONITORING_API_BASE_URL, {
    accessToken,
    timeoutMs: SNAPSHOT_TIMEOUT_MS,
  });
}
