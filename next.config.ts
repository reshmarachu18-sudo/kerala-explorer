import type { NextConfig } from "next";

const trustedSupabaseStoragePattern = {
  protocol: "https" as const,
  hostname: "ierftlddyazysaladzub.supabase.co",
  pathname: "/storage/v1/object/public/kerala-explorer-media/**",
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const mediaRemotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = (() => {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    trustedSupabaseStoragePattern,
  ];
  if (!apiBaseUrl) return patterns;
  try {
    const parsed = new URL(apiBaseUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return patterns;
    }
    patterns.push({
      protocol: parsed.protocol.replace(":", "") as "http" | "https",
      hostname: parsed.hostname,
      ...(parsed.port ? { port: parsed.port } : {}),
      pathname: "/media/**",
    });
    return patterns;
  } catch {
    return patterns;
  }
})();

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.1.9",
    "192.168.1.25",
    "localhost:3000",
    "127.0.0.1:3000",
    "192.168.1.9:3000",
    "192.168.1.25:3000",
    "localhost:3001",
    "127.0.0.1:3001",
    "192.168.1.9:3001",
    "192.168.1.25:3001",
  ],

  experimental: {
    agentFeedback: true,
  },

  cacheComponents: true,
  partialPrefetching: true,

  images: {
    remotePatterns: mediaRemotePatterns,
  },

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