import "server-only";

import { createAdministrativeSupabaseClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.generated";

type Enums = Database["public"]["Enums"];
export type MarkSheetStatus = Enums["mark_sheet_status"];
export type ReportStatus = Enums["report_status"];

export const MARK_SHEET_STAGES: readonly MarkSheetStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "RETURNED",
  "APPROVED",
  "LOCKED",
];

export type SchoolOverview = {
  activeStudents: number;
  activeStaff: number;
  invitedStaff: number;
  activeClasses: number;
  activeSubjects: number;
  term: { name: string; status: Enums["term_status"]; yearName: string } | null;
  markSheets: Record<MarkSheetStatus, number>;
  reports: { published: number; inProgress: number };
};

function emptyStages() {
  return Object.fromEntries(
    MARK_SHEET_STAGES.map((stage) => [stage, 0]),
  ) as Record<MarkSheetStatus, number>;
}

/**
 * School-wide totals for the overview. Returns counts only, never learner
 * details. Callers must verify DASHBOARD_VIEW for `schoolId` first: the
 * service-role client bypasses RLS, so the school filter is the boundary.
 */
export async function getSchoolOverview(
  schoolId: string,
): Promise<SchoolOverview> {
  const admin = createAdministrativeSupabaseClient();
  const count = async (
    query: PromiseLike<{ count: number | null; error: unknown }>,
  ) => {
    const { count: total, error } = await query;
    if (error) throw new Error("Overview totals could not be loaded.");
    return total ?? 0;
  };

  const { data: years, error: yearsError } = await admin
    .from("academic_years")
    .select("id, name, status, starts_on")
    .eq("school_id", schoolId)
    .order("starts_on", { ascending: false });
  if (yearsError) throw new Error("Overview totals could not be loaded.");
  const currentYear =
    years.find((year) => year.status === "ACTIVE") ?? years[0] ?? null;

  const [
    activeStudents,
    activeStaff,
    invitedStaff,
    activeSubjects,
    activeClasses,
  ] = await Promise.all([
    count(
      admin
        .from("students")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("status", "ACTIVE"),
    ),
    count(
      admin
        .from("school_staff_memberships")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("status", "ACTIVE"),
    ),
    count(
      admin
        .from("school_staff_memberships")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("status", "INVITED"),
    ),
    count(
      admin
        .from("subjects")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("is_active", true),
    ),
    currentYear
      ? count(
          admin
            .from("class_sections")
            .select("id", { count: "exact", head: true })
            .eq("academic_year_id", currentYear.id)
            .eq("is_active", true),
        )
      : Promise.resolve(0),
  ]);

  const markSheets = emptyStages();
  const reports = { published: 0, inProgress: 0 };
  let term: SchoolOverview["term"] = null;

  if (currentYear) {
    const { data: terms, error: termsError } = await admin
      .from("terms")
      .select("id, name, status, term_number")
      .eq("academic_year_id", currentYear.id)
      .order("term_number", { ascending: false });
    if (termsError) throw new Error("Overview totals could not be loaded.");
    const current =
      terms.find((row) => row.status !== "DRAFT" && row.status !== "CLOSED") ??
      terms.find((row) => row.status !== "DRAFT") ??
      null;

    if (current) {
      term = {
        name: current.name,
        status: current.status,
        yearName: currentYear.name,
      };
      const [{ data: sheets, error: sheetsError }, published, inProgress] =
        await Promise.all([
          admin
            .from("mark_sheets")
            .select("id, workflow_status, supersedes_mark_sheet_id")
            .eq("term_id", current.id)
            .limit(5000),
          count(
            admin
              .from("reports")
              .select("id", { count: "exact", head: true })
              .eq("term_id", current.id)
              .eq("status", "PUBLISHED"),
          ),
          count(
            admin
              .from("reports")
              .select("id", { count: "exact", head: true })
              .eq("term_id", current.id)
              .in("status", ["DRAFT", "GENERATING", "GENERATED", "REVIEWED"]),
          ),
        ]);
      if (sheetsError) throw new Error("Overview totals could not be loaded.");
      reports.published = published;
      reports.inProgress = inProgress;
      const superseded = new Set(
        sheets.flatMap((sheet) =>
          sheet.supersedes_mark_sheet_id
            ? [sheet.supersedes_mark_sheet_id]
            : [],
        ),
      );
      for (const sheet of sheets) {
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
