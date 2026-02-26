
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
      {
        protocol: 'https',
        hostname: 'staging-backend.lemniscatehub.com',
      },
    ],
  },
  webpack(config) {
    // Configure SVG imports to be treated as React components
    config.module.rules.push({
      test: /\.svg$/i,
      use: ['@svgr/webpack'],
    });

    return config;
  },
};

export default nextConfig;
