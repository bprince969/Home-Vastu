import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Defaults to (all CPU cores on the host) - 1. On shared/VPS hosting
    // the container often sees the physical machine's full core count
    // rather than its actual tiny memory allocation, spawning far too many
    // build workers and getting OOM-killed. Cap it explicitly.
    cpus: 2,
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
