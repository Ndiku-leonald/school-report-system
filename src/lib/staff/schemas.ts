import { z } from "zod";

import type { Database } from "@/types/database.generated";

export type StaffRole = Database["public"]["Enums"]["staff_role"];
export type MembershipStatus = Database["public"]["Enums"]["membership_status"];

export const STAFF_ROLES = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "HEAD_TEACHER",
  "ACADEMIC_REGISTRAR",
  "CLASS_TEACHER",
  "SUBJECT_TEACHER",
] as const satisfies readonly StaffRole[];

export const STAFF_ROLE_DETAILS: Record<
  StaffRole,
  { label: string; description: string }
> = {
  SUPER_ADMIN: {
    label: "Super administrator",
    description: "Full control of the school workspace, including staff.",
  },
  SCHOOL_ADMIN: {
    label: "School administrator",
    description: "Runs school setup, staff, students and reports.",
  },
  HEAD_TEACHER: {
    label: "Head teacher",
    description: "School-wide results, approvals and report review.",
  },
  ACADEMIC_REGISTRAR: {
    label: "Academic registrar",
    description: "Years, terms, classes, subjects and students.",
  },
  CLASS_TEACHER: {
    label: "Class teacher",
    description: "Full results and comments for their own class.",
  },
  SUBJECT_TEACHER: {
    label: "Subject teacher",
    description: "Enters marks for assigned classes and subjects.",
  },
};

/** The most senior role's label, for the workspace header. */
export function roleLabelFor(roles: readonly StaffRole[]): string | undefined {
  const highest = STAFF_ROLES.find((role) => roles.includes(role));
  return highest ? STAFF_ROLE_DETAILS[highest].label : undefined;
}

/** Roles an actor may grant: only a super administrator may create another. */
export function grantableRoles(actorRoles: readonly StaffRole[]): StaffRole[] {
  return actorRoles.includes("SUPER_ADMIN")
    ? [...STAFF_ROLES]
    : STAFF_ROLES.filter((role) => role !== "SUPER_ADMIN");
}

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}.`)
    .max(100, `The ${label} is too long.`);

export const inviteStaffSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(254),
  firstName: name("first name"),
  middleName: z
    .string()
    .trim()
    .max(100, "The middle name is too long.")
    .transform((value) => value || undefined)
    .optional(),
  lastName: name("last name"),
  employeeNumber: z
    .string()
    .trim()
    .min(1, "Enter a staff number.")
    .max(50, "The staff number is too long.")
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9._/-]*$/,
      "Use letters, numbers, dots, dashes or slashes for the staff number.",
    ),
  roles: z
    .array(z.enum(STAFF_ROLES))
    .min(1, "Choose at least one role.")
    .max(STAFF_ROLES.length)
    .transform((roles) => [...new Set(roles)]),
});

export type InviteStaffInput = z.infer<typeof inviteStaffSchema>;

export const membershipIdSchema = z.string().uuid("Unknown staff member.");

export const statusChangeSchema = z.object({
  membershipId: membershipIdSchema,
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});
