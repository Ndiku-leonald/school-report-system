# Stage 18N — Production Operations Handover

One-page operating guide for whoever runs the St. Gerard's Academy report
system after launch. Detailed procedures live in the linked stage documents;
this page says what exists, where, and what to do.

## System at a glance

| Part                         | Where                                                                                | Plan         |
| ---------------------------- | ------------------------------------------------------------------------------------ | ------------ |
| Web application (Next.js 16) | Vercel, team **leo's projects**, project `school-report-system` (created at gate G2) | Hobby (free) |
| Database, Auth, Storage      | Supabase project `fpixtedanpbmjnmzrumo` (Frankfurt)                                  | Free         |
| Source and CI                | GitHub `Ndiku-leonald/school-report-system`, Hosted Quality workflow                 | Free         |

**Never** point this system at the ALPHA-FI Supabase project
(`fnyqjiyhlrktxogyvaea`).

## Launch sequence

Launch only after `docs/release-qualification.md` shows every PR green and the
owner has cleared gates G1–G8:

1. Rotate the exposed database password and access token (G1).
2. Create the Vercel project and connect the GitHub repo, with production
   auto-deploy off and Preview disabled (G2). Enter environment values yourself
   from `docs/production-environment.md` (G3).
3. Take a pre-migration checkpoint and apply migrations by the Stage 18E runbook
   (`docs/production-migration.md` §14) (G4).
4. Configure Auth: Site URL, redirect allow-list, SMTP, MFA/CAPTCHA
   (`docs/authentication-production.md`) (G5).
5. Deploy `main` to production once. Run the smoke checks below.
6. Create the first administrator (`docs/staff-provisioning.md`) (G8).
7. Schedule backups (`docs/disaster-recovery.md` §4–6) (G6).
8. Only then turn on production auto-deploy from `main`.

## Post-deploy smoke checks (synthetic data only)

- `GET /api/health` returns 200.
- Response headers include `Content-Security-Policy` and `X-Frame-Options: DENY`.
- Staff login, logout, and password recovery email.
- Storage checklist in `docs/storage-production.md` (activation steps 1–5).
- Parent portal login and report download with a synthetic parent code.
- Delete synthetic records afterwards. Never use real student data for testing.

## How updates ship

1. Change on a branch and open a PR.
2. Hosted Quality must pass both `validate` and `database`.
3. Merge to `main`. Vercel builds and deploys automatically once auto-deploy is
   enabled.
4. Database changes are new migrations only. Never edit an applied migration,
   and never run `supabase db push` without a checkpoint and the Stage 18E
   runbook.

## Routine operations

| Task                                                                      | Frequency                              | Reference                                |
| ------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------- |
| Check Vercel runtime errors and Supabase logs                             | Weekly, and during report season daily | `docs/monitoring-operations.md` §14–19   |
| Encrypted database and Storage backup to R2 (`npm run backup:production`) | Daily in term, weekly in holidays      | `docs/backup-r2.md`                      |
| Orphan photo reconciliation                                               | Monthly                                | `docs/storage-production.md`             |
| Review Supabase/Vercel free-plan usage                                    | Monthly                                | `docs/monitoring-operations.md` §18, §20 |
| Dependency audit (`npm audit`) and Next.js updates                        | Monthly, via PR                        | Hosted Quality                           |
| Staff account review (leavers, roles)                                     | Each term                              | `docs/staff-provisioning.md`             |
| Restore drill on a non-production project                                 | Each term                              | `docs/disaster-recovery.md` §12          |

Supabase Free pauses projects after a period of inactivity. Before each term,
confirm the project is active.

## Incidents

| Situation                     | First action                                                                        | Reference                           |
| ----------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------- |
| Bad deployment                | Vercel → Deployments → promote the previous deployment                              | `docs/disaster-recovery.md` §15     |
| Data error or loss            | Stop writes; restore from the latest checkpoint into a non-production project first | `docs/disaster-recovery.md` §10     |
| Suspected credential leak     | Rotate the affected key in Supabase/Vercel; redeploy                                | `docs/disaster-recovery.md` §11     |
| Parent cannot access a report | Re-issue the access code from the dashboard                                         | `docs/parent-portal.md`             |
| Full incident procedure       | —                                                                                   | `docs/monitoring-operations.md` §24 |

## Secrets

Secrets live only in Vercel environment variables and the Supabase dashboard.
They never go in git, documents, chat, screenshots, or tickets. Rotate any
secret that has been shown outside those two places.

## Owner decisions still recorded as open

See the gate table in `docs/release-qualification.md`. Also review the Vercel
Hobby terms (personal, non-commercial use) and confirm they fit the school's
use. If they don't, Vercel Pro is the paid alternative, which needs the
owner's approval to spend.

## Stage index

18C environment (`production-environment.md`) · 18D Vercel
(`vercel-production.md`) · 18E migration (`production-migration.md`) ·
18F recovery (`disaster-recovery.md`) · 18G monitoring
(`monitoring-operations.md`) · 18H abuse protection (`abuse-protection.md`) ·
18I authentication (`authentication-production.md`) · 18J storage
(`storage-production.md`) · 18K security (`final-security-review.md`) ·
18L qualification (`release-qualification.md`) · 18N this document.
