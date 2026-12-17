import {
  MailCheck,
  ShieldCheck,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { InviteStaffForm } from "@/components/staff/invite-staff-form";
import { StaffRowActions } from "@/components/staff/staff-row-actions";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePermission } from "@/lib/authorization/guards";
import { hasPermission } from "@/lib/authorization/permissions";
import { listSchoolStaff } from "@/lib/staff/data";
import {
  grantableRoles,
  STAFF_ROLE_DETAILS,
  type MembershipStatus,
} from "@/lib/staff/schemas";

export const metadata: Metadata = { title: "Staff" };

const statusBadge: Record<
  MembershipStatus,
  { label: string; variant: "success" | "info" | "warning" | "neutral" }
> = {
  ACTIVE: { label: "Active", variant: "success" },
  INVITED: { label: "Invitation sent", variant: "info" },
  SUSPENDED: { label: "Suspended", variant: "warning" },
  DISABLED: { label: "Disabled", variant: "neutral" },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Kampala",
});

function formatDate(value: string | null) {
  return value ? dateFormat.format(new Date(value)) : "never";
}

export default async function StaffPage() {
  const context = await requirePermission("STAFF_VIEW");
  const canManage = hasPermission(context, "STAFF_MANAGE");
  const staff = await listSchoolStaff(context.activeSchoolId);
  const stats = [
    { label: "Staff accounts", value: staff.length, icon: UsersRound },
    {
      label: "Active",
      value: staff.filter((member) => member.status === "ACTIVE").length,
      icon: UserRoundCheck,
    },
    {
      label: "Awaiting acceptance",
      value: staff.filter((member) => member.status === "INVITED").length,
      icon: MailCheck,
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="People"
        title="Staff"
        description="Invite teachers and administrators by email, see who has accepted, and manage their access."
        actions={
          <Link
            className={buttonStyles({ variant: "secondary" })}
            href="/dashboard/assignments"
          >
            Teacher assignments
          </Link>
        }
      />

      <div className="stagger grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="glass hover-lift flex items-center gap-4 rounded-2xl p-5"
            >
              <span className="bg-brand-navy text-brand-gold flex size-11 items-center justify-center rounded-xl">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span>
                <span className="text-brand-navy block text-2xl font-extrabold tabular-nums">
                  {stat.value}
                </span>
                <span className="text-muted-foreground block text-xs font-semibold">
                  {stat.label}
                </span>
              </span>
            </div>
          );
        })}
      </div>

      {canManage ? (
        <Card className="glass animate-fade-up">
          <CardHeader>
            <CardTitle>Invite a staff member</CardTitle>
            <CardDescription>
              A teacher who teaches several classes (for example P1, P2, P3 and
              P5) needs only one invitation. Afterwards, add each class and
              subject for them under Teacher assignments, and they will see all
              of them in their workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InviteStaffForm
              grantableRoles={grantableRoles(context.activeRoles)}
            />
          </CardContent>
        </Card>
      ) : null}

      <section aria-labelledby="staff-list-heading" className="space-y-3">
        <h2
          id="staff-list-heading"
          className="text-brand-navy text-lg font-extrabold"
        >
          Everyone with access
        </h2>
        {staff.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No staff yet"
            description="Invited staff appear here as soon as their invitation is sent."
          />
        ) : (
          <Card className="glass overflow-hidden">
            <ul className="stagger divide-border divide-y">
              {staff.map((member) => {
                const badge = statusBadge[member.status];
                const isSelf =
                  member.membershipId === context.activeMembershipId;
                return (
                  <li
                    key={member.membershipId}
                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="bg-brand-gold-soft text-brand-navy flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold"
                      >
                        {member.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("")}
                      </span>
                      <div className="min-w-0">
                        <p className="text-foreground flex flex-wrap items-center gap-2 text-sm font-bold">
                          {member.name}
                          {isSelf ? (
                            <span className="text-muted-foreground text-xs font-medium">
                              (you)
                            </span>
                          ) : null}
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {member.email ?? "No email on file"} ·{" "}
                          {member.employeeNumber}
                        </p>
                        <p className="mt-1 flex flex-wrap gap-1">
                          {member.roles.map((role) => (
                            <span
                              key={role}
                              className="bg-surface-muted text-brand-navy inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold"
                            >
                              <ShieldCheck
                                aria-hidden="true"
                                className="size-3"
                              />
                              {STAFF_ROLE_DETAILS[role].label}
                            </span>
                          ))}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <p className="text-muted-foreground text-xs sm:text-right">
                        {member.status === "INVITED"
                          ? `Invited ${formatDate(member.invitedAt)}`
                          : `Last sign-in ${formatDate(member.lastSignInAt)}`}
                      </p>
                      {canManage && !isSelf ? (
                        <StaffRowActions
                          membershipId={member.membershipId}
                          name={member.name}
                          status={member.status}
                        />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}
