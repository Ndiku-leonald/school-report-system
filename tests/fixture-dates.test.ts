import { describe, expect, it } from "vitest";

import {
  FIXTURE_REFERENCE_DATE,
  fixtureDate,
  fixtureShiftDays,
} from "./fixture-dates";

describe("fixture date shifting", () => {
  it("leaves dates unchanged on the reference day", () => {
    const today = new Date(`${FIXTURE_REFERENCE_DATE}T15:30:00.000Z`);

    expect(fixtureShiftDays(today)).toBe(0);
    expect(fixtureDate("2026-12-31", today)).toBe("2026-12-31");
  });

  it("moves every date by the same number of days", () => {
    const today = new Date("2027-03-10T08:00:00.000Z");
    const shift = fixtureShiftDays(today);

    expect(shift).toBe(167);
    expect(fixtureDate("2026-09-24", today)).toBe("2027-03-10");
    expect(fixtureDate("2026-01-01", today)).toBe("2026-06-17");
    expect(fixtureDate("2026-12-31", today)).toBe("2027-06-16");
  });

  it("keeps the reference day inside a fixture year", () => {
    const today = new Date("2031-01-15T00:00:00.000Z");

    expect(
      fixtureDate("2026-01-01", today) <= fixtureDate("2026-09-24", today),
    ).toBe(true);
    expect(fixtureDate("2026-09-24", today)).toBe("2031-01-15");
    expect(fixtureDate("2026-12-31", today) >= "2031-01-15").toBe(true);
  });

  it("rejects values that are not calendar dates", () => {
    expect(() => fixtureDate("2026-01-01T00:00:00Z")).toThrow(
      /ISO calendar date/,
    );
  });
});
