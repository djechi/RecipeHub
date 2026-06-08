import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  // Lighter dev builds — source maps are a major RAM cost in dev.
  productionBrowserSourceMaps: false,
};

export default nextConfig;