import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Local development
      { protocol: "http", hostname: "localhost", port: "8000" },
      // Production on Render
      { protocol: "https", hostname: "*.onrender.com" },
      // Allow any HTTPS origin (tighten in production if needed)
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
