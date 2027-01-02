import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          { type: "host", value: "onexa1.com" },
          { type: "header", key: "cf-visitor", value: '.*"scheme"\\s*:\\s*"http".*' },
        ],
        destination: "https://onexa1.com/:path*",
        permanent: true,
      },
      // The first address of the OPI case study. It was public, so it leads on for good.
      { source: "/projects/onexa-personalized-intelligence", destination: "/projects/opi", permanent: true },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
};

export default nextConfig;
