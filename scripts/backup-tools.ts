/**
 * Backup key and restore helpers (docs/backup-r2.md).
 *
 *   npm run backup:keygen                      → prints a new 32-byte key
 *   npm run backup:decrypt -- <in.enc> <out>   → decrypts one downloaded file
 *
 * The decrypt command reads BACKUP_ENCRYPTION_KEY from .env.backup.
 */
import { readFile, writeFile } from "node:fs/promises";

import {
  decryptBackup,
  generateBackupKey,
  parseBackupKey,
} from "./lib/backup/encryption";

const [command, input, output] = process.argv.slice(2);

async function main() {
  if (command === "keygen") {
    console.log(generateBackupKey());
    return;
  }
  if (command === "decrypt" && input && output) {
    const keyText = process.env.BACKUP_ENCRYPTION_KEY;
    if (!keyText) throw new Error("BACKUP_ENCRYPTION_KEY is not set.");
    const plaintext = decryptBackup(
      await readFile(input),
      parseBackupKey(keyText),
    );
    await writeFile(output, plaintext, { flag: "wx" });
    console.log(`Decrypted ${plaintext.byteLength} bytes to ${output}.`);
    return;
  }
  throw new Error("Usage: keygen | decrypt <input.enc> <output>");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
