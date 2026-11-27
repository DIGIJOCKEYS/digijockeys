import {
  Bot,
  CircleDollarSign,
  Clock3,
  Cpu,
  ListChecks,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { MetricDefinition, MonitoringSource } from "@/types/dashboard";

export const monitoringSources: MonitoringSource[] = [
  {
    id: "hermes",
    name: "Hermes Agent",
    description: "Runtime state unknown",
    state: "not-connected",
    health: "unknown",
  },
  {
    id: "ninerouter",
    name: "9Router",
    description: "Service health unknown",
    state: "not-connected",
    health: "unknown",
  },
  {
    id: "vps",
    name: "VPS Infrastructure",
    description: "Host health unknown",
    state: "not-connected",
    health: "unknown",
  },
  {
    id: "collector",
    name: "Data Collector",
    description: "Availability unknown",
    state: "not-connected",
    health: "unknown",
  },
  {
    id: "supabase",
    name: "Supabase",
    description: "Snapshot availability unknown",
    state: "not-connected",
    health: "unknown",
  },
];

export const metricDefinitions: MetricDefinition[] = [
  {
    id: "active-agents",
    label: "Active agents",
    detail: "Verified runtime activity",
    availabilityNote: "Connect a verified Hermes source",
    format: "count",
  },
  {
    id: "running-tasks",
    label: "Running tasks",
    detail: "Current task records",
    availabilityNote: "Task data is not connected",
    format: "count",
  },
  {
    id: "scheduled-jobs",
    label: "Scheduled jobs",
    detail: "Verified cron schedules",
    availabilityNote: "Schedule data is not connected",
    format: "count",
  },
  {
    id: "failed-tasks",
    label: "Failed tasks",
    detail: "Reported task outcomes",
    availabilityNote: "Task outcomes are unavailable",
    format: "count",
  },
  {
    id: "token-usage",
    label: "Token usage",
    detail: "Trusted source telemetry",
    availabilityNote: "Token telemetry is unavailable",
    format: "tokens",
  },
  {
    id: "estimated-costs",
    label: "Estimated costs",
    detail: "Source-based estimates only",
    availabilityNote: "No verified cost source is connected",
    format: "currency",
  },
];

export const metricIcons: Record<MetricDefinition["id"], LucideIcon> = {
  "active-agents": Bot,
  "running-tasks": ListChecks,
  "scheduled-jobs": Clock3,
  "failed-tasks": TriangleAlert,
  "token-usage": Cpu,
  "estimated-costs": CircleDollarSign,
};

export const activityEmptyState = {
  title: "No activity to show",
  description: "Verified agent and session activity will appear here after a monitoring source is connected.",
};

export const scheduleEmptyState = {
  title: "No schedules available",
  description: "Verified cron jobs and scheduled tasks will appear here when schedule data is available.",
};
