import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Network,
  School,
  Shapes,
  UserPlus,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import aerial from "../../../public/images/school/aerial.webp";
import { CountUp } from "@/components/dashboard/count-up";
import { PageHeader } from "@/components/layout/page-header";
import { requirePermission } from "@/lib/authorization/guards";
import {
  hasAnyPermission,
  type AppPermission,
} from "@/lib/authorization/permissions";
import {
  getSchoolOverview,
  MARK_SHEET_STAGES,
  type MarkSheetStatus,
} from "@/lib/dashboard/overview";
import { cn } from "@/lib/utils/cn";

const stageLabels: Record<MarkSheetStatus, string> = {
  DRAFT: "Being entered",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "In review",
  RETURNED: "Returned",
  APPROVED: "Approved",
  LOCKED: "Locked",
};

const stageColours: Record<MarkSheetStatus, string> = {
  DRAFT: "bg-brand-navy/25",
  SUBMITTED: "bg-brand-navy/60",
  UNDER_REVIEW: "bg-brand-navy",
  RETURNED: "bg-brand-red",
  APPROVED: "bg-brand-gold",
  LOCKED: "bg-success",
};

const termStatusLabel: Record<string, string> = {
  OPEN: "Open",
  MARKS_ENTRY: "Marks entry",
  REVIEW: "Review",
  LOCKED: "Marks locked",
  REPORTS: "Reports",
  CLOSED: "Closed",
  DRAFT: "Draft",
};

type QuickAction = {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  permissions: readonly AppPermission[];
};

const quickActions: QuickAction[] = [
  {
    label: "Invite a teacher",
    description: "Send an email invitation",
    href: "/dashboard/staff",
    icon: UserPlus,
    permissions: ["STAFF_MANAGE"],
  },
  {
    label: "Assign classes",
    description: "Link teachers to classes and subjects",
    href: "/dashboard/assignments",
    icon: Network,
    permissions: ["ASSIGNMENTS_VIEW_ALL", "ASSIGNMENTS_MANAGE"],
  },
  {
    label: "Admit a student",
    description: "Create a learner record",
    href: "/dashboard/students/new",
    icon: GraduationCap,
    permissions: ["STUDENTS_MANAGE"],
  },
  {
    label: "Review marks",
    description: "Approve or return mark sheets",
    href: "/dashboard/marks/review",
    icon: ClipboardCheck,
    permissions: ["MARKS_REVIEW", "MARKS_APPROVE"],
  },
  {
    label: "Report cards",
    description: "Generate and publish reports",
    href: "/dashboard/reports",
    icon: FileText,
    permissions: ["REPORTS_VIEW_ALL", "REPORTS_GENERATE"],
  },
  {
    label: "Academic setup",
    description: "Years, terms, classes, subjects",
    href: "/dashboard/academic",
    icon: Shapes,
    permissions: ["ACADEMIC_CONFIGURATION_VIEW"],
  },
];

export default async function DashboardPage() {
  const context = await requirePermission("DASHBOARD_VIEW");
  const overview = await getSchoolOverview(context.activeSchoolId);
  const school = context.staff.activeMembership.school;

  const totalSheets = MARK_SHEET_STAGES.reduce(
    (sum, stage) => sum + overview.markSheets[stage],
    0,
  );
  const finishedSheets =
    overview.markSheets.APPROVED + overview.markSheets.LOCKED;
  const sheetProgress = totalSheets
    ? Math.round((finishedSheets / totalSheets) * 100)
    : 0;
  const tallestStage = Math.max(
    1,
    ...MARK_SHEET_STAGES.map((stage) => overview.markSheets[stage]),
  );
  const reports = overview.reports ?? { published: 0, inProgress: 0 };
  const reportTotal = reports.published + reports.inProgress;
  const reportProgress = reportTotal ? reports.published / reportTotal : 0;
  const ringLength = 2 * Math.PI * 42;

  const stats = [
    {
      label: "Active students",
      value: overview.activeStudents,
      icon: GraduationCap,
      href: "/dashboard/students",
    },
    {
      label: "Active staff",
      value: overview.activeStaff,
      note: overview.invitedStaff
        ? `${overview.invitedStaff} invitation${overview.invitedStaff === 1 ? "" : "s"} pending`
        : undefined,
      icon: UsersRound,
      href: "/dashboard/staff",
    },
    {
      label: "Classes this year",
      value: overview.activeClasses,
      icon: School,
      href: "/dashboard/academic",
    },
    {
      label: "Subjects",
      value: overview.activeSubjects,
      icon: BookOpen,
      href: "/dashboard/academic",
    },
  ];
  const actions = quickActions.filter((action) =>
    hasAnyPermission(context, action.permissions),
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={school.name}
        title="Administration overview"
        description="Live totals for the school and the current term's progress from marks to report cards."
      />

      {/* Term banner */}
      <section className="bg-brand-navy animate-fade-up relative isolate overflow-hidden rounded-3xl p-6 text-white sm:p-8">
        <Image
          src={aerial}
          alt=""
          fill
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="-z-20 object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="from-brand-navy via-brand-navy/85 absolute inset-0 -z-10 bg-gradient-to-r to-transparent"
        />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-brand-gold text-xs font-bold tracking-[0.18em] uppercase">
              {overview.term
                ? `${overview.term.yearName} · ${termStatusLabel[overview.term.status] ?? overview.term.status}`
                : "No term open yet"}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {overview.term ? overview.term.name : "Set up the school year"}
            </p>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/75">
              {overview.term
                ? `${finishedSheets} of ${totalSheets} mark sheets approved, ${reports.published} report cards published.`
                : "Create an academic year and term under Academic setup to start collecting marks."}
            </p>
          </div>
          <div className="glass-dark w-full rounded-2xl p-4 sm:w-64">
            <div className="flex items-center justify-between text-xs font-semibold text-white/80">
              <span>Marks approved</span>
              <span className="tabular-nums">{sheetProgress}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="bg-brand-gold h-full origin-left rounded-full transition-[width] duration-1000"
                style={{ width: `${sheetProgress}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* KPI cards */}
      <section
        aria-label="School totals"
        className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          const highlight = index === 0;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={cn(
                "group hover-lift relative overflow-hidden rounded-2xl p-5 outline-none focus-visible:ring-3 focus-visible:ring-[var(--focus)]/40",
                highlight
                  ? "from-brand-gold to-brand-gold-strong text-brand-navy bg-gradient-to-br"
                  : "glass",
              )}
            >
              <div className="flex items-start justify-between">
                <span
                  className={cn(
                    "flex size-11 items-center justify-center rounded-xl",
                    highlight
                      ? "bg-brand-navy text-brand-gold"
                      : "bg-brand-navy/5 text-brand-navy",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 opacity-40 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                />
              </div>
              <p className="mt-5 text-3xl font-extrabold tracking-tight">
                {stat.value === null ? "—" : <CountUp value={stat.value} />}
              </p>
              <p
                className={cn(
                  "mt-1 text-sm font-semibold",
                  highlight ? "text-brand-navy/75" : "text-muted-foreground",
                )}
              >
                {stat.label}
              </p>
              {stat.note ? (
                <p className="text-brand-red mt-1 text-xs font-semibold">
                  {stat.note}
                </p>
              ) : null}
            </Link>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Mark sheet pipeline */}
        <section
          aria-labelledby="pipeline-heading"
          className="glass animate-fade-up rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="pipeline-heading"
                className="text-brand-navy text-lg font-extrabold"
              >
                Mark sheets this term
              </h2>
              <p className="text-muted-foreground text-sm">
                Where every class and subject sheet is in the approval flow.
              </p>
            </div>
            <span className="text-brand-navy text-2xl font-extrabold tabular-nums">
              {totalSheets}
            </span>
          </div>
          <ul className="mt-6 grid h-48 grid-cols-6 items-end gap-2 sm:gap-4">
            {MARK_SHEET_STAGES.map((stage, index) => {
              const value = overview.markSheets[stage];
              return (
                <li
                  key={stage}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  <span className="text-brand-navy text-xs font-bold tabular-nums">
                    {value}
                  </span>
                  <span
                    className={cn(
                      "animate-grow-up w-full max-w-12 rounded-t-lg",
                      stageColours[stage],
                    )}
                    style={{
                      height: `${Math.max(4, (value / tallestStage) * 100)}%`,
                      animationDelay: `${index * 80}ms`,
                    }}
                  />
                  <span className="text-muted-foreground text-center text-[10px] leading-tight font-semibold sm:text-xs">
                    {stageLabels[stage]}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Reports ring */}
        <section
          aria-labelledby="reports-heading"
          className="glass animate-fade-up flex flex-col rounded-2xl p-5 [animation-delay:120ms] sm:p-6"
        >
          <h2
            id="reports-heading"
            className="text-brand-navy text-lg font-extrabold"
          >
            Report cards
          </h2>
          <p className="text-muted-foreground text-sm">
            Published to parents this term.
          </p>
          <div className="flex flex-1 items-center justify-center gap-6 py-4">
            <svg
              viewBox="0 0 100 100"
              className="size-36 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                strokeWidth="10"
                className="stroke-brand-navy/10"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                className="stroke-brand-gold transition-[stroke-dashoffset] duration-1000"
                strokeDasharray={ringLength}
                strokeDashoffset={ringLength * (1 - reportProgress)}
              />
            </svg>
            <dl className="grid gap-3">
              <div>
                <dt className="text-muted-foreground text-xs font-semibold">
                  Published
                </dt>
                <dd className="text-brand-navy text-2xl font-extrabold">
                  <CountUp value={reports.published} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-semibold">
                  In progress
                </dt>
                <dd className="text-brand-navy text-2xl font-extrabold">
                  <CountUp value={reports.inProgress} />
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      {actions.length > 0 ? (
        <section aria-labelledby="actions-heading" className="space-y-3">
          <h2
            id="actions-heading"
            className="text-brand-navy text-lg font-extrabold"
          >
            Quick actions
          </h2>
          <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="group glass hover-lift flex items-center gap-4 rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-[var(--focus)]/40"
                >
                  <span className="bg-brand-gold-soft text-brand-navy group-hover:bg-brand-gold flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-foreground block text-sm font-bold">
                      {action.label}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">
                      {action.description}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="text-muted-foreground size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
