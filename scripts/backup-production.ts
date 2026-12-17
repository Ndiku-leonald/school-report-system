/**
 * Encrypted off-site backup of the production database and Storage objects to
 * Cloudflare R2 (docs/backup-r2.md, docs/disaster-recovery.md §4–6).
 *
 * Run with: npm run backup:production
 * Settings come from the git-ignored file .env.backup; nothing secret is
 * printed. Plaintext exists only in memory and in a temporary dump file that
 * is deleted before the job ends.
 */
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import {
  encryptBackup,
  parseBackupKey,
  sha256Hex,
} from "./lib/backup/encryption";
import { putObject, verifyObject, type R2Config } from "./lib/backup/r2";

const PRODUCTION_REF = "fpixtedanpbmjnmzrumo";
const FORBIDDEN_REFS = ["fnyqjiyhlrktxogyvaea"]; // ALPHA-FI: never back up or touch
const BUCKETS = ["student-photos", "report-artifacts"] as const;

const environmentSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  DATABASE_URL: z.string().startsWith("postgres"),
  BACKUP_ENCRYPTION_KEY: z.string().min(40),
  R2_ACCOUNT_ID: z.string().regex(/^[0-9a-f]{32}$/),
  R2_ACCESS_KEY_ID: z.string().min(16),
  R2_SECRET_ACCESS_KEY: z.string().min(32),
  R2_BUCKET: z.string().min(3),
});

function fail(message: string): never {
  console.error(`BACKUP FAILED: ${message}`);
  process.exit(1);
}

function assertProductionTarget(supabaseUrl: string, databaseUrl: URL) {
  const supabaseHost = new URL(supabaseUrl).hostname;
  const databaseTarget = `${databaseUrl.hostname} ${decodeURIComponent(databaseUrl.username)}`;
  if (
    FORBIDDEN_REFS.some(
      (ref) => supabaseHost.includes(ref) || databaseTarget.includes(ref),
    )
  )
    fail("configuration points at a forbidden project.");
  if (!supabaseHost.startsWith(`${PRODUCTION_REF}.`))
    fail(`NEXT_PUBLIC_SUPABASE_URL is not project ${PRODUCTION_REF}.`);
  if (!databaseTarget.includes(PRODUCTION_REF))
    fail(`DATABASE_URL is not project ${PRODUCTION_REF}.`);
}

/** Runs pg_dump with credentials in PG* variables, never on the command line. */
function dumpDatabase(databaseUrl: URL, file: string) {
  const env = {
    ...process.env,
    PGHOST: databaseUrl.hostname,
    PGPORT: databaseUrl.port || "5432",
    PGUSER: decodeURIComponent(databaseUrl.username),
    PGPASSWORD: decodeURIComponent(databaseUrl.password),
    PGDATABASE: databaseUrl.pathname.slice(1) || "postgres",
    PGSSLMODE: "require",
  };
  return new Promise<void>((resolve, reject) => {
    const child = spawn(
      "pg_dump",
      ["--format=custom", "--no-owner", "--no-privileges", "--file", file],
      { env, stdio: ["ignore", "ignore", "pipe"] },
    );
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += String(chunk)));
    child.on("error", () =>
      reject(new Error("pg_dump is not installed or not on PATH.")),
    );
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              `pg_dump exited with ${code}: ${stderr.split("\n")[0]?.slice(0, 200)}`,
            ),
          ),
    );
  });
}

type StorageClient = ReturnType<typeof createClient>["storage"];

async function listObjects(
  storage: StorageClient,
  bucket: string,
  prefix = "",
): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await storage
      .from(bucket)
      .list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`Listing ${bucket} failed.`);
    for (const item of data) {
      const full = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null)
        paths.push(...(await listObjects(storage, bucket, full)));
      else paths.push(full);
    }
    if (data.length < 1000) return paths;
  }
}

async function main() {
  const parsed = environmentSchema.safeParse(process.env);
  if (!parsed.success)
    fail(
      `missing or invalid settings: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`,
    );
  const env = parsed.data;
  const databaseUrl = new URL(env.DATABASE_URL);
  assertProductionTarget(env.NEXT_PUBLIC_SUPABASE_URL, databaseUrl);
  const key = parseBackupKey(env.BACKUP_ENCRYPTION_KEY);
  const r2: R2Config = {
    accountId: env.R2_ACCOUNT_ID,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_BUCKET,
  };

  const started = new Date();
  const stamp = started.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const batch = randomUUID();
  const day = started.toISOString().slice(0, 10).replaceAll("-", "/");
  const prefix = `${PRODUCTION_REF}/${day}/${stamp}-${batch}`;
  const manifest = {
    format: "school-report-system-backup/1",
    project: PRODUCTION_REF,
    batch,
    startedAt: started.toISOString(),
    database: null as null | Record<string, unknown>,
    storage: [] as Record<string, unknown>[],
    finishedAt: "",
    status: "FAILED" as "SUCCESS" | "FAILED",
  };

  async function store(objectKey: string, plaintext: Buffer) {
    const encrypted = encryptBackup(plaintext, key);
    await putObject(r2, objectKey, encrypted);
    await verifyObject(r2, objectKey, encrypted.byteLength);
    return {
      key: objectKey,
      bytes: plaintext.byteLength,
      sha256: sha256Hex(plaintext),
      encryptedBytes: encrypted.byteLength,
      encryptedSha256: sha256Hex(encrypted),
    };
  }

  const workdir = await mkdtemp(path.join(tmpdir(), "srs-backup-"));
  try {
    console.log(`Backup ${batch}: dumping database…`);
    const dumpFile = path.join(workdir, "database.dump");
    await dumpDatabase(databaseUrl, dumpFile);
    const dump = await readFile(dumpFile);
    if (dump.byteLength < 1024) fail("database dump is unexpectedly small.");
    manifest.database = await store(`${prefix}/database.dump.enc`, dump);
    await rm(dumpFile);

    const supabase = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    for (const bucket of BUCKETS) {
      const objects = await listObjects(supabase.storage, bucket);
      console.log(`Backup ${batch}: ${bucket} — ${objects.length} objects…`);
      for (const [index, objectPath] of objects.entries()) {
        const { data, error } = await supabase.storage
          .from(bucket)
          .download(objectPath);
        if (error || !data) throw new Error(`Download from ${bucket} failed.`);
        const entry = await store(
          `${prefix}/storage/${bucket}/${String(index).padStart(6, "0")}.enc`,
          Buffer.from(await data.arrayBuffer()),
        );
        manifest.storage.push({ bucket, path: objectPath, ...entry });
      }
    }

    manifest.status = "SUCCESS";
  } finally {
    manifest.finishedAt = new Date().toISOString();
    await rm(workdir, { recursive: true, force: true });
    // The manifest maps opaque object names back to Storage paths, so it is
    // encrypted like the data it describes.
    await store(
      `${prefix}/manifest.json.enc`,
      Buffer.from(JSON.stringify(manifest, null, 2)),
    ).catch(() => console.error("Manifest upload failed."));
  }

  console.log(
    `BACKUP ${manifest.status}: batch ${batch}, database ${String(manifest.database?.bytes ?? 0)} bytes, ${manifest.storage.length} Storage objects → r2://${env.R2_BUCKET}/${prefix}/`,
  );
}

main().catch((error: unknown) =>
  fail(error instanceof Error ? error.message : "unexpected error."),
);
