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

export type ServiceHealth =
  | "healthy"
  | "degraded"
  | "unhealthy"
  | "unknown"
  | "not_available";

export type MonitoringSourceStatus = {
  source_id: string;
  source_name: string;
  source_type:
    | "vps_infrastructure"
    | "agent_runtime"
    | "routing_service"
    | "storage_service"
    | "collector";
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

export type OperatingSystemInfo = {
  name: string;
  version: string | null;
  architecture: string | null;
};

export type CpuMetrics = {
  utilization_percent: number;
  logical_processors: number;
  load_average_1m: number | null;
};

export type MemoryMetrics = {
  utilization_percent: number;
  total_bytes: number;
  used_bytes: number;
  available_bytes: number;
};

export type StorageVolumeMetrics = {
  volume_id: string;
  filesystem: string;
  utilization_percent: number;
  total_bytes: number;
  used_bytes: number;
};

export type NetworkInterfaceMetrics = {
  interface_id: string;
  received_bytes: number;
  transmitted_bytes: number;
};

export type VpsMonitoringData = {
  health: ServiceHealth;
  operating_system: OperatingSystemInfo | null;
  cpu: CpuMetrics | null;
  memory: MemoryMetrics | null;
  storage: StorageVolumeMetrics[] | null;
  uptime_seconds: number | null;
  network: NetworkInterfaceMetrics[] | null;
};

export type AgentIdentity = {
  agent_id: string;
  profile_id: string;
  display_name: string;
  registered: boolean;
};

export type AgentSession = {
  session_id: string;
  started_at: string | null;
  last_activity_at: string | null;
};

export type HermesAgentRecord = {
  identity: AgentIdentity;
  status: "working" | "reviewing" | "collaborating" | "idle" | "offline" | "unknown";
  current_task: string | null;
  session: AgentSession | null;
  model_id: string | null;
  last_activity_at: string | null;
  provenance: DataProvenance | null;
};

export type HermesGatewayState = {
  health: ServiceHealth;
  observed_at: string | null;
  provenance: DataProvenance | null;
};

export type HermesScheduledJob = {
  job_id: string;
  name: string | null;
  schedule: string | null;
  enabled: boolean;
  state: string | null;
  next_run_at: string | null;
  last_run_at: string | null;
  last_status: string | null;
  profile_id: string | null;
};

export type HermesMonitoringData = {
  gateway: HermesGatewayState | null;
  agents: HermesAgentRecord[] | null;
  scheduled_jobs: HermesScheduledJob[] | null;
};

export type ProviderHealthRecord = {
  provider_id: string;
  model_id: string | null;
  health: ServiceHealth;
};

export type RequestMetrics = {
  window_started_at: string;
  window_ended_at: string;
  request_count: number;
  success_count: number;
  failure_count: number;
};

export type TokenUsageMetrics = {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
};

export type CostMetrics = {
  amount: string;
  currency: string;
  estimated: boolean;
  source_note: string | null;
};

export type ErrorMetrics = {
  error_count: number;
  error_rate_percent: number;
};

export type NineRouterMonitoringData = {
  service_health: ServiceHealth;
  providers: ProviderHealthRecord[] | null;
  requests: RequestMetrics | null;
  token_usage: TokenUsageMetrics | null;
  costs: CostMetrics | null;
  errors: ErrorMetrics | null;
  latency: null;
};

export type MonitoringSnapshotBundle = {
  vps: MonitoringSnapshot<VpsMonitoringData>;
  hermes: MonitoringSnapshot<HermesMonitoringData>;
  ninerouter: MonitoringSnapshot<NineRouterMonitoringData>;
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
