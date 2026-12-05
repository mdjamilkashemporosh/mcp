import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Both lockfiles (repo root and frontend) would otherwise make Next infer
  // the repo root as the workspace root. Pin it to this package.
  outputFileTracingRoot: process.cwd(),
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
