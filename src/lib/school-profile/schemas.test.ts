import { describe, expect, it } from "vitest";

import { schoolProfileSchema } from "./schemas";

describe("schoolProfileSchema", () => {
  it("trims values and turns blanks into null", () => {
    expect(
      schoolProfileSchema.parse({
        name: "  Example Academy ",
        address: " ",
        phone: "",
        email: "",
      }),
    ).toEqual({
      name: "Example Academy",
      address: null,
      phone: null,
      email: null,
    });
  });

  it("rejects an empty name, bad phone and bad email", () => {
    const result = schoolProfileSchema.safeParse({
      name: " ",
      address: "",
      phone: "call me",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["name", "phone", "email"]));
  });

  it("accepts a typical Ugandan phone number", () => {
    expect(
      schoolProfileSchema.parse({
        name: "Example Academy",
        address: "Example Road",
        phone: "+256 700 000000",
        email: "office@example.com",
      }).phone,
    ).toBe("+256 700 000000");
  });
});
