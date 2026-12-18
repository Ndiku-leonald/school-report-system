# Stage 18L — Release Qualification

The regression and release gate for the first production release of the
St. Gerard's Academy report system. Release candidate: `main` after PRs #17,
#18 and #19 merge, in that order.

## Release contents since the last qualified `main` (`6a98d93`, PR #16)

| PR  | Content                                                                                                                                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #17 | Review fixes: streamed body limits, parent logout on alias origins, wider privileged-env check; Next.js 16.3.3 → 16.5.3 and `npm audit fix` (critical advisories); date-relative test fixtures; Poppler fallback in CI; dev indicator disabled for browser tests |
| #18 | Stage 18J storage hardening: photo metadata stripping, no image-optimizer proxying of private photos                                                                                                                                                             |
| #19 | Stage 18K security headers and final security review                                                                                                                                                                                                             |

## Regression suite

Hosted Quality (`.github/workflows/quality.yml`) is the qualification
authority. It runs on every push, in two jobs.

| Job        | Coverage                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `validate` | Whitespace, `npm audit --audit-level=critical`, Prettier, ESLint, `tsc`, 41 unit/component test files, PDF renderer and visual regression (Poppler), production build, traced font check, e2e smoke                                                                                                                                                        |
| `database` | Local Supabase rebuilt from all 40 migrations + seed; schema lint; 25 pgTAP files (RLS, constraints, workflows, analytics, promotion); 21 integration suites, including deterministic concurrency tests for publication, the parent portal and promotion; generated-type drift check; 15 Playwright browser suites covering every staff and parent journey |

Local results on the Stage 18K head (Windows; Docker unavailable, so the
`database` job is not reproducible locally):

| Check                            | Result                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm test`                       | 43 files, 214 tests passed                                                                     |
| ESLint, `tsc --noEmit`, Prettier | Pass                                                                                           |
| Production build                 | Pass                                                                                           |
| Header check on `next start`     | All six security headers present; `X-Powered-By` absent; image optimizer refuses Supabase URLs |
| `npm audit`                      | 0 vulnerabilities                                                                              |

## Hosted Quality evidence

Each PR must show `validate: SUCCESS` and `database: SUCCESS` on its **final
head commit** before it merges.

| PR  | Final head | validate | database |
| --- | ---------- | -------- | -------- |
| #17 | `219f62f`  | PENDING  | PENDING  |
| #18 | `6a49a44`  | PENDING  | PENDING  |
| #19 | `7401509`  | PENDING  | PENDING  |

The previous #17 head (`ac0a5b5`) passed `validate` and failed `database` on
one browser test. Next 16.5's dev-only `role="status"` indicator made
`getByRole('status')` ambiguous. `219f62f` turns off dev indicators. A
duplicate-key error on the retry was a side effect of the first attempt having
already created the record.

## Regression risks reviewed

| Change                | Risk                                     | Coverage                                                                                                           |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Next.js minor upgrade | Routing, Server Actions, proxy behaviour | Full unit, integration and browser suites; production build                                                        |
| Photo re-encoding     | Upload rejects valid photos; orientation | 5 sanitizer unit tests; student-management browser suite uploads a photo                                           |
| `unoptimized` photo   | Photo fails to display                   | Student-management browser suite                                                                                   |
| Security headers      | Framing/forms/redirects blocked          | No iframes or cross-origin form targets exist; auth redirects are same-origin; browser suites run with the headers |
| Fixture time-shift    | Tests depend on the run date             | `tests/fixture-dates.test.ts`; every fixture date is relative to the run date                                      |

## Database freeze

| Item              | Expected           | Observed                                   |
| ----------------- | ------------------ | ------------------------------------------ |
| Migration count   | 43                 | 43 (all applied in production)             |
| Migration 39 blob | `757b6650…3339`    | `757b6650d0bea38b388480cda19c5d789fc23339` |
| Migration 40 blob | `4be48719…f807558` | `4be48719d4d0ee0316dca80ff99bcce64f807558` |
| Migration 41      | Owner-approved fix | `20261217000000_41_…execute_privilege.sql` |
| Migration 42      | Owner-approved fix | `20261217020000_42_…update_privilege.sql`  |
| Migration 43      | Owner-approved fix | `20261218000000_43_…lock_order.sql`        |

No schema change was needed by 18I–18K.

## Release gate

The release is **qualified** when every row of the Hosted Quality table shows
SUCCESS. The release is **launchable** only after the owner gates below. The
code cannot satisfy these; each needs the owner's own action or approval.

| Gate                    | Owner action                                                                                                                                                                                                                                                                                                                                            | Status                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| G1 Credential rotation  | Rotate the Supabase database password and revoke the exposed access token (Supabase Dashboard → Database settings / Account → Access tokens)                                                                                                                                                                                                            | OPEN — blocker             |
| G2 Vercel project       | Project `school-report-system` (`prj_zBDT66FTEh25Bo0D8wdX7r3sj5gH`) created in **leo's projects**; Ignored Build Step stops all builds. **To fix:** production branch is `fix/stage-18-review-findings` (must be `main`); Node 26.x (CI uses 24.x); Preview deployments not disabled                                                                    | PARTIAL                    |
| G3 Environment values   | Owner reports values entered. Not readable by the review connector (403); the production build's environment validation will confirm them on first deploy                                                                                                                                                                                               | ENTERED — verify at deploy |
| G4 Production migration | Applied 2026-12-17 by the owner via `supabase db push` to `fpixtedanpbmjnmzrumo` (link file verified). Verified: migrations 01–40 recorded; 51/51 tables RLS enabled and forced; SELECT-only grants to `authenticated`; no definer without `search_path`; both buckets private with expected limits; 4 photo policies; 0 users/schools/students/objects | DONE                       |
| G5 Auth settings        | **Public sign-up is ON in production** (`disable_signup: false`); must be off. Site URL/redirects for `https://school-report-system-ten.vercel.app`, SMTP, MFA still to configure; CAPTCHA stays off (not implemented in the app)                                                                                                                       | OPEN                       |
| G6 Backups              | Destination decided: Cloudflare R2 (encrypted before upload). Backup job not yet set up                                                                                                                                                                                                                                                                 | DECIDED                    |
| G7 Domain               | `https://school-report-system-ten.vercel.app` (free Vercel address) for launch                                                                                                                                                                                                                                                                          | DECIDED                    |
| G8 First administrator  | Approve creating the first real staff account                                                                                                                                                                                                                                                                                                           | OPEN                       |

### Production database findings (2026-12-17)

- **S-L1 (LOW):** Migration 40 drops and recreates
  `public.list_promotion_recommendations` without revoking the default
  `PUBLIC` execute grant, so `anon` can call it (Supabase security advisor).
  Verified harmless: an anonymous call raises `PROMOTION_FORBIDDEN` from
  `internal.require_promotion_reader()`, so no data is returned. Fix is a
  one-statement Migration 41 (`revoke all ... from public, anon; grant execute
... to authenticated`) plus a pgTAP check. Owner approved on 2026-12-17; implemented as Migration 41 with
  `supabase/tests/database/function_execute_privileges.test.sql`, which also
  guards the whole public schema against anon/PUBLIC execute. Applied to
  production with the next `supabase db push`.
- **S-L2 (LOW):** the Settings page saves the school profile with the
  service role, but Migration 08 granted it `SELECT` only on
  `public.schools`. Production already allowed the update (its grants are
  broader than the migrations), so a database rebuilt from migrations would
  reject the save. Owner approved on 2026-12-17; fixed by Migration 42, a
  column-level `UPDATE (name, address, phone, email)` grant, with
  `supabase/tests/database/school_profile_privileges.test.sql`. Applied to production and verified.
- **S-L3 (LOW):** a parent login and a guardian report-access change for the
  same student deadlocked: the login locked guardian rows and then the student
  row, while the guardian update locks the student row first. Postgres
  cancelled one side after 1 second and the call was retried, so data stayed
  correct, but the parent-portal race test failed intermittently in CI. Owner
  approved on 2026-12-18; fixed by Migration 43, which makes
  `verify_parent_access` lock the student row before the guardian rows. Locally
  the race suite went from 15 deadlocks in 15 runs to 0 in 15.
- Advisor warnings for 152 `authenticated`-executable SECURITY DEFINER
  functions are by design (RPC architecture with in-function authorization).
  INFO-level unindexed foreign keys (85) and unused indexes (82) are
  acceptable at school scale.

None of these costs money on the current Free/Hobby plans unless the owner
chooses a paid option (custom SMTP, domain, backup storage).
