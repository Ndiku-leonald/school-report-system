// @vitest-environment node

import { describe, expect, it } from "vitest";

import { encodeS3Path, signS3Request } from "./r2";

describe("R2 request signing", () => {
  it("matches the AWS Signature V4 reference example (GET Object)", () => {
    // From the AWS S3 documentation "Signature Calculations for the
    // Authorization Header" example, using AWS's published example keys.
    const authorization = signS3Request({
      method: "GET",
      host: "examplebucket.s3.amazonaws.com",
      path: "/test.txt",
      headers: { Range: "bytes=0-9" },
      payloadSha256:
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      amzDate: "20130524T000000Z",
      region: "us-east-1",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    });

    expect(authorization).toBe(
      "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
    );
  });

  it("encodes object keys segment by segment", () => {
    expect(encodeS3Path("/bucket/storage/a b/(x)*.enc")).toBe(
      "/bucket/storage/a%20b/%28x%29%2A.enc",
    );
  });
});
