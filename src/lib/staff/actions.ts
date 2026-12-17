"use server";

import { revalidatePath } from "next/cache";

import { recordStaffAuditEvent } from "@/lib/auth/audit";
import { getInvitationRedirectUrl } from "@/lib/auth/invitation-redirect";
import { createStaffInvitationState } from "@/lib/auth/invitation-state";
import { getAuthorizationContext } from "@/lib/authorization/context";
import { hasPermission } from "@/lib/authorization/permissions";
import { getAdministrativeEnvironment } from "@/lib/env/administrative";
import { createAdministrativeSupabaseClient } from "@/lib/supabase/admin";

import { provisionStaffInvitation, StaffProvisioningError } from "./provision";
import {
  grantableRoles,
  inviteStaffSchema,
  membershipIdSchema,
  statusChangeSchema,
  type StaffRole,
} from "./schemas";

export type StaffActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Partial<Record<string, string>>;
};

const forbidden: StaffActionResult = {
  ok: false,
  message: "You do not have permission to manage staff.",
};

async function requireStaffManager() {
  const context = await getAuthorizationContext();
  return hasPermission(context, "STAFF_MANAGE") ? context : null;
}

export async function inviteStaffAction(
  _previous: StaffActionResult | null,
  formData: FormData,
): Promise<StaffActionResult> {
  const context = await requireStaffManager();
  if (!context) return forbidden;

  const parsed = inviteStaffSchema.safeParse({
    email: formData.get("email"),
    firstName: formData.get("firstName"),
    middleName: formData.get("middleName") ?? "",
    lastName: formData.get("lastName"),
    employeeNumber: formData.get("employeeNumber"),
    roles: formData.getAll("roles"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      fieldErrors[field] ??= issue.message;
    }
    return {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors,
    };
  }

  const allowed = grantableRoles(context.activeRoles);
  if (parsed.data.roles.some((role) => !allowed.includes(role))) {
    return {
      ok: false,
      message: "Only a super administrator can grant that role.",
      fieldErrors: { roles: "Remove the super administrator role." },
    };
  }

  const membership = context.staff.activeMembership;
  try {
    const redirectTo = getInvitationRedirectUrl(
      getAdministrativeEnvironment().NEXT_PUBLIC_APP_URL,
      createStaffInvitationState(parsed.data.email),
    );
    await provisionStaffInvitation({
      admin: createAdministrativeSupabaseClient(),
      schoolId: context.activeSchoolId,
      input: parsed.data,
      redirectTo,
      grantedBy: context.activeMembershipId,
      recordAudit: async (membershipId) => {
        const saved = await recordStaffAuditEvent({
          action: "STAFF_INVITED",
          entityType: "school_staff_membership",
          entityId: membershipId,
          membership,
          newValues: {
            role_count: parsed.data.roles.length,
            status: "INVITED",
          },
        });
        if (!saved) throw new Error("Audit event was not recorded.");
      },
    });
  } catch (error) {
    if (error instanceof StaffProvisioningError) {
      const field =
        error.code === "EMAIL_IN_USE"
          ? "email"
          : error.code === "DUPLICATE_EMPLOYEE_NUMBER"
            ? "employeeNumber"
            : undefined;
      return {
        ok: false,
        message: error.message,
        ...(field ? { fieldErrors: { [field]: error.message } } : {}),
      };
    }
    console.error("Staff invitation failed.", { resource: "staff" });
    return { ok: false, message: "The invitation could not be sent." };
  }

  revalidatePath("/dashboard/staff");
  return {
    ok: true,
    message: `Invitation sent to ${parsed.data.email}. They will appear as active once they set their password.`,
  };
}

async function loadTarget(schoolId: string, membershipId: string) {
  const admin = createAdministrativeSupabaseClient();
  const { data } = await admin
    .from("school_staff_memberships")
    .select(
      "id, profile_id, status, staff_role_assignments!staff_role_assignments_membership_id_fkey(role, revoked_at)",
    )
    .eq("id", membershipId)
    .eq("school_id", schoolId)
    .maybeSingle();
  if (!data) return null;
  return {
    ...data,
    roles: data.staff_role_assignments
      .filter((assignment) => assignment.revoked_at === null)
      .map(({ role }) => role as StaffRole),
  };
}

export async function setStaffStatusAction(
  membershipId: string,
  status: "ACTIVE" | "SUSPENDED",
): Promise<StaffActionResult> {
  const context = await requireStaffManager();
  if (!context) return forbidden;
  const parsed = statusChangeSchema.safeParse({ membershipId, status });
  if (!parsed.success) return { ok: false, message: "Unknown request." };

  if (parsed.data.membershipId === context.activeMembershipId) {
    return { ok: false, message: "You cannot change your own access." };
  }
  const target = await loadTarget(
    context.activeSchoolId,
    parsed.data.membershipId,
  );
  if (!target)
    return { ok: false, message: "That staff member was not found." };
  if (target.status !== "ACTIVE" && target.status !== "SUSPENDED") {
    return {
      ok: false,
      message: "Only active or suspended staff can be changed here.",
    };
  }
  if (
    target.roles.includes("SUPER_ADMIN") &&
    !context.activeRoles.includes("SUPER_ADMIN")
  ) {
    return {
      ok: false,
      message:
        "Only a super administrator can change another super administrator.",
    };
  }
  if (target.status === parsed.data.status) {
    return { ok: true, message: "No change was needed." };
  }

  const admin = createAdministrativeSupabaseClient();
  const { error } = await admin
    .from("school_staff_memberships")
    .update({ status: parsed.data.status })
    .eq("id", target.id)
    .eq("school_id", context.activeSchoolId)
    .eq("status", target.status);
  if (error) {
    console.error("Staff status change failed.", { resource: "staff" });
    return { ok: false, message: "The change could not be saved." };
  }

  await recordStaffAuditEvent({
    action:
      parsed.data.status === "SUSPENDED"
        ? "STAFF_SUSPENDED"
        : "STAFF_REACTIVATED",
    entityType: "school_staff_membership",
    entityId: target.id,
    membership: context.staff.activeMembership,
    newValues: { status: parsed.data.status, previous_status: target.status },
  });
  revalidatePath("/dashboard/staff");
  return {
    ok: true,
    message:
      parsed.data.status === "SUSPENDED"
        ? "Access suspended. They are signed out on their next request."
        : "Access restored.",
  };
}

export async function cancelInvitationAction(
  membershipId: string,
): Promise<StaffActionResult> {
  const context = await requireStaffManager();
  if (!context) return forbidden;
  const parsed = membershipIdSchema.safeParse(membershipId);
  if (!parsed.success) return { ok: false, message: "Unknown request." };

  const target = await loadTarget(context.activeSchoolId, parsed.data);
  if (!target) return { ok: false, message: "That invitation was not found." };
  if (target.status !== "INVITED") {
    return {
      ok: false,
      message: "This person has already accepted. Suspend them instead.",
    };
  }
  if (
    target.roles.includes("SUPER_ADMIN") &&
    !context.activeRoles.includes("SUPER_ADMIN")
  ) {
    return {
      ok: false,
      message: "Only a super administrator can cancel that invitation.",
    };
  }

  const admin = createAdministrativeSupabaseClient();
  const { error: rolesError } = await admin
    .from("staff_role_assignments")
    .delete()
    .eq("membership_id", target.id);
  const { error: membershipError } = rolesError
    ? { error: rolesError }
    : await admin
        .from("school_staff_memberships")
        .delete()
        .eq("id", target.id)
        .eq("status", "INVITED");
  if (membershipError) {
    console.error("Invitation cancellation failed.", { resource: "staff" });
    return {
      ok: false,
      message:
        "The invitation could not be cancelled. Remove any teaching assignments for this person first.",
    };
  }

  const { count } = await admin
    .from("school_staff_memberships")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", target.profile_id);
  if (count === 0) {
    await admin.from("profiles").delete().eq("id", target.profile_id);
    await admin.auth.admin.deleteUser(target.profile_id);
  }

  await recordStaffAuditEvent({
    action: "STAFF_INVITATION_CANCELLED",
    entityType: "school_staff_membership",
    entityId: target.id,
    membership: context.staff.activeMembership,
    newValues: { status: "CANCELLED" },
  });
  revalidatePath("/dashboard/staff");
  return {
    ok: true,
    message:
      "Invitation cancelled. You can invite them again with the correct details.",
  };
}
