import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicConfig } from "./config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getSupabasePublicConfig", () => {
  it("returns null when public Supabase settings are absent", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    expect(getSupabasePublicConfig()).toBeNull();
  });

  it("returns the trimmed public URL and publishable key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", " https://project.supabase.co ");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", " public-key ");

    expect(getSupabasePublicConfig()).toEqual({
      url: "https://project.supabase.co",
      publishableKey: "public-key",
    });
  });

  it("allows HTTP only for loopback development", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-key");
    expect(getSupabasePublicConfig()?.url).toBe("http://localhost:54321");

    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://project.example");
    expect(() => getSupabasePublicConfig()).toThrow(
      "Supabase public configuration is invalid.",
    );
  });

  it("rejects credentials embedded in a project URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://user:pass@project.example");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-key");

    expect(() => getSupabasePublicConfig()).toThrow(
      "Supabase public configuration is invalid.",
    );
  });
});
