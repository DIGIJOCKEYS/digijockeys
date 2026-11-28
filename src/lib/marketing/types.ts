export const MARKETING_PLATFORMS = [
  { id: "instagram", label: "Instagram", short: "IG" },
  { id: "tiktok", label: "TikTok", short: "TikTok" },
  { id: "x", label: "X", short: "X" },
  { id: "threads", label: "Threads", short: "Threads" },
  { id: "facebook", label: "Facebook", short: "FB" },
] as const;

export type MarketingPlatform = "instagram" | "tiktok" | "x" | "threads" | "facebook" | "google";

export const CONTENT_PILLARS = [
  { id: "tech_edu", label: "Edukasi Tech" },
  { id: "academic", label: "Tugas Kuliah" },
  { id: "promo", label: "Promo Digijockeys" },
] as const;

export type ContentPillar = (typeof CONTENT_PILLARS)[number]["id"];

export const CONTENT_STATUSES = [
  "brief",
  "draft",
  "review",
  "approved",
  "scheduled",
  "published",
  "failed",
] as const;

export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const POST_TYPES = [
  "text",
  "image",
  "video",
  "reel",
  "album",
  "story",
] as const;

export type PostType = (typeof POST_TYPES)[number];

export type ContentItem = {
  id: string;
  title: string;
  brief: string;
  draftCaption: string;
  reviewNote: string;
  platform: MarketingPlatform;
  pillar: ContentPillar;
  postType: PostType;
  mediaUrls: string[];
  status: ContentStatus;
  assignedTo: string;
  scheduledAt: string | null;
  replizAccountId: string | null;
  replizScheduleId: string | null;
  replizStatus: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReplizAccount = {
  id: string;
  platform: MarketingPlatform | string;
  rawType: string;
  username: string;
  name: string;
  status: string | null;
  avatarUrl: string | null;
};

export type ReplizSchedule = {
  id: string;
  accountId: string | null;
  platform: MarketingPlatform | string;
  type: string;
  title: string;
  description: string;
  scheduleAt: string | null;
  status: string;
  errorMessage: string | null;
};

export type ReplizAddonQuota = {
  account: number | null;
  operator: number | null;
  twitter: number | null;
  storage: number | null;
};

export function normalizePlatform(raw: string | null | undefined): MarketingPlatform | string {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "twitter" || value === "x") return "x";
  if (value === "ig" || value === "instagram") return "instagram";
  if (value === "fb" || value === "facebook") return "facebook";
  if (value === "tiktok") return "tiktok";
  if (value === "threads") return "threads";
  return value || "unknown";
}

export function platformLabel(platform: string): string {
  const normalized = normalizePlatform(platform);
  const hit = MARKETING_PLATFORMS.find((p) => p.id === normalized);
  return hit ? hit.label : platform;
}

export function platformShort(platform: string): string {
  const normalized = normalizePlatform(platform);
  const hit = MARKETING_PLATFORMS.find((p) => p.id === normalized);
  return hit ? hit.short : platform;
}

export function pillarLabel(pillar: string): string {
  const hit = CONTENT_PILLARS.find((p) => p.id === pillar);
  return hit ? hit.label : pillar;
}

export function isMarketingPlatform(value: string): value is MarketingPlatform {
  return MARKETING_PLATFORMS.some((p) => p.id === value);
}

export function isContentPillar(value: string): value is ContentPillar {
  return CONTENT_PILLARS.some((p) => p.id === value);
}

export function isPostType(value: string): value is PostType {
  return POST_TYPES.some((p) => p === value);
}

export function isContentStatus(value: string): value is ContentStatus {
  return CONTENT_STATUSES.some((s) => s === value);
}
