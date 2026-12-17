import "server-only";

import { createAdministrativeSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.generated";

type Enums = Database["public"]["Enums"];
export type MarkSheetStatus = Enums["mark_sheet_status"];

export const MARK_SHEET_STAGES: readonly MarkSheetStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "RETURNED",
  "APPROVED",
  "LOCKED",
];

/** `null` means the signed-in user may not see that figure. */
export type SchoolOverview = {
  activeStudents: number | null;
  activeStaff: number | null;
  invitedStaff: number | null;
  activeClasses: number | null;
  activeSubjects: number | null;
  term: {
    name: string;
    status: Enums["term_status"];
    yearName: string;
  } | null;
  markSheets: Record<MarkSheetStatus, number>;
  reports: { published: number; inProgress: number } | null;
};

type CountResult = PromiseLike<{ count: number | null; error: unknown }>;

async function countOrNull(query: CountResult) {
  const { count, error } = await query;
  return error ? null : (count ?? 0);
}

/**
 * Totals for the overview. Academic figures are read with the caller's own
 * session, so row-level security decides what each role can count; staff
 * totals use the service role, which may read memberships. Callers must
 * verify DASHBOARD_VIEW for `schoolId` first. Returns counts only.
 */
export async function getSchoolOverview(
  schoolId: string,
): Promise<SchoolOverview> {
  const supabase = await createServerSupabaseClient();
  const admin = createAdministrativeSupabaseClient();

  const { data: years } = await supabase
    .from("academic_years")
    .select("id, name, status, starts_on")
    .eq("school_id", schoolId)
    .order("starts_on", { ascending: false });
  const currentYear =
    years?.find((year) => year.status === "ACTIVE") ?? years?.[0] ?? null;

  const [
    activeStudents,
    activeStaff,
    invitedStaff,
    activeSubjects,
    activeClasses,
  ] = await Promise.all([
    countOrNull(
      supabase
        .from("students")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("status", "ACTIVE"),
    ),
    countOrNull(
      admin
        .from("school_staff_memberships")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("status", "ACTIVE"),
    ),
    countOrNull(
      admin
        .from("school_staff_memberships")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("status", "INVITED"),
    ),
    countOrNull(
      supabase
        .from("subjects")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("is_active", true),
    ),
    currentYear
      ? countOrNull(
          supabase
            .from("class_sections")
            .select("id", { count: "exact", head: true })
            .eq("academic_year_id", currentYear.id)
            .eq("is_active", true),
        )
      : Promise.resolve(years ? 0 : null),
  ]);

  const markSheets = Object.fromEntries(
    MARK_SHEET_STAGES.map((stage) => [stage, 0]),
  ) as Record<MarkSheetStatus, number>;
  let reports: SchoolOverview["reports"] = null;
  let term: SchoolOverview["term"] = null;

  if (currentYear) {
    const { data: terms } = await supabase
      .from("terms")
      .select("id, name, status, term_number")
      .eq("academic_year_id", currentYear.id)
      .order("term_number", { ascending: false });
    const current =
      terms?.find((row) => row.status !== "DRAFT" && row.status !== "CLOSED") ??
      terms?.find((row) => row.status !== "DRAFT") ??
      null;

    if (current) {
      term = {
        name: current.name,
        status: current.status,
        yearName: currentYear.name,
      };
      const [{ data: sheets }, published, inProgress] = await Promise.all([
        supabase
          .from("mark_sheets")
          .select("id, workflow_status, supersedes_mark_sheet_id")
          .eq("term_id", current.id),
        countOrNull(
          supabase
            .from("reports")
            .select("id", { count: "exact", head: true })
            .eq("term_id", current.id)
            .eq("status", "PUBLISHED"),
        ),
        countOrNull(
          supabase
            .from("reports")
            .select("id", { count: "exact", head: true })
            .eq("term_id", current.id)
            .in("status", ["DRAFT", "GENERATING", "GENERATED", "REVIEWED"]),
        ),
      ]);
      if (published !== null && inProgress !== null) {
        reports = { published, inProgress };
      }
      const superseded = new Set(
        (sheets ?? []).flatMap((sheet) =>
          sheet.supersedes_mark_sheet_id
            ? [sheet.supersedes_mark_sheet_id]
            : [],
        ),
      );
      for (const sheet of sheets ?? []) {
        if (!superseded.has(sheet.id)) markSheets[sheet.workflow_status] += 1;
      }
    }
  }

  return {
    activeStudents,
    activeStaff,
    invitedStaff,
    activeClasses,
    activeSubjects,
    term,
    markSheets,
    reports,
  };
}
