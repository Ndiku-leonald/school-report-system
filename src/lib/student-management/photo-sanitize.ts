import "server-only";

import sharp from "sharp";

export const STUDENT_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
// Generous for any real camera photo while refusing decompression bombs.
export const STUDENT_PHOTO_MAX_PIXELS = 50_000_000;

export type StudentPhotoType = "image/jpeg" | "image/png" | "image/webp";

export type SanitizedStudentPhoto =
  | { ok: true; bytes: Buffer; contentType: StudentPhotoType }
  | { ok: false; reason: "unreadable" | "too_large" };

const OUTPUT_FORMAT: Record<StudentPhotoType, "jpeg" | "png" | "webp"> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Re-encodes an uploaded student photo so that no camera metadata survives.
 *
 * Phone photos routinely carry EXIF/XMP/IPTC metadata such as GPS location,
 * device identifiers, and capture time. Decoding and re-encoding through sharp
 * drops all metadata (sharp only keeps it when asked to), applies the EXIF
 * orientation to the pixels first so the photo still displays upright, and
 * guarantees the stored bytes are a plain image of the declared type.
 */
export async function sanitizeStudentPhoto(
  input: Uint8Array,
  contentType: StudentPhotoType,
): Promise<SanitizedStudentPhoto> {
  let bytes: Buffer;
  try {
    bytes = await sharp(input, {
      failOn: "error",
      limitInputPixels: STUDENT_PHOTO_MAX_PIXELS,
    })
      .rotate()
      .toFormat(OUTPUT_FORMAT[contentType])
      .toBuffer();
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  if (bytes.byteLength < 1 || bytes.byteLength > STUDENT_PHOTO_MAX_BYTES) {
    return { ok: false, reason: "too_large" };
  }
  return { ok: true, bytes, contentType };
}
