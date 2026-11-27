export type ApiEnvelope<T> = { data: T; request_id: string };

export type BackendHealth = {
  status: "ok";
  application: string;
  timestamp: string;
  version: string;
};

export type MonitoringModuleReadiness = {
  source_id: string;
  source_name: string;
  contract_status: "implemented";
  collector_status: "interface_only";
  integration_status: "not_implemented";
};

export type BackendMetadata = {
  application: string;
  version: string;
  api_version: string;
  environment: "development" | "test" | "staging" | "production";
  capabilities: string[];
  monitoring_modules: MonitoringModuleReadiness[];
  integration_readiness: "foundation_only";
};

export type MonitoringSourceState =
  | "connected"
  | "disconnected"
  | "unknown"
  | "stale"
  | "error"
  | "not_configured";

export type DataFreshness = "fresh" | "stale" | "unknown" | "not_available";

export type MonitoringSourceStatus = {
  source_id: string;
  source_name: string;
  source_type: "vps_infrastructure" | "agent_runtime" | "routing_service" | "storage_service" | "collector";
  status: MonitoringSourceState;
  freshness: DataFreshness;
  collected_at: string | null;
  last_success_at: string | null;
  error: { code: string; message: string } | null;
};

export type DataProvenance = {
  source_id: string;
  collector_id: string | null;
  record_id: string | null;
  observed_at: string | null;
};

export type MonitoringSnapshot<T> = {
  source: MonitoringSourceStatus;
  data: T | null;
  provenance: DataProvenance | null;
};

export type ApiFailureKind =
  | "not_configured"
  | "unauthorized"
  | "timeout"
  | "unavailable"
  | "invalid_response"
  | "http_error";

export type ApiResult<T> =
  | { ok: true; data: T; requestId: string }
  | { ok: false; error: { kind: ApiFailureKind; message: string } };
