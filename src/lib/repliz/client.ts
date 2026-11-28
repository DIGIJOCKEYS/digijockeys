import "server-only";

import {
  buildReplizBasicAuth,
  parseReplizAccounts,
  parseReplizAddon,
  parseReplizSchedules,
} from "@/lib/marketing/repliz-parsers";
import type {
  PostType,
  ReplizAccount,
  ReplizAddonQuota,
  ReplizSchedule,
} from "@/lib/marketing/types";

const REPLIZ_BASE_URL = "https://api.repliz.com";
const REQUEST_TIMEOUT_MS = 12_000;

function readReplizCredentials(): { accessKey: string; secretKey: string } | null {
  const accessKey =
    process.env.REPLIZ_ACCESS_KEY?.trim() || process.env.REPLIZ_API_KEY?.trim();
  const secretKey =
    process.env.REPLIZ_SECRET_KEY?.trim() || process.env.REPLIZ_API_SECRET?.trim();
  if (!accessKey || !secretKey) return null;
  return { accessKey, secretKey };
}

export function isReplizConfigured(): boolean {
  return readReplizCredentials() !== null;
}

async function replizRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; error: string; status?: number }> {
  const creds = readReplizCredentials();
  if (!creds) {
    return {
      ok: false,
      error: "REPLIZ_ACCESS_KEY / REPLIZ_SECRET_KEY belum dikonfigurasi di server.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${REPLIZ_BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: buildReplizBasicAuth(creds.accessKey, creds.secretKey),
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { message: text.slice(0, 300) };
      }
    }

    if (!response.ok) {
      const msg =
        typeof parsed === "object" &&
        parsed !== null &&
        "message" in parsed &&
        typeof (parsed as { message: unknown }).message === "string"
          ? (parsed as { message: string }).message
          : `Repliz HTTP ${response.status}`;
      return { ok: false, error: msg, status: response.status };
    }

    return { ok: true, data: parsed as T };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Repliz request failed";
    return { ok: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}

export type ReplizOverview = {
  configured: boolean;
  accounts: ReplizAccount[];
  schedules: ReplizSchedule[];
  addon: ReplizAddonQuota | null;
  error: string | null;
};

export async function fetchReplizOverview(): Promise<ReplizOverview> {
  if (!isReplizConfigured()) {
    return {
      configured: false,
      accounts: [],
      schedules: [],
      addon: null,
      error: null,
    };
  }

  const [accountsRes, schedulesRes, addonRes] = await Promise.all([
    replizRequest<unknown>("/public/account?page=1&limit=50"),
    replizRequest<unknown>("/public/schedule?page=1&limit=50"),
    replizRequest<unknown>("/public/me/addon"),
  ]);

  const errors: string[] = [];
  if (!accountsRes.ok) errors.push(`Accounts: ${accountsRes.error}`);
  if (!schedulesRes.ok) errors.push(`Schedules: ${schedulesRes.error}`);
  if (!addonRes.ok) errors.push(`Addon: ${addonRes.error}`);

  return {
    configured: true,
    accounts: accountsRes.ok ? parseReplizAccounts(accountsRes.data) : [],
    schedules: schedulesRes.ok ? parseReplizSchedules(schedulesRes.data) : [],
    addon: addonRes.ok ? parseReplizAddon(addonRes.data) : null,
    error: errors.length > 0 ? errors.join(" · ") : null,
  };
}

export type CreateReplizScheduleInput = {
  accountId: string;
  type: PostType;
  title?: string;
  description: string;
  topic?: string;
  mediaUrls?: string[];
  scheduleAt: string;
};

export async function createReplizSchedule(
  input: CreateReplizScheduleInput,
): Promise<{ ok: true; scheduleId: string | null } | { ok: false; error: string }> {
  const medias = (input.mediaUrls ?? [])
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url) => ({
      type: input.type === "video" || input.type === "reel" ? "video" : "image",
      url,
      thumbnail: "",
      alt: "",
    }));

  const body = {
    title: input.title ?? "",
    description: input.description,
    topic: input.topic ?? "",
    type: input.type,
    medias,
    meta: { title: "", description: "", url: "" },
    scheduleAt: input.scheduleAt,
    accountId: input.accountId,
  };

  const res = await replizRequest<Record<string, unknown>>("/public/schedule", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!res.ok) return { ok: false, error: res.error };

  const scheduleId =
    typeof res.data?.scheduleId === "string"
      ? res.data.scheduleId
      : typeof res.data?._id === "string"
        ? res.data._id
        : typeof res.data?.id === "string"
          ? res.data.id
          : null;

  return { ok: true, scheduleId };
}

export async function retryReplizSchedule(
  scheduleId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await replizRequest<unknown>(
    `/public/schedule/${encodeURIComponent(scheduleId)}/retry`,
    { method: "POST" },
  );
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function deleteReplizSchedule(
  scheduleId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await replizRequest<unknown>(
    `/public/schedule/${encodeURIComponent(scheduleId)}`,
    { method: "DELETE" },
  );
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}
