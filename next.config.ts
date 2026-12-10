// Type for the Next.js configuration
import type { NextConfig } from "next";

// Configuration for the whole app
const nextConfig: NextConfig = {
  // "standalone" produces a small, self-contained server folder, which keeps the Docker image small
  output: "standalone",
  // The Postgres client must run as a regular Node package and not be bundled by Next.js
  serverExternalPackages: ["pg"],
};

// Expose the configuration to Next.js
export default nextConfig;
