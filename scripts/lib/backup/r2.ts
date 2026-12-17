import { createHash, createHmac } from "node:crypto";

/**
 * Minimal S3-compatible client for Cloudflare R2 using AWS Signature V4.
 * Uses only Node built-ins so the backup job adds no dependencies.
 */

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

type SignInput = {
  method: string;
  host: string;
  path: string;
  headers: Record<string, string>;
  payloadSha256: string;
  amzDate: string; // YYYYMMDDTHHMMSSZ
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
};

const hmac = (key: Buffer | string, value: string) =>
  createHmac("sha256", key).update(value).digest();
const sha256 = (value: string | Uint8Array) =>
  createHash("sha256").update(value).digest("hex");

/** RFC 3986 encoding of each path segment, keeping the "/" separators. */
export function encodeS3Path(path: string): string {
  return path
    .split("/")
    .map((segment) =>
      encodeURIComponent(segment).replace(
        /[!'()*]/g,
        (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
      ),
    )
    .join("/");
}

/** Returns the Authorization header value for an S3 SigV4 request. */
export function signS3Request(input: SignInput): string {
  const headers: Record<string, string> = {
    ...Object.fromEntries(
      Object.entries(input.headers).map(([k, v]) => [
        k.toLowerCase(),
        v.trim().replace(/\s+/g, " "),
      ]),
    ),
    host: input.host,
    "x-amz-content-sha256": input.payloadSha256,
    "x-amz-date": input.amzDate,
  };
  const names = Object.keys(headers).sort();
  const signedHeaders = names.join(";");
  const canonicalRequest = [
    input.method,
    encodeS3Path(input.path),
    "",
    names.map((name) => `${name}:${headers[name]}\n`).join(""),
    signedHeaders,
    input.payloadSha256,
  ].join("\n");
  const date = input.amzDate.slice(0, 8);
  const scope = `${date}/${input.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    input.amzDate,
    scope,
    sha256(canonicalRequest),
  ].join("\n");
  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${input.secretAccessKey}`, date), input.region), "s3"),
    "aws4_request",
  );
  const signature = createHmac("sha256", signingKey)
    .update(stringToSign)
    .digest("hex");
  return `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

function amzNow(now = new Date()) {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

async function r2Request(
  config: R2Config,
  method: "PUT" | "HEAD",
  key: string,
  body?: Uint8Array,
) {
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const path = `/${config.bucket}/${key}`;
  const payloadSha256 = sha256(body ?? "");
  const amzDate = amzNow();
  const headers: Record<string, string> = body
    ? { "content-type": "application/octet-stream" }
    : {};
  const authorization = signS3Request({
    method,
    host,
    path,
    headers,
    payloadSha256,
    amzDate,
    region: "auto",
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
  });
  return fetch(`https://${host}${encodeS3Path(path)}`, {
    method,
    headers: {
      ...headers,
      authorization,
      "x-amz-content-sha256": payloadSha256,
      "x-amz-date": amzDate,
    },
    body: body ? Buffer.from(body) : undefined,
  });
}

export async function putObject(
  config: R2Config,
  key: string,
  body: Uint8Array,
) {
  const response = await r2Request(config, "PUT", key, body);
  if (!response.ok) {
    throw new Error(`R2 upload failed with HTTP ${response.status}.`);
  }
}

/** Confirms the stored object exists with the expected size. */
export async function verifyObject(
  config: R2Config,
  key: string,
  expectedBytes: number,
) {
  const response = await r2Request(config, "HEAD", key);
  const length = Number(response.headers.get("content-length"));
  if (!response.ok || length !== expectedBytes) {
    throw new Error(
      `R2 verification failed (HTTP ${response.status}, ${length} of ${expectedBytes} bytes).`,
    );
  }
}
