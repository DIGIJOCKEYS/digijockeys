import { describe, expect, it } from "vitest";

import {
  buildReplizBasicAuth,
  parseReplizAccounts,
  parseReplizAddon,
  parseReplizSchedules,
} from "../repliz-parsers";
import {
  isContentPillar,
  isMarketingPlatform,
  normalizePlatform,
  pillarLabel,
  platformShort,
} from "../types";

describe("marketing types and helpers", () => {
  it("normalizes twitter/fb/ig aliases to canonical platforms", () => {
    expect(normalizePlatform("twitter")).toBe("x");
    expect(normalizePlatform("ig")).toBe("instagram");
    expect(normalizePlatform("fb")).toBe("facebook");
    expect(normalizePlatform("TikTok")).toBe("tiktok");
    expect(normalizePlatform("threads")).toBe("threads");
  });

  it("validates platforms and pillars", () => {
    expect(isMarketingPlatform("instagram")).toBe(true);
    expect(isMarketingPlatform("linkedin")).toBe(false);
    expect(isContentPillar("tech_edu")).toBe(true);
    expect(isContentPillar("random")).toBe(false);
    expect(pillarLabel("academic")).toBe("Tugas Kuliah");
    expect(platformShort("x")).toBe("X");
  });
});

describe("repliz parsers", () => {
  it("encodes basic auth header", () => {
    expect(buildReplizBasicAuth("123", "secret")).toBe("Basic MTIzOnNlY3JldA==");
  });

  it("parses connected accounts safely", () => {
    const accounts = parseReplizAccounts({
      docs: [
        {
          _id: "acc-1",
          type: "instagram",
          username: "digijockeys__",
          name: "Digijockeys",
          status: "connected",
        },
        {
          id: "acc-2",
          type: "twitter",
          username: "digijockeys_x",
        },
      ],
    });
    expect(accounts).toHaveLength(2);
    expect(accounts[0]).toMatchObject({
      id: "acc-1",
      platform: "instagram",
      username: "digijockeys__",
      status: "connected",
    });
    expect(accounts[1]?.platform).toBe("x");
  });

  it("parses schedules and addon quota", () => {
    const schedules = parseReplizSchedules({
      docs: [
        {
          _id: "sch-1",
          title: "Promo UAS",
          description: "Diskon 20%",
          type: "image",
          status: "scheduled",
          scheduleAt: "2026-12-01T10:00:00.000Z",
          account: { _id: "acc-1", type: "instagram", username: "digijockeys__" },
        },
      ],
    });
    expect(schedules).toHaveLength(1);
    expect(schedules[0]).toMatchObject({
      id: "sch-1",
      platform: "instagram",
      title: "Promo UAS",
      status: "scheduled",
    });

    expect(
      parseReplizAddon({ account: 1, operator: 0, twitter: 0, storage: 10 }),
    ).toEqual({ account: 1, operator: 0, twitter: 0, storage: 10 });
  });
});
