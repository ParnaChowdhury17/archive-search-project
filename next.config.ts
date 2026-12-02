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
};

export default nextConfig;
