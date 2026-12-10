// Henter typen for Next.js-konfigurationen
import type { NextConfig } from "next";

// Konfigurationen for hele appen
const nextConfig: NextConfig = {
  // "standalone" laver en lille, selvstændig server-mappe, så Docker-imaget bliver småt
  output: "standalone",
  // Postgres-klienten skal køre som almindelig Node-pakke og ikke pakkes sammen af Next.js
  serverExternalPackages: ["pg"],
};

// Gør konfigurationen synlig for Next.js
export default nextConfig;
