import { describe, expect, it } from "vitest";

import {
  grantableRoles,
  inviteStaffSchema,
  statusChangeSchema,
} from "./schemas";

const valid = {
  email: "  Synthetic.Teacher@Example.Invalid ",
  firstName: " Synthetic ",
  middleName: "",
  lastName: "Teacher",
  employeeNumber: "SGA-T-001",
  roles: ["SUBJECT_TEACHER", "SUBJECT_TEACHER", "CLASS_TEACHER"],
};

describe("inviteStaffSchema", () => {
  it("normalises email, names, empty middle name and duplicate roles", () => {
    const parsed = inviteStaffSchema.parse(valid);
    expect(parsed.email).toBe("synthetic.teacher@example.invalid");
    expect(parsed.firstName).toBe("Synthetic");
    expect(parsed.middleName).toBeUndefined();
    expect(parsed.roles).toEqual(["SUBJECT_TEACHER", "CLASS_TEACHER"]);
  });

  it.each([
    ["email", "not-an-email"],
    ["firstName", "   "],
    ["employeeNumber", "bad number!"],
    ["roles", []],
    ["roles", ["PARENT"]],
  ])("rejects an invalid %s", (field, value) => {
    expect(
      inviteStaffSchema.safeParse({ ...valid, [field]: value }).success,
    ).toBe(false);
  });
});

describe("grantableRoles", () => {
  it("lets only a super administrator grant super administrator", () => {
    expect(grantableRoles(["SUPER_ADMIN"])).toContain("SUPER_ADMIN");
    expect(grantableRoles(["SCHOOL_ADMIN"])).not.toContain("SUPER_ADMIN");
    expect(grantableRoles(["SCHOOL_ADMIN"])).toContain("SUBJECT_TEACHER");
  });
});

describe("statusChangeSchema", () => {
  it("only allows activate or suspend", () => {
    const membershipId = "10000000-0000-4000-8000-000000000001";
    expect(
      statusChangeSchema.safeParse({ membershipId, status: "SUSPENDED" })
        .success,
    ).toBe(true);
    expect(
      statusChangeSchema.safeParse({ membershipId, status: "DISABLED" })
        .success,
    ).toBe(false);
  });
});
