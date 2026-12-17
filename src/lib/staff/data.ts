import "server-only";

import { createAdministrativeSupabaseClient } from "@/lib/supabase/admin";

import type { MembershipStatus, StaffRole } from "./schemas";

export type StaffMember = {
  membershipId: string;
  profileId: string;
  name: string;
  email: string | null;
  employeeNumber: string;
  status: MembershipStatus;
  roles: StaffRole[];
  invitedAt: string | null;
  lastSignInAt: string | null;
  joinedAt: string | null;
};

/**
 * Lists every staff membership of one school. Callers must have verified
 * STAFF_VIEW for that school: the service-role client bypasses RLS, so the
 * school filter here is the boundary.
 */
export async function listSchoolStaff(
  schoolId: string,
): Promise<StaffMember[]> {
  const admin = createAdministrativeSupabaseClient();
  const { data, error } = await admin
    .from("school_staff_memberships")
    .select(
      "id, profile_id, employee_number, status, joined_at, created_at, profiles(first_name, middle_name, last_name), staff_role_assignments!staff_role_assignments_membership_id_fkey(role, revoked_at)",
    )
    .eq("school_id", schoolId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Staff list query failed.", { resource: "staff" });
    throw new Error("The staff list could not be loaded.");
  }

  const profileIds = new Set(data.map((row) => row.profile_id));
  const accounts = new Map<
    string,
    {
      email: string | null;
      invitedAt: string | null;
      lastSignInAt: string | null;
    }
  >();
  for (let page = 1; profileIds.size > accounts.size; page += 1) {
    const { data: users, error: usersError } = await admin.auth.admin.listUsers(
      { page, perPage: 1000 },
    );
    if (usersError) {
      console.error("Staff account lookup failed.", { resource: "auth" });
      break;
    }
    for (const user of users.users) {
      if (profileIds.has(user.id)) {
        accounts.set(user.id, {
          email: user.email ?? null,
          invitedAt: user.invited_at ?? null,
          lastSignInAt: user.last_sign_in_at ?? null,
        });
      }
    }
    if (users.users.length < 1000) break;
  }

  return data.map((row) => {
    const profile = row.profiles;
    const name = profile
      ? [profile.first_name, profile.middle_name, profile.last_name]
          .filter(Boolean)
          .join(" ")
      : "Unnamed staff member";
    const account = accounts.get(row.profile_id);
    return {
      membershipId: row.id,
      profileId: row.profile_id,
      name,
      email: account?.email ?? null,
      employeeNumber: row.employee_number,
      status: row.status,
      roles: row.staff_role_assignments
        .filter((assignment) => assignment.revoked_at === null)
        .map(({ role }) => role),
      invitedAt: account?.invitedAt ?? null,
      lastSignInAt: account?.lastSignInAt ?? null,
      joinedAt: row.joined_at,
    };
  });
}
