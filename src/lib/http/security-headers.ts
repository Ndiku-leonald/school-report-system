/**
 * Site-wide browser security headers (Stage 18K).
 *
 * The Content-Security-Policy is deliberately limited to directives that cannot
 * break rendering: it forbids framing (clickjacking on marks entry and report
 * approval), plugin content, <base> rewriting, and form posts to other origins.
 * A script/connect-src policy needs per-request nonces and is tracked as a
 * post-launch hardening item in docs/final-security-review.md.
 */
export const CONTENT_SECURITY_POLICY = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export const SECURITY_HEADERS: readonly { key: string; value: string }[] = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // No includeSubDomains/preload until the production domain is decided.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];
