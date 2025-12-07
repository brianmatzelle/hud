import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable server actions for camera handling
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb", // Allow larger payloads for image frames
    },
  },
};

export default nextConfig;

