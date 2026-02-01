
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
    ],
  },
};

export default nextConfig;
