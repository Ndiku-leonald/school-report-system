import { describe, expect, it } from "vitest";

import { auditTone, describeAuditAction, describeEntityType } from "./format";

describe("audit formatting", () => {
  it("makes actions and entities readable", () => {
    expect(describeAuditAction("STAFF_INVITED")).toBe("Staff invited");
    expect(describeEntityType("school_staff_membership")).toBe(
      "School staff membership",
    );
    expect(describeAuditAction("")).toBe("");
  });

  it("colours risky and positive events", () => {
    expect(auditTone("STAFF_SUSPENDED")).toBe("danger");
    expect(auditTone("REPORT_PUBLISHED")).toBe("success");
    expect(auditTone("SCHOOL_PROFILE_UPDATED")).toBe("neutral");
  });
});
