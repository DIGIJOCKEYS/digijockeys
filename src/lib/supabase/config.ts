export type SupabasePublicConfig = {
  url: string;
  publishableKey: string;
};

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) return null;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error("Supabase public configuration is invalid.");
  }

  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(parsedUrl.hostname);
  if (
    !["https:", "http:"].includes(parsedUrl.protocol) ||
    (parsedUrl.protocol !== "https:" && !isLoopback) ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error("Supabase public configuration is invalid.");
  }

  return { url, publishableKey };
}
