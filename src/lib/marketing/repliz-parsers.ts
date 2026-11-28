import {
  normalizePlatform,
  type ReplizAccount,
  type ReplizAddonQuota,
  type ReplizSchedule,
} from "./types";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function buildReplizBasicAuth(accessKey: string, secretKey: string): string {
  const token = Buffer.from(`${accessKey}:${secretKey}`, "utf8").toString("base64");
  return `Basic ${token}`;
}

export function parseReplizAddon(raw: unknown): ReplizAddonQuota | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  return {
    account: num(rec.account),
    operator: num(rec.operator),
    twitter: num(rec.twitter),
    storage: num(rec.storage),
  };
}

export function extractReplizDocs(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  const rec = asRecord(raw);
  if (!rec) return [];
  if (Array.isArray(rec.docs)) return rec.docs;
  if (Array.isArray(rec.data)) return rec.data;
  if (Array.isArray(rec.items)) return rec.items;
  return [];
}

export function parseReplizAccounts(raw: unknown): ReplizAccount[] {
  const out: ReplizAccount[] = [];
  for (const item of extractReplizDocs(raw)) {
    const rec = asRecord(item);
    if (!rec) continue;
    const id = str(rec._id) ?? str(rec.id);
    if (!id) continue;
    const rawType = str(rec.type) ?? str(rec.platform) ?? "unknown";
    const username = str(rec.username) ?? str(rec.handle) ?? str(rec.name) ?? id;
    const name = str(rec.name) ?? username;
    out.push({
      id,
      platform: normalizePlatform(rawType),
      rawType,
      username,
      name,
      status: str(rec.status) ?? (rec.isConnected === true ? "connected" : null),
      avatarUrl: str(rec.picture) ?? str(rec.avatar),
    });
  }
  return out;
}

export function parseReplizSchedules(raw: unknown): ReplizSchedule[] {
  const out: ReplizSchedule[] = [];
  for (const item of extractReplizDocs(raw)) {
    const rec = asRecord(item);
    if (!rec) continue;
    const id = str(rec._id) ?? str(rec.id);
    if (!id) continue;
    const accountObj = asRecord(rec.account) ?? asRecord(rec.accountId);
    const rawType =
      str(rec.platform) ??
      str(rec.accountType) ??
      str(accountObj?.type) ??
      str(rec.channel) ??
      "unknown";
    out.push({
      id,
      accountId:
        str(typeof rec.accountId === "string" ? rec.accountId : null) ??
        str(accountObj?._id) ??
        str(accountObj?.id),
      platform: normalizePlatform(rawType),
      type: str(rec.type) ?? "text",
      title: str(rec.title) ?? "",
      description: str(rec.description) ?? str(rec.caption) ?? "",
      scheduleAt: str(rec.scheduleAt) ?? str(rec.scheduledAt) ?? null,
      status: str(rec.status) ?? "scheduled",
      errorMessage: str(rec.error) ?? str(rec.errorMessage) ?? str(rec.message),
    });
  }
  return out;
}
