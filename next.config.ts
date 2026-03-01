import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'infinity.nla-fidelity.org',
      },
      {
        protocol: 'https',
        hostname: 'backend.infinity-lotto.com',
      },
    ],
  },
  // In Next.js 16, turbopack is a root-level property
  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },
  // Keep webpack for non-turbo fallback builds
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
};

export default nextConfig;
