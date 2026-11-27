export type MonitoringSourceId = "hermes" | "ninerouter" | "vps" | "collector" | "supabase";

export type MonitoringSource = {
  id: MonitoringSourceId;
  name: string;
  description: string;
  state: "not-connected";
  health: "unknown";
};

export type MetricKey =
  | "active-agents"
  | "running-tasks"
  | "scheduled-jobs"
  | "failed-tasks"
  | "token-usage"
  | "estimated-costs";

export type MetricDefinition = {
  id: MetricKey;
  label: string;
  detail: string;
  availabilityNote: string;
  format: "count" | "tokens" | "currency";
};

export type EmptyStateContent = {
  title: string;
  description: string;
};
