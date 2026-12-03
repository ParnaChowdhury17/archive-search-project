import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the project root: a stray package-lock.json in the home folder
  // otherwise makes Turbopack treat the whole home folder as the workspace.
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Let the dev server be opened from other devices on the local network.
  allowedDevOrigins: ["192.168.0.30"],
  // The search library and model in public/ only change with a new folder
  // name or a redeploy, so browsers may keep them for a week.
  headers() {
    const week = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/transformers/:path*", headers: week },
      { source: "/models/:path*", headers: week },
    ];
  },
};

export default nextConfig;
