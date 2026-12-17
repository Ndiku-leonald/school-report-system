import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.generated";

import type { InviteStaffInput } from "./schemas";

export type StaffProvisioningErrorCode =
  | "SCHOOL_NOT_FOUND"
  | "DUPLICATE_EMPLOYEE_NUMBER"
  | "EMAIL_IN_USE"
  | "INVITE_FAILED"
  | "PERSIST_FAILED"
  | "LOOKUP_FAILED";

export class StaffProvisioningError extends Error {
  constructor(
    readonly code: StaffProvisioningErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "StaffProvisioningError";
  }
}

type ProvisionOptions = {
  admin: SupabaseClient<Database>;
  schoolId: string;
  input: InviteStaffInput;
  redirectTo: string;
  /** Membership id of the staff member granting the roles, when known. */
  grantedBy?: string | null;
  recordAudit: (membershipId: string) => Promise<void>;
};

/**
 * Creates the Auth invitation (which sends the email), profile, INVITED
 * membership and role assignments. Any failure after the Auth user exists
 * removes everything created, so a retry starts clean.
 */
export async function provisionStaffInvitation({
  admin,
  schoolId,
  input,
  redirectTo,
  grantedBy = null,
  recordAudit,
}: ProvisionOptions) {
  const { data: school, error: schoolError } = await admin
    .from("schools")
    .select("id")
    .eq("id", schoolId)
    .eq("is_active", true)
    .maybeSingle();
  if (schoolError) {
    throw new StaffProvisioningError(
      "LOOKUP_FAILED",
      "The school could not be checked.",
    );
  }
  if (!school) {
    throw new StaffProvisioningError(
      "SCHOOL_NOT_FOUND",
      "The selected active school was not found.",
    );
  }

  const { data: duplicate, error: duplicateError } = await admin
    .from("school_staff_memberships")
    .select("id")
    .eq("school_id", schoolId)
    .eq("employee_number", input.employeeNumber)
    .maybeSingle();
  if (duplicateError) {
    throw new StaffProvisioningError(
      "LOOKUP_FAILED",
      "Existing staff membership checks could not be completed.",
    );
  }
  if (duplicate) {
    throw new StaffProvisioningError(
      "DUPLICATE_EMPLOYEE_NUMBER",
      "That staff number already belongs to someone in this school.",
    );
  }

  const { data: invite, error: inviteError } =
    await admin.auth.admin.inviteUserByEmail(input.email, {
      data: {
        first_name: input.firstName,
        last_name: input.lastName,
        ...(input.middleName ? { middle_name: input.middleName } : {}),
      },
      redirectTo,
    });

  if (inviteError || !invite.user) {
    const alreadyRegistered =
      inviteError?.code === "email_exists" ||
      /already (been )?registered/i.test(inviteError?.message ?? "");
    throw alreadyRegistered
      ? new StaffProvisioningError(
          "EMAIL_IN_USE",
          "That email address already has an account.",
        )
      : new StaffProvisioningError(
          "INVITE_FAILED",
          "The invitation email could not be sent.",
        );
  }

  const userId = invite.user.id;
  let membershipId: string | null = null;
  let completed = false;

  try {
    const { error: profileError } = await admin.from("profiles").insert({
      id: userId,
      first_name: input.firstName,
      last_name: input.lastName,
      middle_name: input.middleName,
    });
    if (profileError) throw profileError;

    const { data: membership, error: membershipError } = await admin
      .from("school_staff_memberships")
      .insert({
        school_id: schoolId,
        profile_id: userId,
        employee_number: input.employeeNumber,
        status: "INVITED",
      })
      .select("id")
      .single();
    if (membershipError) throw membershipError;
    membershipId = membership.id;

    const { error: rolesError } = await admin
      .from("staff_role_assignments")
      .insert(
        input.roles.map((role) => ({
          membership_id: membership.id,
          role,
          granted_by: grantedBy,
        })),
      );
    if (rolesError) throw rolesError;

    await recordAudit(membership.id);
    completed = true;
    return { membershipId: membership.id };
  } catch {
    throw new StaffProvisioningError(
      "PERSIST_FAILED",
      "The staff record could not be saved, so the invitation was cancelled.",
    );
  } finally {
    if (!completed) {
      if (membershipId) {
        await admin
          .from("staff_role_assignments")
          .delete()
          .eq("membership_id", membershipId);
        await admin
          .from("school_staff_memberships")
          .delete()
          .eq("id", membershipId);
      }
      await admin.from("profiles").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
    }
  }
}
