/**
 * Time-shifted test fixture dates.
 *
 * Many authorization and workflow rules compare against the database's
 * `current_date` (an assignment is active, a term is open, an assignment has
 * ended). Fixtures written with fixed calendar dates therefore expire as real
 * time passes. Every fixture date is instead shifted by the number of days
 * between today and FIXTURE_REFERENCE_DATE, so each test sees exactly the
 * date relationships it had on the reference day, whatever today is.
 *
 * SQL fixtures (pgTAP and supabase/seed.sql) use the equivalent expression
 * `(date 'YYYY-MM-DD' + (current_date - date '2026-09-24'))`. Keep both in sync.
 */
export const FIXTURE_REFERENCE_DATE = "2026-09-24";

const DAY_MS = 86_400_000;

function utcMidnight(isoDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new Error(`Expected an ISO calendar date, received "${isoDate}".`);
  }
  return Date.parse(`${isoDate}T00:00:00.000Z`);
}

export function fixtureShiftDays(today: Date = new Date()) {
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  return Math.round((todayUtc - utcMidnight(FIXTURE_REFERENCE_DATE)) / DAY_MS);
}

/** Returns `isoDate` moved by the fixture shift, as YYYY-MM-DD. */
export function fixtureDate(isoDate: string, today: Date = new Date()) {
  const shifted = utcMidnight(isoDate) + fixtureShiftDays(today) * DAY_MS;
  return new Date(shifted).toISOString().slice(0, 10);
}
