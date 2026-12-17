// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  exceedsContentLength,
  readJsonBodyWithLimit,
  SMALL_JSON_BODY_LIMIT_BYTES,
} from "@/lib/http/request-size";

function streamedRequest(chunks: string[]) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Request("https://school.example/api", {
    method: "POST",
    body,
    // Streamed bodies are sent without a Content-Length header.
    duplex: "half",
  } as RequestInit);
}

describe("request body size guard", () => {
  it.each([
    [null, false],
    [String(SMALL_JSON_BODY_LIMIT_BYTES), false],
    [String(SMALL_JSON_BODY_LIMIT_BYTES + 1), true],
    ["not-a-number", false],
  ])(
    "classifies content length %s as oversized=%s",
    (contentLength, expected) => {
      expect(exceedsContentLength(contentLength)).toBe(expected);
    },
  );
});

describe("readJsonBodyWithLimit", () => {
  it("parses a small JSON body", async () => {
    const request = new Request("https://school.example/api", {
      method: "POST",
      body: JSON.stringify({ expectedWorkflowVersion: 3 }),
    });

    await expect(readJsonBodyWithLimit(request)).resolves.toEqual({
      ok: true,
      empty: false,
      value: { expectedWorkflowVersion: 3 },
    });
  });

  it("reports a missing or blank body as empty", async () => {
    await expect(
      readJsonBodyWithLimit(
        new Request("https://school.example/api", { method: "POST" }),
      ),
    ).resolves.toEqual({ ok: true, empty: true });
    await expect(
      readJsonBodyWithLimit(streamedRequest(["  ", "\n"])),
    ).resolves.toEqual({ ok: true, empty: true });
  });

  it("rejects an oversized declared Content-Length without reading", async () => {
    const request = new Request("https://school.example/api", {
      method: "POST",
      body: "{}",
      headers: { "content-length": String(SMALL_JSON_BODY_LIMIT_BYTES + 1) },
    });

    await expect(readJsonBodyWithLimit(request)).resolves.toEqual({
      ok: false,
      reason: "too_large",
    });
  });

  it("rejects an oversized streamed body that omits Content-Length", async () => {
    const request = streamedRequest([
      '{"padding":"',
      "x".repeat(SMALL_JSON_BODY_LIMIT_BYTES),
      '"}',
    ]);

    expect(request.headers.get("content-length")).toBeNull();
    await expect(readJsonBodyWithLimit(request)).resolves.toEqual({
      ok: false,
      reason: "too_large",
    });
  });

  it("accepts a streamed body exactly at the limit", async () => {
    const padding = "x".repeat(SMALL_JSON_BODY_LIMIT_BYTES - '{"p":""}'.length);
    const request = streamedRequest(['{"p":"', padding, '"}']);

    await expect(readJsonBodyWithLimit(request)).resolves.toEqual({
      ok: true,
      empty: false,
      value: { p: padding },
    });
  });

  it("reports malformed JSON", async () => {
    await expect(
      readJsonBodyWithLimit(streamedRequest(["{not json"])),
    ).resolves.toEqual({ ok: false, reason: "invalid_json" });
  });
});
