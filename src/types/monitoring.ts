export type SourceAvailability = "available" | "unavailable" | "error";

export type SourceHealth = {
  source: string;
  availability: SourceAvailability;
  updatedAt: string | null;
  stale: boolean;
  error?: string;
};

export type AgentActivity = "working" | "reviewing" | "collaborating" | "idle" | "unknown";
