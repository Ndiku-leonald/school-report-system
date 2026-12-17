import { z } from "zod";

import { recordSystemAuditEvent } from "./lib/system-audit";
import { getInvitationRedirectUrl } from "../src/lib/auth/invitation-redirect";
import { createStaffInvitationState } from "../src/lib/auth/invitation-state";
import { createAdministrativeSupabaseClient } from "../src/lib/supabase/admin";
import { getAdministrativeEnvironment } from "../src/lib/env/administrative";
import { provisionStaffInvitation } from "../src/lib/staff/provision";
import type { Database } from "../src/types/database.generated";

type StaffRole = Database["public"]["Enums"]["staff_role"];

const allowedRoles = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "HEAD_TEACHER",
  "ACADEMIC_REGISTRAR",
  "CLASS_TEACHER",
  "SUBJECT_TEACHER",
] as const satisfies readonly StaffRole[];

const inputSchema = z.object({
  email: z.string().trim().email(),
  firstName: z.string().trim().min(1).max(100),
  middleName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100),
  employeeNumber: z.string().trim().min(1).max(50),
  schoolId: z.string().uuid(),
  roles: z.array(z.enum(allowedRoles)).min(1),
  redirectUrl: z.string().min(1).optional(),
  allowRemote: z.boolean(),
});

function readArgument(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function isLocalSupabaseUrl(value: string) {
  const { hostname } = new URL(value);
  return hostname === "127.0.0.1" || hostname === "localhost";
}

async function main() {
  if (process.argv.includes("--help")) {
    console.log(
      "Usage: npm run auth:invite-staff -- --email <email> --first-name <name> [--middle-name <name>] --last-name <name> --employee-number <number> --school-id <uuid> --roles <ROLE[,ROLE]> [--redirect-url <url>] [--allow-remote]",
    );
    return;
  }

  const parsedInput = inputSchema.safeParse({
    email: readArgument("email"),
    firstName: readArgument("first-name"),
    middleName: readArgument("middle-name"),
    lastName: readArgument("last-name"),
    employeeNumber: readArgument("employee-number"),
    schoolId: readArgument("school-id"),
    roles: (readArgument("roles") ?? "").split(",").filter(Boolean),
    redirectUrl: readArgument("redirect-url"),
    allowRemote: process.argv.includes("--allow-remote"),
  });
  if (!parsedInput.success) {
    throw new Error(
      `Provisioning input is invalid. Check: ${[
        ...new Set(
          parsedInput.error.issues.map((issue) => String(issue.path[0])),
        ),
      ].join(", ")}.`,
    );
  }
  const input = parsedInput.data;
  const environment = getAdministrativeEnvironment();

  if (
    !isLocalSupabaseUrl(environment.NEXT_PUBLIC_SUPABASE_URL) &&
    !input.allowRemote
  ) {
    throw new Error(
      "Remote provisioning is blocked. Confirm the intended project and rerun with --allow-remote.",
    );
  }

  const admin = createAdministrativeSupabaseClient();
  const invitationState = createStaffInvitationState(input.email);
  const redirectTo = getInvitationRedirectUrl(
    environment.NEXT_PUBLIC_APP_URL,
    invitationState,
    input.redirectUrl,
  );

  await provisionStaffInvitation({
    admin,
    schoolId: input.schoolId,
    input: {
      email: input.email,
      firstName: input.firstName,
      middleName: input.middleName,
      lastName: input.lastName,
      employeeNumber: input.employeeNumber,
      roles: [...new Set(input.roles)],
    },
    redirectTo,
    recordAudit: (membershipId) =>
      recordSystemAuditEvent(admin, {
        action: "STAFF_INVITED",
        schoolId: input.schoolId,
        entityId: membershipId,
        newValues: { role_count: input.roles.length, status: "INVITED" },
      }),
  });

  console.log("Staff invitation provisioned successfully.");
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Staff invitation provisioning failed.",
  );
  process.exitCode = 1;
});
