import { beforeEach, describe, expect, it, vi } from "vitest";

const { createBrowserClientMock } = vi.hoisted(() => ({
  createBrowserClientMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: createBrowserClientMock,
}));

import { createSupabaseBrowserClient } from "./client";

describe("createSupabaseBrowserClient", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  });

  it("does not create a client while the dashboard is unconfigured", () => {
    expect(createSupabaseBrowserClient()).toBeNull();
    expect(createBrowserClientMock).not.toHaveBeenCalled();
  });

  it("initializes only with the public project URL and publishable key", () => {
    const browserClient = { auth: {} };
    createBrowserClientMock.mockReturnValue(browserClient);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");

    expect(createSupabaseBrowserClient()).toBe(browserClient);
    expect(createBrowserClientMock).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "publishable-key",
    );
    expect(createBrowserClientMock.mock.calls[0]).toHaveLength(2);
  });
});
