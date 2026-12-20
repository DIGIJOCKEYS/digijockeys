import type { NextConfig } from "next";

const supabaseHostname = (() => {
  try {
    const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return value ? new URL(value).hostname : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHostname
      ? [{ protocol: "https", hostname: supabaseHostname, pathname: "/storage/v1/object/public/site-media/**" }]
      : [],
  },
  poweredByHeader: false,
  // No other site may show these pages in a frame (clickjacking), and files are only read as their declared type.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
  cacheComponents: true,
  cacheLife: {
    // What the admin edits. Pages are ready right away; after 10 seconds the next visit fetches new content in the background.
    // Not the built-in "seconds": anything that expires within 5 minutes is left out of the ready-made page, so every visitor waits for the database.
    content: { stale: 30, revalidate: 10, expire: 86400 },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
