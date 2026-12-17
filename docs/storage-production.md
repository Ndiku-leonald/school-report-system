# Stage 18J — Storage Hardening

Stage 18J records the production review of Supabase Storage, student photo
uploads, and report-card PDF artifacts. It changes application code only; it
does not apply migrations, create buckets or objects in any hosted project,
or change Vercel or Supabase settings.

Evidence labels follow `docs/authentication-production.md`:

- **VERIFIED** — supported by repository source, migrations, or tests.
- **UNVERIFIED** — requires a hosted check that has not been performed.
- **DEFERRED** — an activation item for Stage 18M/18N.

## Bucket architecture

| Bucket             | Created by                 | Public | Size limit | Allowed types                           |
| ------------------ | -------------------------- | ------ | ---------- | --------------------------------------- |
| `student-photos`   | Migration 16               | No     | 5 MiB      | `image/jpeg`, `image/png`, `image/webp` |
| `report-artifacts` | Migration 32 (hardened 33) | No     | 10 MiB     | `application/pdf`                       |

**VERIFIED.** Both bucket definitions use `on conflict ... do update set
public = false`, so re-running a migration can never leave a bucket public.
Buckets exist in production only after the approved Stage 18M migration run;
no production bucket is created by Stage 18J (last recorded production state:
0 buckets, 0 objects — **UNVERIFIED** until re-read in Stage 18M).

## Privacy model

- Every object is private. There are no public URLs and no public listing.
- `anon` has no Storage policy on either bucket.
- Student photos are reachable only through Row Level Security on
  `storage.objects` evaluated as the signed-in staff member.
- Report PDFs have **no** `storage.objects` policy at all after Migration 33.
  Only the server-only service-role module
  `src/lib/report-publication/storage-admin.ts` can read or write them, and
  only after a database RPC has authorized the caller.

## Storage policies

### `student-photos`

Four policies (select, insert, update, delete) for `authenticated`, all gated
by `internal.student_photo_access(name, require_manage)` (Migration 16).
**VERIFIED** behaviour of that function:

1. The object name must be exactly `school_id/student_id/file`; any other depth
   is denied, which blocks path traversal and listing outside a student.
2. Both ids must be UUIDs and the student must belong to that school.
3. The file segment must match `^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$`.
4. Insert, update, and delete require `STUDENTS_MANAGE` in that school.
5. Read requires `STUDENTS_VIEW_ALL`, or `STUDENTS_VIEW_ASSIGNED` plus an
   ACTIVE/REPEATING enrollment in a class the caller can currently read.
6. Malformed ids fail closed (`invalid_text_representation` returns false).

`set_student_photo_path` (Migration 17) only links a path whose object already
exists in the bucket, so the database can never point at a missing photo.

### `report-artifacts`

Migration 33 drops the Migration 32 select/insert/delete policies. Artifact
access is mediated entirely by `SECURITY DEFINER` RPCs
(`get_report_artifact_descriptor`, `authorize_report_artifact_generation`,
`register_report_pdf_artifact`, `record_report_artifact_access`) and the
service-role transport. Parents use the parent-session RPCs instead of
Supabase Auth.

## Upload controls

### Student photos (`uploadStudentPhoto`)

| Control             | Implementation                                                                | Status   |
| ------------------- | ----------------------------------------------------------------------------- | -------- |
| Authorization       | `requirePermission("STUDENTS_MANAGE")` + Storage RLS as the user              | VERIFIED |
| Declared type       | JPEG/PNG/WebP only; bucket `allowed_mime_types` enforces the same list        | VERIFIED |
| Size                | 1 byte–5 MiB in the action; bucket limit 5 MiB; Server Action body limit 6 MB | VERIFIED |
| File signature      | Magic bytes checked against the declared type before any upload               | VERIFIED |
| Decode + re-encode  | **New in 18J:** `sanitizeStudentPhoto` decodes with `sharp` and re-encodes    | VERIFIED |
| Camera metadata     | **New in 18J:** EXIF/XMP/IPTC (GPS, device, capture time) removed             | VERIFIED |
| Decompression bombs | **New in 18J:** `limitInputPixels` 50 MP; undecodable input rejected          | VERIFIED |
| Path construction   | Server-built `active_school/student/<random UUID>.<ext>`; no client filename  | VERIFIED |
| Overwrite           | `upsert: false` and a fresh UUID per upload                                   | VERIFIED |
| Concurrency         | `expected_updated_at` optimistic check in `set_student_photo_path`            | VERIFIED |
| Failure cleanup     | Uploaded object removed if linking fails; old photo removed after replacement | VERIFIED |
| Error privacy       | Generic user messages; logs record only the error name                        | VERIFIED |

### Report PDFs (`materializeReportArtifact`)

| Control       | Implementation                                                                               | Status   |
| ------------- | -------------------------------------------------------------------------------------------- | -------- |
| Authorization | `authorize_report_artifact_generation` RPC as the staff member, workflow-version checked     | VERIFIED |
| Content       | PDF rendered server-side from the frozen snapshot; never a user upload                       | VERIFIED |
| Size          | 1 byte–10 MiB checked before upload and again on download                                    | VERIFIED |
| Path          | `report_id/sha256.pdf`, both strictly validated (`reportArtifactPath`)                       | VERIFIED |
| Integrity     | SHA-256 computed, uploaded with `upsert: false`, downloaded and re-verified, then registered | VERIFIED |
| Request body  | 2 KB limit enforced on streamed bytes (PR #17)                                               | VERIFIED |
| Service role  | Confined to `storage-admin.ts` (`server-only`); never authorizes or reads academic data      | VERIFIED |

## Download controls

| Path                                  | Control                                                                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Staff student photo                   | 120-second signed URL created **as the user** (RLS applies); not logged                                                      |
| Staff report PDF `GET /api/reports/…` | Descriptor RPC authorizes; bytes streamed by the server; checksum verified; access audited; `private, no-store`, `nosniff`   |
| Parent report PDF `/parent/api/…`     | Parent session + published-report descriptor; checksum verified; access recorded; `private, no-store`, `nosniff`, attachment |

No permanent public URL exists for any object. Report PDFs never use signed
URLs at all.

**Finding fixed in 18J (MEDIUM):** the student photo was rendered with
`next/image`, and `next.config.ts` allowed the optimizer to fetch Supabase
signed URLs. On Vercel, `/_next/image` is a public, cached endpoint, so an
optimized copy of a child's photo could remain retrievable for hours after the
120-second signed URL expired, by anyone holding that URL. The photo now
renders `unoptimized` (the browser loads the signed URL directly) and the
remote image pattern was removed, so the optimizer cannot fetch private
Storage objects at all.

## Findings

| ID    | Severity | Finding                                                                                                                         | Remediation                                                            | Status   |
| ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------- |
| 18J-1 | MEDIUM   | Private photos proxied and cached by the public image optimizer beyond signed-URL expiry                                        | `unoptimized` photo; remote image pattern removed                      | FIXED    |
| 18J-2 | MEDIUM   | Photos stored with original EXIF/XMP/IPTC metadata (possible GPS location of a child)                                           | Decode/re-encode with `sharp` before upload; tests cover JPEG/PNG/WebP | FIXED    |
| 18J-3 | LOW      | Orphan photo objects possible if the process stops between upload and link, or if old-photo cleanup fails (logged, not retried) | Periodic reconciliation query below, run by the operator               | ACCEPTED |
| 18J-4 | INFO     | Superseded report PDFs are retained indefinitely (immutable, checksum-addressed)                                                | Retention decision belongs to school management (Stage 18F)            | DEFERRED |
| 18J-5 | INFO     | Database backups exclude Storage bytes                                                                                          | Separate Storage byte backup per `docs/disaster-recovery.md` §5–6      | DEFERRED |

No Critical or High storage finding remains.

`sharp` 0.35.6 is now an explicit dependency. It was already installed as
Next.js's own image dependency at the same version; pinning it makes the
server-side use deliberate. `npm audit` reports 0 vulnerabilities.

## Orphan reconciliation (18J-3)

Run read-only in the SQL editor of the **correct** project
(`fpixtedanpbmjnmzrumo`) to list photo objects that no student references:

```sql
select o.name, o.created_at
from storage.objects o
where o.bucket_id = 'student-photos'
  and o.created_at < now() - interval '1 day'
  and not exists (
    select 1 from public.students s where s.photo_storage_path = o.name
  )
order by o.created_at;
```

Delete listed objects only after confirming they are not referenced, using the
Storage API or Dashboard (never by deleting rows from `storage.objects`).

## Backup, restore, and retention

Follow `docs/disaster-recovery.md`: Storage object bytes are backed up
separately from the database, with a manifest of bucket, path, size, and
SHA-256 so restored bytes can be checked against `students.photo_storage_path`
and the registered report checksums. Report PDFs are reproducible from frozen
snapshots, but published artifacts should still be backed up because their
checksums are part of the audit trail.

## Supabase Free plan notes (UNVERIFIED — re-check current docs in 18M)

- Storage total and per-file upload limits apply per plan; both buckets'
  limits (5 MiB, 10 MiB) are below typical Free-plan per-file limits.
- Storage egress counts toward plan quotas; photos load directly from
  Supabase, PDFs are streamed through the server.

## Production activation checklist (Stage 18M/18N)

1. Apply migrations through the approved Stage 18M process; confirm both
   buckets exist with `public = false` and the expected limits and MIME types.
2. Confirm `student-photos` has exactly the four policies above and
   `report-artifacts` has none.
3. Confirm `anon` cannot list or read either bucket.
4. Synthetic smoke test: upload a photo carrying EXIF GPS data, download it,
   and confirm the metadata is gone; confirm the signed URL stops working
   after 120 seconds and `/_next/image` refuses Supabase URLs.
5. Synthetic report: generate, publish, and download as staff and as a parent;
   confirm a checksum mismatch returns 404.
6. Schedule the Storage byte backup and orphan reconciliation.

## Freeze statement

Migration 39 and Migration 40 are unchanged. Migration 41 is absent. No
production bucket, object, policy, Vercel project, or paid feature was
created or changed.
