export const SMALL_JSON_BODY_LIMIT_BYTES = 2048;

export function exceedsContentLength(
  contentLength: string | null,
  limit = SMALL_JSON_BODY_LIMIT_BYTES,
) {
  if (!contentLength) return false;
  const bytes = Number(contentLength);
  return Number.isFinite(bytes) && bytes > limit;
}

export type LimitedJsonBody =
  | { ok: true; empty: true }
  | { ok: true; empty: false; value: unknown }
  | { ok: false; reason: "too_large" | "invalid_json" };

/**
 * Reads a JSON request body while enforcing the byte limit on the bytes
 * actually received. The Content-Length header is only a fast-path rejection:
 * chunked requests omit it, so the stream itself is counted and cancelled as
 * soon as it passes the limit.
 */
export async function readJsonBodyWithLimit(
  request: Request,
  limit = SMALL_JSON_BODY_LIMIT_BYTES,
): Promise<LimitedJsonBody> {
  if (exceedsContentLength(request.headers.get("content-length"), limit)) {
    return { ok: false, reason: "too_large" };
  }
  if (!request.body) return { ok: true, empty: true };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > limit) {
      await reader.cancel().catch(() => undefined);
      return { ok: false, reason: "too_large" };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: "invalid_json" };
  }
  if (text.trim().length === 0) return { ok: true, empty: true };

  try {
    return { ok: true, empty: false, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: "invalid_json" };
  }
}
