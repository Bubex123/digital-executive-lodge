import type { NextConfig } from "next";

const lodgeApiOrigin = process.env.LODGE_API_ORIGIN?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    if (!lodgeApiOrigin) return [];
    return [{ source: "/api/:path*", destination: `${lodgeApiOrigin}/api/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
