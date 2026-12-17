import type { NextConfig } from "next";

import {
  assertNoPrivilegedPublicEnvironmentVariables,
  parsePublicEnvironment,
} from "./src/lib/env/schema";
import { SECURITY_HEADERS } from "./src/lib/http/security-headers";

const isProductionBuild = process.env.NODE_ENV === "production";

if (isProductionBuild) {
  assertNoPrivilegedPublicEnvironmentVariables(process.env);
}

if (isProductionBuild) {
  // Fail the production build on missing or unsafe public configuration.
  parsePublicEnvironment(process.env, { mode: "production" });
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [...SECURITY_HEADERS] }];
  },
  // Next 16.5 renders a role="status" dev indicator that collides with the
  // application's own status regions in browser tests. Dev-only; no effect
  // on production builds.
  devIndicators: false,
  outputFileTracingIncludes: {
    "/api/reports/[reportId]/pdf": [
      "./assets/fonts/report-noto-sans-400.ttf",
      "./assets/fonts/report-noto-sans-700.ttf",
    ],
  },
  experimental: {
    serverActions: {
      // Permit the application to receive a 5 MiB candidate and reject it
      // itself after type, size, and signature validation.
      bodySizeLimit: "6mb",
    },
  },
  // No remote image patterns: private Storage objects (student photos) must
  // never pass through the public, cached /_next/image optimizer, which would
  // outlive their short-lived signed URLs. Such images render `unoptimized`.
};

export default nextConfig;
