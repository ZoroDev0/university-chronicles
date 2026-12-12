import fs from "fs";
import path from "path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// Single source of truth for local development: the repository-root .env.
// (apps/web/.env.local still works and takes precedence.)
loadEnvConfig(path.resolve(__dirname, "../.."));

// The browser only ever talks to this Next.js server. Every /api/* request is
// proxied to the FastAPI service, so the HTTP-only session cookie is first-party
// and no CORS or third-party-cookie configuration is needed in production.
// On Railway, point this at the API's private domain, e.g. http://lawloop-api.railway.internal:8000
const API_INTERNAL_URL = (process.env.API_INTERNAL_URL || "http://localhost:8000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: process.env.NEXT_OUTPUT_STANDALONE === "true" ? "standalone" : undefined,
  // Lets a verification build run while `next dev` owns .next (e.g. NEXT_DIST_DIR=.next-build).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Keep the dev-only badge away from the sidebar account menu (bottom-left).
  devIndicators: { position: "bottom-right" },
  reactStrictMode: true,
  poweredByHeader: false,
  // Force a single bundled @tanstack/react-query instance across server/client chunks
  // (prevents Linux/Docker ESM+CJS dual-package hazard where QueryClientContext splits).
  transpilePackages: ["@tanstack/react-query"],
  experimental: {
    // Grounded answers and document processing can legitimately take longer than the 30s default.
    proxyTimeout: 180_000,
  },
  webpack(config) {
    config.resolve = config.resolve || {};
    const reactQueryEntry = fs.realpathSync(
      path.resolve(__dirname, "node_modules/@tanstack/react-query/build/modern/index.js")
    );
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@tanstack/react-query": reactQueryEntry,
    };
    // See scripts/pdfjs-rename-loader.cjs: fixes pdf.js crashing under `next dev`.
    config.module.rules.push({
      test: /[\\/]pdfjs-dist[\\/](legacy[\\/])?build[\\/]pdf(\.min)?\.mjs$/,
      use: [{ loader: path.resolve(__dirname, "scripts/pdfjs-rename-loader.cjs") }],
    });
    return config;
  },
  async redirects() {
    return [
      { source: "/app/assistant", destination: "/app/chat", permanent: false },
    ];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_INTERNAL_URL}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
