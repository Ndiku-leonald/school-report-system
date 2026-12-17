import { describe, expect, it } from "vitest";

import { isActiveNavigationHref } from "./nav-link";

const hrefs = ["/dashboard", "/dashboard/marks", "/dashboard/marks/review"];

describe("isActiveNavigationHref", () => {
  it("activates only the most specific matching link", () => {
    expect(isActiveNavigationHref("/dashboard", "/dashboard", hrefs)).toBe(
      true,
    );
    expect(
      isActiveNavigationHref(
        "/dashboard/marks/review/abc",
        "/dashboard/marks/review",
        hrefs,
      ),
    ).toBe(true);
    expect(
      isActiveNavigationHref(
        "/dashboard/marks/review/abc",
        "/dashboard/marks",
        hrefs,
      ),
    ).toBe(false);
    expect(
      isActiveNavigationHref(
        "/dashboard/marks/terms",
        "/dashboard/marks",
        hrefs,
      ),
    ).toBe(true);
  });

  it("does not match a path that only shares a prefix", () => {
    expect(
      isActiveNavigationHref("/dashboard/marksheet", "/dashboard/marks", hrefs),
    ).toBe(false);
  });
});
