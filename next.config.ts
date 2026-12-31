import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async redirects() {
    // The first address of the OPI case study. It was public, so it leads on for good.
    return [{ source: "/projects/onexa-personalized-intelligence", destination: "/projects/opi", permanent: true }];
  },
  experimental: {
    agentFeedback: true,
  },
};

export default nextConfig;
