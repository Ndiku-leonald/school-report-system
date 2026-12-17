# Stage 18K — Final Security Review

Whole-application security review before release qualification. It covers
the repository at the Stage 18K branch (built on Stage 18J, PR #18, which is
built on PR #17). Nothing in a hosted environment was changed.

Evidence labels: **VERIFIED** (checked in source, migrations, tests, or a local
production build), **UNVERIFIED** (needs a hosted check), **OWNER** (needs an
owner action or decision).

## Verdict

No Critical or High finding is open in the code. One Medium finding (missing
browser security headers) was fixed in this stage. **Production launch remains
blocked by one owner action:** the database password and Supabase access token
exposed in an earlier conversation must be rotated (S-K1).

## Scope and method

| Area         | Method                                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Secrets      | Pattern scan of tracked files and full git history (JWTs, `sb_secret_`, `sbp_` tokens, Postgres URLs with passwords, private keys); scan of the 44 client JS chunks of a production build for server-only names; `server-only` guard check on every module that reads a secret |
| Database     | Static analysis of all 40 migrations: RLS coverage, `SECURITY DEFINER` `search_path`, grants to `anon`, dynamic SQL                                                                                                                                                            |
| Application  | Every route handler and its authorization path; Server Actions; redirect handling; HTML injection sinks; CSV export escaping; cookies                                                                                                                                          |
| Browser/HTTP | Response headers on a local `next start` production server; image optimizer behaviour                                                                                                                                                                                          |
| Dependencies | `npm audit`                                                                                                                                                                                                                                                                    |
| Prior stages | Findings from 18C–18J re-checked against the current code                                                                                                                                                                                                                      |

## Results

### Secrets — VERIFIED clean

- No credential pattern in any tracked file or anywhere in git history. Only
  `.env.example` (placeholders) is tracked.
- The production project ref appears in history only as an identifier, which is
  not a secret.
- No server-only name (`SUPABASE_SERVICE_ROLE_KEY`, signing/rate-limit secrets,
  `DATABASE_URL`, the admin client, `storage-admin`) appears in any client chunk.
- Every module that reads a secret imports `server-only`. The exceptions are
  `src/lib/auth/actions.ts` (a `"use server"` module, so the client only ever
  gets action references) and `src/lib/env/schema.ts` (it contains variable
  names and validation, not values).
- The build fails if any `NEXT_PUBLIC_*` variable looks privileged (PR #17
  widened that check to cover `*_DIRECT_*` names).

### Database — VERIFIED

- 51/51 `public` tables have RLS **enabled and forced** (Migration 06 loop,
  plus later per-table statements), and direct table privileges are revoked
  from `anon` and `authenticated`.
- All `SECURITY DEFINER` functions (out of 335) set a fixed `search_path`.
- 0 grants to `anon` in any migration; default privileges deny new functions.
- Dynamic SQL exists only in `calculate_grade_results`. It interpolates only
  internally generated temporary-table names through `format('%I')`, and passes
  every value through `USING` parameters. No injection path.
- Storage policies are reviewed in `docs/storage-production.md`.

### Application — VERIFIED

| Route                                                      | Authorization                                                                                                                    |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/reports/[id]/pdf`                                | `requireAnyPermission(REPORT_READ)` + `get_generated_report` RPC under RLS; UUID validated; `private, no-store`, `nosniff`       |
| `GET/POST /api/reports/[id]/artifact`                      | Descriptor/authorization RPCs as the user; checksum re-verified; access audited; 2 KB streamed body limit                        |
| `GET /api/analytics/export`                                | `requirePermission("ANALYTICS_VIEW")` + RPC; CSV cells quoted, with formula prefixes (`= + - @`) neutralised; filename sanitised |
| `/parent/api/session`, `/logout`, `/reports/[id]/artifact` | Hashed access codes, rate-limited HMAC; Origin-checked logout; parent session RPC per request                                    |
| `/auth/callback`, `/auth/confirm`                          | Reject any `next` parameter; redirect only to fixed paths on the validated app URL                                               |
| `/api/health`                                              | Public by design; returns no data                                                                                                |

- Redirects: the `next` parameter on login goes through `sanitizeNextPath`, which
  accepts same-origin paths only and rejects `//host` and `/\host` (unit tested).
- No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` in `src`;
  React escapes everything else.
- Cookies: `httpOnly`, `SameSite=Lax`, `Secure` in production.
- Server Actions use Next.js Origin checking. Each action re-checks permissions
  server-side, and every database write goes through RLS-checked RPCs.

### Browser and HTTP — fixed in 18K

**S-K2 (MEDIUM) — no security headers.** Any site could frame the app
(clickjacking on marks entry and report approval), and no HSTS, Referrer, or
Permissions policy was sent. Stage 18D had deliberately left this to 18K.

Fix: `src/lib/http/security-headers.ts`, applied to every route by
`next.config.ts`, plus `poweredByHeader: false`. Verified on a local
production server:

```
Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Strict-Transport-Security: max-age=63072000
```

There is no `X-Powered-By` header. `/_next/image` returns 400 for a Supabase
signed URL, which confirms the 18J-1 fix.

HSTS leaves out `includeSubDomains` and `preload` until the production domain
is chosen. Adding them is a Stage 18M decision.

### Dependencies — VERIFIED

`npm audit`: 0 vulnerabilities. Next.js is on 16.5.3, upgraded in PR #17 for
critical advisories.

## Findings register

| ID      | Severity    | Finding                                                                                                                                                                                          | Status                                                                                      |
| ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| S-K1    | **BLOCKER** | Database password and Supabase access token were exposed in an earlier conversation                                                                                                              | **OWNER** — rotate both in the Supabase dashboard before launch; never paste them into chat |
| S-K2    | MEDIUM      | No browser security headers                                                                                                                                                                      | FIXED (18K)                                                                                 |
| 18J-1   | MEDIUM      | Private photos cached by the public image optimizer                                                                                                                                              | FIXED (18J)                                                                                 |
| 18J-2   | MEDIUM      | Camera/GPS metadata kept in student photos                                                                                                                                                       | FIXED (18J)                                                                                 |
| PR17    | MEDIUM      | Request-size check trusted `Content-Length`; critical Next/undici advisories                                                                                                                     | FIXED (PR #17)                                                                              |
| S-K3    | LOW         | CSP does not restrict `script-src`/`connect-src`. That needs per-request nonces, which force dynamic rendering, and e2e runs on the dev server, so a strict CSP could break production unnoticed | ACCEPTED — post-launch hardening; mitigated by no HTML sinks and React escaping             |
| S-K4    | LOW         | Staff MFA not enforced                                                                                                                                                                           | OWNER — Supabase Auth setting (Stage 18M); see `docs/authentication-production.md`          |
| S-K5    | LOW         | Leaked-password protection and CAPTCHA availability depend on plan                                                                                                                               | OWNER/UNVERIFIED — Stage 18M                                                                |
| 18J-3   | LOW         | Possible orphan photo objects                                                                                                                                                                    | ACCEPTED — reconciliation query in `docs/storage-production.md`                             |
| 18J-4/5 | INFO        | Report PDF retention; Storage bytes not included in DB backups                                                                                                                                   | DEFERRED — school decision; `docs/disaster-recovery.md`                                     |

## Not verified here (needs hosted environment)

- Headers as served by Vercel's edge, which adds its own HSTS on `*.vercel.app`.
- Supabase Auth settings: redirect allow-list, OTP expiry, rate limits, MFA.
- Production Storage bucket state (0 buckets until the Stage 18M migration run).
- Database integration and e2e suites. Hosted Quality CI is the source of truth,
  because Docker is not available on the review machine.

## Freeze statement

Migrations 39 and 40 are unchanged and Migration 41 is absent. No production
database, Storage, Auth, Vercel, or paid setting was touched.
