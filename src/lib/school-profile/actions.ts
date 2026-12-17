"use server";

import { revalidatePath } from "next/cache";

import { recordStaffAuditEvent } from "@/lib/auth/audit";
import { getAuthorizationContext } from "@/lib/authorization/context";
import { hasPermission } from "@/lib/authorization/permissions";
import { createAdministrativeSupabaseClient } from "@/lib/supabase/admin";

import { schoolProfileSchema } from "./schemas";

export type SchoolProfileResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<Record<string, string>>;
};

export async function updateSchoolProfileAction(
  _previous: SchoolProfileResult | null,
  formData: FormData,
): Promise<SchoolProfileResult> {
  const context = await getAuthorizationContext();
  if (!hasPermission(context, "SCHOOL_SETTINGS_MANAGE")) {
    return {
      ok: false,
      message: "You do not have permission to change school settings.",
    };
  }

  const parsed = schoolProfileSchema.safeParse({
    name: formData.get("name") ?? "",
    address: formData.get("address") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] ??= issue.message;
    }
    return { ok: false, message: "Check the highlighted fields.", fieldErrors };
  }

  const previous = context.staff.activeMembership.school;
  const admin = createAdministrativeSupabaseClient();
  const { error } = await admin
    .from("schools")
    .update(parsed.data)
    .eq("id", context.activeSchoolId);
  if (error) {
    console.error("School profile update failed.", { resource: "schools" });
    return { ok: false, message: "The school details could not be saved." };
  }

  const changed = Object.fromEntries(
    Object.entries(parsed.data).filter(
      ([key, value]) => previous[key as keyof typeof previous] !== value,
    ),
  );
  await recordStaffAuditEvent({
    action: "SCHOOL_PROFILE_UPDATED",
    entityType: "school",
    entityId: context.activeSchoolId,
    membership: context.staff.activeMembership,
    newValues: { changed_fields: Object.keys(changed).join(",") },
  });

  revalidatePath("/", "layout");
  return { ok: true, message: "School details saved." };
}
