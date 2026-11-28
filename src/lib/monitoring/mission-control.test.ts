import { describe, expect, it } from "vitest";

import {
  parseFolders,
  parseLogs,
  parseMemory,
  parseSchedules,
  parseSessions,
  parseTasks,
  parseUsage,
} from "./mission-control";

/**
 * The collector's payloads are plain JSON with no schema on the way in, so these
 * tests exist to prove a malformed or partial row degrades to a null field for
 * that one block instead of throwing and taking a page down.
 */

describe("parseTasks", () => {
  it("parses a well-formed payload", () => {
    const parsed = parseTasks({
      tasks: [
        {
          id: "t1",
          title: "Ship it",
          status: "running",
          assignee: "default",
          runs: { "1": 2, bad: "x" },
        },
      ],
      counts: { running: 1 },
      total: 1,
    });
    expect(parsed?.tasks[0]).toMatchObject({ id: "t1", title: "Ship it", status: "running" });
    // Non-numeric run counters are dropped rather than becoming NaN.
    expect(parsed?.tasks[0].runs).toEqual({ "1": 2 });
  });

  it("returns null for a non-object payload", () => {
    expect(parseTasks(null)).toBeNull();
    expect(parseTasks("nope")).toBeNull();
    expect(parseTasks([])).toBeNull();
  });

  it("tolerates missing fields", () => {
    const parsed = parseTasks({ tasks: [{ id: "t1" }] });
    expect(parsed?.tasks[0].title).toBe("(untitled)");
    expect(parsed?.tasks[0].status).toBe("unknown");
  });
});

describe("parseSessions", () => {
  it("counts open sessions when the payload omits the field", () => {
    const parsed = parseSessions({
      sessions: [{ id: "a", open: true }, { id: "b", open: false }],
    });
    expect(parsed?.openSessions).toBe(1);
  });

  it("carries the profile name used to group sessions per agent", () => {
    const parsed = parseSessions({
      sessions: [
        { id: "a", profile_name: "default" },
        { id: "b", profile_name: "marketing-manager" },
        { id: "c" },
      ],
    });
    // Grouping by `source` would collapse these into one bucket; the profile is
    // the identity an agent is actually keyed by.
    expect(parsed?.sessions.map((session) => session.profileName)).toEqual([
      "default",
      "marketing-manager",
      null,
    ]);
  });

  it("keeps null token figures as null, not zero", () => {
    const parsed = parseSessions({ sessions: [{ id: "a" }] });
    expect(parsed?.sessions[0].inputTokens).toBeNull();
  });
});

describe("parseUsage", () => {
  it("does not claim a cost when the payload has none", () => {
    const parsed = parseUsage({ models: [], totals: { sessions: 2 }, cost_priced: false });
    expect(parsed?.costPriced).toBe(false);
    expect(parsed?.totals.actualCostUsd).toBeNull();
  });

  it("marks cost as priced only when the collector says so", () => {
    const parsed = parseUsage({ models: [], totals: {}, cost_priced: true });
    expect(parsed?.costPriced).toBe(true);
  });
});

describe("parseMemory and parseFolders", () => {
  it("sums file sizes when the payload omits the total", () => {
    const parsed = parseMemory({ files: [{ name: "MEMORY.md", size_bytes: 10 }, { name: "USER.md", size_bytes: 5 }] });
    expect(parsed?.totalBytes).toBe(15);
  });

  it("preserves a truncated marker", () => {
    const parsed = parseMemory({ files: [{ name: "MEMORY.md", size_bytes: 10, truncated: true }] });
    expect(parsed?.files[0].truncated).toBe(true);
  });

  it("parses folder entries with null sizes", () => {
    const parsed = parseFolders({
      groups: [{ name: "skills", path: "/home/u/.hermes/skills", entries: [{ name: "a", kind: "dir" }] }],
    });
    expect(parsed?.groups[0].entries[0].sizeBytes).toBeNull();
  });
});

describe("parseLogs and parseSchedules", () => {
  it("drops non-string log lines", () => {
    const parsed = parseLogs({ files: [{ name: "agent.log", lines: ["ok", 42, null] }] });
    expect(parsed?.files[0].lines).toEqual(["ok"]);
  });

  it("skips jobs with no id", () => {
    const parsed = parseSchedules({ jobs: [{ name: "no id" }, { job_id: "j1", enabled: false }] });
    expect(parsed?.jobs).toHaveLength(1);
    expect(parsed?.jobs[0]).toMatchObject({ jobId: "j1", enabled: false });
  });

  it("keeps a missing enabled flag unknown instead of assuming enabled", () => {
    // `enabled !== false` used to promote a missing flag to true, and the
    // calendar then drew future runs for a job whose state was never reported.
    const parsed = parseSchedules({ jobs: [{ job_id: "j1" }] });
    expect(parsed?.jobs[0].enabled).toBeNull();
  });

  it("keeps an explicit enabled flag as reported", () => {
    const parsed = parseSchedules({
      jobs: [{ job_id: "j1", enabled: true }, { job_id: "j2", enabled: false }],
    });
    expect(parsed?.jobs.map((job) => job.enabled)).toEqual([true, false]);
  });
});
