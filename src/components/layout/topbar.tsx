import { LogOut } from "lucide-react";

import { signOutAction } from "@/lib/auth/actions";

type TopbarProps = {
  schoolName: string;
  section: string;
  staffName: string;
  roleLabel?: string;
};

function greeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Africa/Kampala",
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "S"
  );
}

export function Topbar({
  schoolName,
  section,
  staffName,
  roleLabel,
}: TopbarProps) {
  const firstName = staffName.split(/\s+/)[0] ?? staffName;
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Africa/Kampala",
  }).format(new Date());

  return (
    <header className="glass sticky top-0 z-10 flex min-h-18 items-center justify-between gap-4 border-x-0 border-t-0 px-4 py-3 sm:px-6 lg:px-8">
      <div className="min-w-0">
        <p className="text-muted-foreground truncate text-xs font-semibold tracking-wide uppercase">
          <span>{schoolName}</span>
          <span aria-hidden="true"> · </span>
          <span>{section}</span>
        </p>
        <p className="text-brand-navy truncate text-base font-extrabold tracking-tight">
          {greeting()}, {firstName}
          <span className="text-muted-foreground ml-2 hidden text-sm font-medium sm:inline">
            {today}
          </span>
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-3 sm:flex">
          <span className="text-right leading-tight">
            <span className="text-foreground block text-sm font-bold">
              {staffName}
            </span>
            {roleLabel ? (
              <span className="text-muted-foreground block text-xs">
                {roleLabel}
              </span>
            ) : null}
          </span>
          <span
            aria-hidden="true"
            className="bg-brand-gold text-brand-navy flex size-10 items-center justify-center rounded-full text-sm font-extrabold ring-2 ring-white"
          >
            {initials(staffName)}
          </span>
        </div>
        <form action={signOutAction}>
          <button
            type="submit"
            className="text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:ring-focus/30 inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-3"
          >
            <LogOut aria-hidden="true" className="size-4" />
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
