import { describe, expect, it } from "vitest";

import nextConfig from "../../../next.config";
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from "./security-headers";

describe("security headers", () => {
  it("forbids framing, plugins, base rewriting and cross-origin form posts", () => {
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("form-action 'self'");
  });

  it("sends the headers on every route", async () => {
    const rules = await nextConfig.headers!();
    expect(rules).toEqual([
      { source: "/:path*", headers: [...SECURITY_HEADERS] },
    ]);
    const names = SECURITY_HEADERS.map((header) => header.key);
    expect(names).toEqual(
      expect.arrayContaining([
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Strict-Transport-Security",
      ]),
    );
  });

  it("hides the framework banner", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
