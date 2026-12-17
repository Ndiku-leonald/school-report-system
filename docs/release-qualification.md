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
| Migration count   | 40                 | 40                                         |
| Migration 39 blob | `757b6650…3339`    | `757b6650d0bea38b388480cda19c5d789fc23339` |
| Migration 40 blob | `4be48719…f807558` | `4be48719d4d0ee0316dca80ff99bcce64f807558` |
| Migration 41      | Absent             | Absent                                     |

No schema change was needed by 18I–18K.

## Release gate

The release is **qualified** when every row of the Hosted Quality table shows
SUCCESS. The release is **launchable** only after the owner gates below. The
code cannot satisfy these; each needs the owner's own action or approval.

| Gate                    | Owner action                                                                                                                                                                               | Status         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| G1 Credential rotation  | Rotate the Supabase database password and revoke the exposed access token (Supabase Dashboard → Database settings / Account → Access tokens)                                               | OPEN — blocker |
| G2 Vercel project       | Approve creating `school-report-system` in team **leo's projects** (`team_R71kVUr1Hm2iOTG89vTR9j9A`, verified; no project exists yet) with production auto-deploy off and Preview disabled | OPEN           |
| G3 Environment values   | Enter production secrets in Vercel yourself (`docs/production-environment.md`); never in chat or git                                                                                       | OPEN           |
| G4 Production migration | Approve the Stage 18E runbook (`docs/production-migration.md` §14) against `fpixtedanpbmjnmzrumo` only                                                                                     | OPEN           |
| G5 Auth settings        | Site URL/redirect allow-list for the final domain; SMTP (Supabase's built-in mail is rate-limited); MFA/CAPTCHA decisions                                                                  | OPEN           |
| G6 Backups              | Choose the destination for off-site database and Storage backups (`docs/disaster-recovery.md`)                                                                                             | OPEN           |
| G7 Domain               | Use the free `*.vercel.app` address or a school domain                                                                                                                                     | OPEN           |
| G8 First administrator  | Approve creating the first real staff account                                                                                                                                              | OPEN           |

None of these costs money on the current Free/Hobby plans unless the owner
chooses a paid option (custom SMTP, domain, backup storage).
