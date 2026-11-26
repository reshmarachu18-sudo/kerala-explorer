import type { NextConfig } from "next";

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