import { describe, expect, it } from "vitest";

import { nextRuns, parseSchedule } from "./cron";

/**
 * These pin the behaviour the Calendar page depends on: an unparsable schedule
 * must yield no runs (so the UI can say "schedule not parsed") rather than a
 * plausible-looking guess, and a step expression must expand to the right
 * instants.
 */

describe("parseSchedule", () => {
  it("expands a step expression", () => {
    const parsed = parseSchedule("*/5 * * * *");
    expect(parsed.kind).toBe("cron");
    if (parsed.kind !== "cron") return;
    expect(parsed.minutes).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    expect(parsed.hours).toHaveLength(24);
  });

  it("expands lists and ranges", () => {
    const parsed = parseSchedule("0,30 9-17 * * 1-5");
    expect(parsed.kind).toBe("cron");
    if (parsed.kind !== "cron") return;
    expect(parsed.minutes).toEqual([0, 30]);
    expect(parsed.hours).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
    expect(parsed.daysOfWeek).toEqual([1, 2, 3, 4, 5]);
  });

  it("parses every-style intervals", () => {
    expect(parseSchedule("every 30m")).toEqual({ kind: "interval", everyMs: 1_800_000 });
    expect(parseSchedule("every 2h")).toEqual({ kind: "interval", everyMs: 7_200_000 });
  });

  it("refuses to guess at an unparsable expression", () => {
    expect(parseSchedule("@daily").kind).toBe("unparsed");
    expect(parseSchedule("not a schedule").kind).toBe("unparsed");
    expect(parseSchedule("").kind).toBe("unparsed");
    expect(parseSchedule(null).kind).toBe("unparsed");
    // Out-of-range values must be rejected, not clamped.
    expect(parseSchedule("99 * * * *").kind).toBe("unparsed");
  });
});

describe("nextRuns", () => {
  it("produces the expected instants for a five-minute job", () => {
    const parsed = parseSchedule("*/5 * * * *");
    const from = new Date(2026, 0, 1, 10, 2, 30);
    const to = new Date(2026, 0, 1, 10, 16, 0);
    const runs = nextRuns(parsed, from, to);
    expect(runs.map((run) => run.getMinutes())).toEqual([5, 10, 15]);
  });

  it("returns nothing for an unparsed schedule", () => {
    const runs = nextRuns(parseSchedule("@yearly"), new Date(2026, 0, 1), new Date(2026, 11, 31));
    expect(runs).toEqual([]);
  });

  it("advances intervals from the next boundary", () => {
    const parsed = parseSchedule("every 1h");
    const from = new Date(2026, 0, 1, 10, 30, 0);
    const to = new Date(2026, 0, 1, 13, 30, 0);
    const runs = nextRuns(parsed, from, to);
    // 11:00, 12:00, 13:00 — the 14:00 boundary falls outside the window.
    expect(runs).toHaveLength(3);
    expect(runs[0].getHours()).toBe(11);
    expect(runs[0].getMinutes()).toBe(0);
  });

  it("respects a bounded limit", () => {
    const parsed = parseSchedule("* * * * *");
    const runs = nextRuns(parsed, new Date(2026, 0, 1), new Date(2026, 0, 2), 5);
    expect(runs).toHaveLength(5);
  });
});
