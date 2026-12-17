// @vitest-environment node

import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { sanitizeStudentPhoto } from "./photo-sanitize";

const GPS_EXIF = {
  IFD0: { Make: "SyntheticPhone", Model: "Camera 1" },
  IFD3: { GPSLatitudeRef: "N", GPSLatitude: "0/1 20/1 0/1" },
};

async function photoWithMetadata(format: "jpeg" | "png" | "webp") {
  // 40x20 landscape pixels tagged with orientation 6 (rotate 90° clockwise).
  return sharp({
    create: { width: 40, height: 20, channels: 3, background: "#3366aa" },
  })
    .withExif(GPS_EXIF)
    .withMetadata({ orientation: 6 })
    .toFormat(format)
    .toBuffer();
}

describe("sanitizeStudentPhoto", () => {
  it.each([
    ["image/jpeg", "jpeg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ] as const)(
    "strips EXIF/GPS metadata from %s while keeping the type",
    async (contentType, format) => {
      const original = await photoWithMetadata(format);
      expect((await sharp(original).metadata()).exif).toBeDefined();

      const result = await sanitizeStudentPhoto(original, contentType);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const metadata = await sharp(result.bytes).metadata();
      expect(metadata.format).toBe(format);
      expect(metadata.exif).toBeUndefined();
      expect(metadata.xmp).toBeUndefined();
      expect(metadata.iptc).toBeUndefined();
      expect(result.bytes.includes(Buffer.from("SyntheticPhone"))).toBe(false);
    },
  );

  it("applies the EXIF orientation to the pixels before dropping it", async () => {
    const result = await sanitizeStudentPhoto(
      await photoWithMetadata("jpeg"),
      "image/jpeg",
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const metadata = await sharp(result.bytes).metadata();
    expect(metadata.orientation ?? 1).toBe(1);
    expect([metadata.width, metadata.height]).toEqual([20, 40]);
  });

  it("rejects bytes that only look like an image", async () => {
    const fakeJpeg = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.from("<script>alert(1)</script>"),
    ]);

    await expect(sanitizeStudentPhoto(fakeJpeg, "image/jpeg")).resolves.toEqual(
      { ok: false, reason: "unreadable" },
    );
  });
});
