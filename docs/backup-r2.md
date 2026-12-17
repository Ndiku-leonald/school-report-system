# Encrypted backups to Cloudflare R2 (launch gate G6)

Implements the backup policy in `docs/disaster-recovery.md` §4–6 with the
owner-chosen destination, Cloudflare R2. Every file is encrypted on the
operator's PC (AES-256-GCM) **before** upload, so Cloudflare only ever stores
ciphertext.

## What a backup contains

Each run creates one batch under
`<bucket>/fpixtedanpbmjnmzrumo/YYYY/MM/DD/<UTC stamp>-<batch id>/`:

| Object                     | Content                                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `database.dump.enc`        | Full `pg_dump` custom-format export of the production database                                        |
| `storage/<bucket>/<n>.enc` | Every Storage object (`student-photos`, `report-artifacts`), opaque names                             |
| `manifest.json.enc`        | Batch record: object list, original Storage paths, sizes, SHA-256 before and after encryption, status |

Every upload is verified by size. The job prints `BACKUP SUCCESS` or
`BACKUP FAILED`; a failed run must be investigated, never ignored. The job
refuses to run against any project except `fpixtedanpbmjnmzrumo`, and always
refuses the ALPHA-FI project.

## One-time setup (owner)

1. **Enable R2.** Cloudflare dashboard → **R2 Object Storage** → enable.
   Cloudflare may ask for a payment method; usage within the free tier
   (10 GB storage) costs nothing.
2. **Create the bucket** `school-report-backups` (location: Automatic or
   Europe). Do not enable public access or a custom domain.
3. **Create an R2 API token**: R2 → Manage API tokens → _Create API token_ →
   permission **Object Read & Write**, limited to `school-report-backups`.
   Copy the Access Key ID and Secret Access Key (shown once).
4. **Install PostgreSQL 17 client tools** (provides `pg_dump`; must be 17 or
   newer to match Supabase): install PostgreSQL 17 for Windows and tick only
   "Command Line Tools", then make sure `pg_dump --version` works in a new
   terminal.
5. **Generate the encryption key:**

   ```powershell
   npm run backup:keygen
   ```

   Save the printed key in your password manager **and** keep a second copy
   offline (printed or on a USB stick kept by the school). **Without this key
   no backup can ever be restored.**

6. **Create `.env.backup`** in the project folder (git-ignored; never commit,
   paste in chat, or share):

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://fpixtedanpbmjnmzrumo.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<Supabase → Project Settings → API Keys → service_role>
   DATABASE_URL=<Supabase → Connect → Session pooler connection string, with the database password>
   BACKUP_ENCRYPTION_KEY=<key from step 5>
   R2_ACCOUNT_ID=<Cloudflare account ID>
   R2_ACCESS_KEY_ID=<from step 3>
   R2_SECRET_ACCESS_KEY=<from step 3>
   R2_BUCKET=school-report-backups
   ```

## Running a backup

```powershell
npm run backup:production
```

Schedule it with Windows Task Scheduler daily during term (after the day's
marks entry) and weekly in holidays, per `docs/disaster-recovery.md` §4.1.
Set an R2 lifecycle rule on the bucket to delete objects after the retention
period the school approves (policy default: 14 daily / 12 weekly / 12 monthly;
a single "delete after 365 days" rule is the simplest Free-tier option).

## Restoring

1. Download the batch's `.enc` files from R2 (dashboard or any S3 tool).
2. Decrypt each one:

   ```powershell
   npm run backup:decrypt -- manifest.json.enc manifest.json
   npm run backup:decrypt -- database.dump.enc database.dump
   ```

3. Follow `docs/disaster-recovery.md` §10: restore into a **non-production**
   project first with `pg_restore`, verify, and only then decide on a
   production restore. Use the manifest to put Storage objects back at their
   original paths and check their SHA-256.
4. Securely delete decrypted files afterwards.

Run a restore drill each term (`docs/disaster-recovery.md` §12).
