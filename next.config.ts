import type { NextConfig } from "next";
import type { Header } from "next/dist/lib/load-custom-routes";

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  experimental: {
    cpus: 1,
  },
  async headers(): Promise<Header[]> {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
