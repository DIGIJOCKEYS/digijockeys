import { describe, expect, it } from "vitest";

// The redirect guard is duplicated as a pure helper so it can be tested without
// booting a Next server action. Keep both copies in sync.
function resolveNext(value: unknown): string {
  if (typeof value !== "string") return "/overview";
  if (!value.startsWith("/")) return "/overview";
  if (value.startsWith("//")) return "/overview";
  if (value.includes("\\") || value.includes("://")) return "/overview";
  return value;
}

describe("post-login redirect guard", () => {
  it("keeps a same-origin path", () => {
    expect(resolveNext("/overview")).toBe("/overview");
    expect(resolveNext("/agents?tab=active")).toBe("/agents?tab=active");
  });

  it("refuses protocol-relative and absolute URLs", () => {
    expect(resolveNext("//evil.example")).toBe("/overview");
    expect(resolveNext("https://evil.example")).toBe("/overview");
    expect(resolveNext("javascript:alert(1)")).toBe("/overview");
  });

  it("refuses backslash tricks and missing values", () => {
    expect(resolveNext("/\\evil.example")).toBe("/overview");
    expect(resolveNext(null)).toBe("/overview");
    expect(resolveNext(undefined)).toBe("/overview");
    expect(resolveNext(42)).toBe("/overview");
  });
});
