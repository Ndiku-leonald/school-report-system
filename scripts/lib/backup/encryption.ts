import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

/**
 * Backup encryption format (version 1):
 *
 *   "SRSBK1" (6 bytes) | IV (12 bytes) | AES-256-GCM ciphertext | auth tag (16 bytes)
 *
 * AES-256-GCM authenticates the ciphertext, so any tampering or a wrong key
 * makes decryption fail instead of returning corrupted data.
 */
const MAGIC = Buffer.from("SRSBK1", "ascii");
const IV_BYTES = 12;
const TAG_BYTES = 16;
export const BACKUP_KEY_BYTES = 32;

export function parseBackupKey(encoded: string): Buffer {
  const key = Buffer.from(encoded.trim(), "base64");
  if (key.byteLength !== BACKUP_KEY_BYTES) {
    throw new Error("Backup key must be 32 bytes, base64-encoded.");
  }
  return key;
}

export function generateBackupKey(): string {
  return randomBytes(BACKUP_KEY_BYTES).toString("base64");
}

export function encryptBackup(plaintext: Uint8Array, key: Buffer): Buffer {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.concat([MAGIC, iv, body, cipher.getAuthTag()]);
}

export function decryptBackup(encrypted: Uint8Array, key: Buffer): Buffer {
  const data = Buffer.from(encrypted);
  if (
    data.byteLength < MAGIC.byteLength + IV_BYTES + TAG_BYTES ||
    !data.subarray(0, MAGIC.byteLength).equals(MAGIC)
  ) {
    throw new Error("Not a version-1 encrypted backup file.");
  }
  const iv = data.subarray(MAGIC.byteLength, MAGIC.byteLength + IV_BYTES);
  const tag = data.subarray(data.byteLength - TAG_BYTES);
  const body = data.subarray(
    MAGIC.byteLength + IV_BYTES,
    data.byteLength - TAG_BYTES,
  );
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]);
}

export function sha256Hex(data: Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}
