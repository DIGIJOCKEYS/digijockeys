import { beforeEach, describe, expect, it, vi } from "vitest";

const { createSupabaseServerClientMock } = vi.hoisted(() => ({
  createSupabaseServerClientMock: vi.fn(),
}));

vi.mock("./server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
}));

import { getSupabaseAuthenticatedUser } from "./auth";

describe("getSupabaseAuthenticatedUser", () => {
  beforeEach(() => {
    createSupabaseServerClientMock.mockReset();
  });

  it("returns null when Supabase is unconfigured", async () => {
    createSupabaseServerClientMock.mockResolvedValue(null);

    expect(await getSupabaseAuthenticatedUser()).toBeNull();
  });

  it("returns only a user returned by the server Auth client", async () => {
    const user = { id: "user-123" };
    createSupabaseServerClientMock.mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }) },
    });

    expect(await getSupabaseAuthenticatedUser()).toBe(user);
  });

  it("returns null when Auth cannot verify a user", async () => {
    createSupabaseServerClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error() }),
      },
    });

    expect(await getSupabaseAuthenticatedUser()).toBeNull();
  });

  it("fails closed when the Auth request throws", async () => {
    createSupabaseServerClientMock.mockResolvedValue({
      auth: { getUser: vi.fn().mockRejectedValue(new Error("private auth error")) },
    });

    expect(await getSupabaseAuthenticatedUser()).toBeNull();
  });
});
