/**
 * Parsers for the mission-control payloads the collector publishes.
 *
 * The collector writes plain JSON into `dashboard_state.payload`; nothing on the
 * way in is schema-validated, so every field is treated as untrusted here. A
 * malformed row must degrade to "unavailable" for that one block, never throw and
 * take the whole page down.
 */

export type MissionTask = {
  id: string | null;
  title: string;
  body: string | null;
  assignee: string | null;
  status: string;
  priority: string | null;
  createdBy: string | null;
  createdAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  projectId: string | null;
  consecutiveFailures: number | null;
  lastFailureError: string | null;
  skills: string[];
  sessionId: string | null;
  blockKind: string | null;
  runs: Record<string, number>;
};

export type MissionTasks = {
  tasks: MissionTask[];
  counts: Record<string, number>;
  events: { taskId: string | null; kind: string | null; at: string | null }[];
  total: number;
  truncated: boolean;
};

export type MissionSession = {
  id: string | null;
  source: string | null;
  /** Hermes profile that ran the session — the key agents are grouped by. */
  profileName: string | null;
  model: string | null;
  title: string | null;
  startedAt: string | null;
  endedAt: string | null;
  /** null when the collector did not report it. */
  open: boolean | null;
  messageCount: number | null;
  toolCallCount: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  reasoningTokens: number | null;
  estimatedCostUsd: number | null;
  actualCostUsd: number | null;
  costStatus: string | null;
  apiCallCount: number | null;
  chatType: string | null;
  cwd: string | null;
};

export type MissionSessions = {
  sessions: MissionSession[];
  recentMessages: {
    sessionId: string | null;
    role: string | null;
    toolName: string | null;
    at: string | null;
    size: number | null;
  }[];
  openSessions: number;
  truncated: boolean;
};

export type MissionUsageModel = {
  model: string;
  provider: string;
  billingMode: string | null;
  calls: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  cacheWriteTokens: number | null;
  reasoningTokens: number | null;
  estimatedCostUsd: number | null;
  actualCostUsd: number | null;
  lastSeen: string | null;
};

export type MissionUsage = {
  models: MissionUsageModel[];
  bySource: { source: string; sessions: number | null; inputTokens: number | null; outputTokens: number | null }[];
  totals: {
    sessions: number | null;
    apiCalls: number | null;
    inputTokens: number | null;
    outputTokens: number | null;
    cacheReadTokens: number | null;
    cacheWriteTokens: number | null;
    reasoningTokens: number | null;
    estimatedCostUsd: number | null;
    actualCostUsd: number | null;
  };
  /** False when no model reported a cost — the UI must not imply zero spend. */
  costPriced: boolean;
};

export type MissionMemoryFile = {
  name: string;
  /** null when the collector did not report a size. */
  sizeBytes: number | null;
  content: string | null;
  truncated: boolean;
};

export type MissionMemory = {
  files: MissionMemoryFile[];
  /** null when any file's size is unknown — a partial sum is not a total. */
  totalBytes: number | null;
  /** true when the collector capped the file list. */
  truncated: boolean;
};

export type MissionFolderGroup = {
  name: string;
  path: string;
  entries: { name: string; kind: string; sizeBytes: number | null; modifiedAt: string | null }[];
};

export type MissionFolders = { groups: MissionFolderGroup[] };

export type MissionLogFile = {
  name: string;
  sizeBytes: number;
  modifiedAt: string | null;
  lines: string[];
};

export type MissionLogs = { files: MissionLogFile[] };

export type MissionJob = {
  jobId: string;
  name: string | null;
  schedule: string | null;
  /** null when the collector did not report it. */
  enabled: boolean | null;
  state: string | null;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastStatus: string | null;
  profileId: string | null;
  deliver: string | null;
  noAgent: boolean;
};

export type MissionSchedules = { jobs: MissionJob[] };

// -- primitive coercion ----------------------------------------------------

type Bag = Record<string, unknown>;

function bag(value: unknown): Bag | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Bag) : null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function bagList(value: unknown): Bag[] {
  return list(value).map(bag).filter((entry): entry is Bag => entry !== null);
}

function strList(value: unknown): string[] {
  return list(value).filter((entry): entry is string => typeof entry === "string");
}

function record(value: unknown): Record<string, number> {
  const source = bag(value);
  if (!source) return {};
  const result: Record<string, number> = {};
  for (const [key, entry] of Object.entries(source)) {
    const parsed = num(entry);
    if (parsed !== null) result[key] = parsed;
  }
  return result;
}

// -- parsers ---------------------------------------------------------------

export function parseTasks(payload: unknown): MissionTasks | null {
  const root = bag(payload);
  if (!root) return null;
  const tasks = bagList(root.tasks).map((task) => ({
    id: str(task.id),
    title: str(task.title) ?? "(untitled)",
    body: str(task.body),
    assignee: str(task.assignee),
    status: str(task.status) ?? "unknown",
    priority: str(task.priority),
    createdBy: str(task.created_by),
    createdAt: str(task.created_at),
    startedAt: str(task.started_at),
    completedAt: str(task.completed_at),
    projectId: str(task.project_id),
    consecutiveFailures: num(task.consecutive_failures),
    lastFailureError: str(task.last_failure_error),
    skills: strList(task.skills),
    sessionId: str(task.session_id),
    blockKind: str(task.block_kind),
    runs: record(task.runs),
  }));
  return {
    tasks,
    counts: record(root.counts),
    events: bagList(root.events).map((event) => ({
      taskId: str(event.task_id),
      kind: str(event.kind),
      at: str(event.at),
    })),
    total: num(root.total) ?? tasks.length,
    truncated: root.truncated === true,
  };
}

export function parseSessions(payload: unknown): MissionSessions | null {
  const root = bag(payload);
  if (!root) return null;
  const sessions = bagList(root.sessions).map((session) => ({
    id: str(session.id),
    source: str(session.source),
    profileName: str(session.profile_name),
    model: str(session.model),
    title: str(session.title),
    startedAt: str(session.started_at),
    endedAt: str(session.ended_at),
    // null when the collector did not say: rendering a missing flag as "closed"
    // is a claim about the session the payload never made.
    open: typeof session.open === "boolean" ? session.open : null,
    messageCount: num(session.message_count),
    toolCallCount: num(session.tool_call_count),
    inputTokens: num(session.input_tokens),
    outputTokens: num(session.output_tokens),
    cacheReadTokens: num(session.cache_read_tokens),
    reasoningTokens: num(session.reasoning_tokens),
    estimatedCostUsd: num(session.estimated_cost_usd),
    actualCostUsd: num(session.actual_cost_usd),
    costStatus: str(session.cost_status),
    apiCallCount: num(session.api_call_count),
    chatType: str(session.chat_type),
    cwd: str(session.cwd),
  }));
  return {
    sessions,
    recentMessages: bagList(root.recent_messages).map((message) => ({
      sessionId: str(message.session_id),
      role: str(message.role),
      toolName: str(message.tool_name),
      at: str(message.at),
      size: num(message.size),
    })),
    openSessions: num(root.open_sessions) ?? sessions.filter((s) => s.open).length,
    truncated: root.truncated === true,
  };
}

export function parseUsage(payload: unknown): MissionUsage | null {
  const root = bag(payload);
  if (!root) return null;
  const totals = bag(root.totals);
  return {
    models: bagList(root.models).map((model) => ({
      model: str(model.model) ?? "(unknown)",
      provider: str(model.provider) ?? "",
      billingMode: str(model.billing_mode),
      calls: num(model.calls),
      inputTokens: num(model.input_tokens),
      outputTokens: num(model.output_tokens),
      cacheReadTokens: num(model.cache_read_tokens),
      cacheWriteTokens: num(model.cache_write_tokens),
      reasoningTokens: num(model.reasoning_tokens),
      estimatedCostUsd: num(model.estimated_cost_usd),
      actualCostUsd: num(model.actual_cost_usd),
      lastSeen: str(model.last_seen),
    })),
    bySource: bagList(root.by_source).map((source) => ({
      source: str(source.source) ?? "(unknown)",
      sessions: num(source.sessions),
      inputTokens: num(source.input_tokens),
      outputTokens: num(source.output_tokens),
    })),
    totals: {
      sessions: num(totals?.sessions),
      apiCalls: num(totals?.api_calls),
      inputTokens: num(totals?.input_tokens),
      outputTokens: num(totals?.output_tokens),
      cacheReadTokens: num(totals?.cache_read_tokens),
      cacheWriteTokens: num(totals?.cache_write_tokens),
      reasoningTokens: num(totals?.reasoning_tokens),
      estimatedCostUsd: num(totals?.estimated_cost_usd),
      actualCostUsd: num(totals?.actual_cost_usd),
    },
    costPriced: root.cost_priced === true,
  };
}

export function parseMemory(payload: unknown): MissionMemory | null {
  const root = bag(payload);
  if (!root) return null;
  const files = bagList(root.files).map((file) => ({
    name: str(file.name) ?? "(unnamed)",
    sizeBytes: num(file.size_bytes),
    content: typeof file.content === "string" ? file.content : null,
    truncated: file.truncated === true,
  }));
  const reportedTotal = num(root.total_bytes);
  const allSizesKnown = files.every((f) => f.sizeBytes !== null);
  return {
    files,
    // A sum over files whose sizes are unknown would read as an exact total.
    totalBytes:
      reportedTotal ??
      (allSizesKnown ? files.reduce((sum, f) => sum + (f.sizeBytes ?? 0), 0) : null),
    truncated: root.truncated === true,
  };
}

export function parseFolders(payload: unknown): MissionFolders | null {
  const root = bag(payload);
  if (!root) return null;
  return {
    groups: bagList(root.groups).map((group) => ({
      name: str(group.name) ?? "(unnamed)",
      path: str(group.path) ?? "",
      entries: bagList(group.entries).map((entry) => ({
        name: str(entry.name) ?? "(unnamed)",
        kind: str(entry.kind) ?? "file",
        sizeBytes: num(entry.size_bytes),
        modifiedAt: str(entry.modified_at),
      })),
    })),
  };
}

export function parseLogs(payload: unknown): MissionLogs | null {
  const root = bag(payload);
  if (!root) return null;
  return {
    files: bagList(root.files).map((file) => ({
      name: str(file.name) ?? "(unnamed)",
      sizeBytes: num(file.size_bytes) ?? 0,
      modifiedAt: str(file.modified_at),
      lines: strList(file.lines),
    })),
  };
}

export function parseSchedules(payload: unknown): MissionSchedules | null {
  const root = bag(payload);
  if (!root) return null;
  return {
    jobs: bagList(root.jobs).flatMap((job) => {
      const jobId = str(job.job_id);
      if (!jobId) return [];
      return [
        {
          jobId,
          name: str(job.name),
          schedule: str(job.schedule),
          // Only an explicit `true` means enabled. `!== false` made a missing
          // flag look enabled, and the calendar then drew future runs for it.
          enabled: typeof job.enabled === "boolean" ? job.enabled : null,
          state: str(job.state),
          nextRunAt: str(job.next_run_at),
          lastRunAt: str(job.last_run_at),
          lastStatus: str(job.last_status),
          profileId: str(job.profile_id),
          deliver: str(job.deliver),
          noAgent: job.no_agent === true,
        },
      ];
    }),
  };
}
