// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  decryptBackup,
  encryptBackup,
  generateBackupKey,
  parseBackupKey,
} from "./encryption";

describe("backup encryption", () => {
  const key = parseBackupKey(generateBackupKey());
  const plaintext = Buffer.from("synthetic backup contents\n".repeat(100));

  it("round-trips and never stores plaintext", () => {
    const encrypted = encryptBackup(plaintext, key);
    expect(encrypted.includes(Buffer.from("synthetic backup"))).toBe(false);
    expect(decryptBackup(encrypted, key)).toEqual(plaintext);
  });

  it("uses a fresh IV for every file", () => {
    expect(encryptBackup(plaintext, key)).not.toEqual(
      encryptBackup(plaintext, key),
    );
  });

  it("rejects a wrong key", () => {
    const encrypted = encryptBackup(plaintext, key);
    const otherKey = parseBackupKey(generateBackupKey());
    expect(() => decryptBackup(encrypted, otherKey)).toThrow();
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = encryptBackup(plaintext, key);
    encrypted[40] ^= 0xff;
    expect(() => decryptBackup(encrypted, key)).toThrow();
  });

  it("rejects files that are not backups and keys of the wrong size", () => {
    expect(() => decryptBackup(Buffer.from("plain text"), key)).toThrow(
      /version-1/,
    );
    expect(() => parseBackupKey(Buffer.alloc(16).toString("base64"))).toThrow(
      /32 bytes/,
    );
  });
});
