import { beforeEach, describe, expect, it, vi } from "vitest";

const { createServerClientMock, cookiesMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(),
  cookiesMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));

import { createSupabaseServerClient } from "./server";

describe("createSupabaseServerClient", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  });

  it("does not access cookies when Supabase is unconfigured", async () => {
    expect(await createSupabaseServerClient()).toBeNull();
    expect(cookiesMock).not.toHaveBeenCalled();
    expect(createServerClientMock).not.toHaveBeenCalled();
  });

  it("uses request cookies and safely writes refreshed session cookies", async () => {
    const cookieStore = {
      getAll: vi.fn(() => [{ name: "sb-session", value: "before-refresh" }]),
      set: vi.fn(),
    };
    const serverClient = { auth: {} };
    cookiesMock.mockResolvedValue(cookieStore);
    createServerClientMock.mockReturnValue(serverClient);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");

    expect(await createSupabaseServerClient()).toBe(serverClient);

    const [url, key, options] = createServerClientMock.mock.calls[0];
    expect([url, key]).toEqual([
      "https://project.supabase.co",
      "publishable-key",
    ]);
    expect(options.cookies.getAll()).toEqual([
      { name: "sb-session", value: "before-refresh" },
    ]);
    options.cookies.setAll([
      { name: "sb-session", value: "after-refresh", options: { httpOnly: true } },
    ]);
    expect(cookieStore.set).toHaveBeenCalledWith("sb-session", "after-refresh", {
      httpOnly: true,
    });
  });
});
