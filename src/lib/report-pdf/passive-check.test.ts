import { describe, expect, it } from "vitest";

import { hasActivePdfContent, pdfStructure } from "./passive-check";

function pdf(...parts: string[]) {
  return Buffer.from(parts.join(""), "latin1");
}

const header = "%PDF-1.7\n";

describe("passive PDF check", () => {
  it("accepts a plain document", () => {
    expect(
      hasActivePdfContent(
        pdf(header, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"),
      ),
    ).toBe(false);
  });

  it("ignores compressed bytes that happen to spell an action name", () => {
    const compressed = "x\u009cã/JS\u0012/URI\u0001/Launchÿ";
    expect(
      hasActivePdfContent(
        pdf(
          header,
          "4 0 obj\n<< /Length 20 /Filter /FlateDecode >>\nstream\n",
          compressed,
          "\nendstream\nendobj\n",
        ),
      ),
    ).toBe(false);
  });

  it("ignores action names inside CRLF-delimited streams", () => {
    expect(
      hasActivePdfContent(
        pdf(header, "<< /Length 4 >>\r\nstream\r\n/JS \r\nendstream\r\n"),
      ),
    ).toBe(false);
  });

  it.each(["/JavaScript", "/JS", "/Launch", "/OpenAction", "/URI"])(
    "rejects %s in an object dictionary",
    (name) => {
      expect(
        hasActivePdfContent(
          pdf(header, `5 0 obj\n<< /S ${name} (x) >>\nendobj\n`),
        ),
      ).toBe(true);
    },
  );

  it("still scans dictionaries that follow a stream", () => {
    expect(
      hasActivePdfContent(
        pdf(
          header,
          "<< /Length 3 >>\nstream\nabc\nendstream\n",
          "6 0 obj\n<< /Type /Catalog /OpenAction 7 0 R >>\nendobj\n",
        ),
      ),
    ).toBe(true);
  });

  it("strips every stream body, not only the first", () => {
    expect(
      pdfStructure(
        pdf("stream\nAAA\nendstream\n<< /A 1 >>\nstream\nBBB\nendstream\n"),
      ),
    ).toBe("stream\nendstream\n<< /A 1 >>\nstream\nendstream\n");
  });
});
