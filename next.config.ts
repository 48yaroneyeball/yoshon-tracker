import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/*": ["./data/**/*"],
    "/api/**": ["./data/**/*"],
  },
};

export default nextConfig;
