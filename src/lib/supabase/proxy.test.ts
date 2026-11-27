import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createServerClientMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

import { updateSupabaseSession } from "./proxy";

describe("updateSupabaseSession", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  });

  it("passes through when Supabase is not configured", async () => {
    const response = await updateSupabaseSession(
      new NextRequest("https://dashboard.example/"),
    );

    expect(response.status).toBe(200);
    expect(createServerClientMock).not.toHaveBeenCalled();
  });

  it("verifies claims and returns refreshed cookies with cache headers", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
    const request = new NextRequest("https://dashboard.example/");
    const getClaims = vi.fn(async () => {
      const options = createServerClientMock.mock.calls[0][2];
      options.cookies.setAll(
        [{ name: "sb-session", value: "refreshed", options: { httpOnly: true } }],
        { "cache-control": "private, no-store", pragma: "no-cache" },
      );
      return { data: { claims: { sub: "user-123" } }, error: null };
    });
    createServerClientMock.mockReturnValue({ auth: { getClaims } });

    const response = await updateSupabaseSession(request);

    expect(getClaims).toHaveBeenCalledOnce();
    expect(request.cookies.get("sb-session")?.value).toBe("refreshed");
    expect(response.cookies.get("sb-session")?.value).toBe("refreshed");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("pragma")).toBe("no-cache");
  });

  it("keeps the dashboard available when claims refresh fails", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
    createServerClientMock.mockReturnValue({
      auth: { getClaims: vi.fn().mockRejectedValue(new Error("private auth error")) },
    });

    const response = await updateSupabaseSession(
      new NextRequest("https://dashboard.example/"),
    );

    expect(response.status).toBe(200);
  });
});
