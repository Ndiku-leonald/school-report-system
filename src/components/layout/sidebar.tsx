import { LockKeyhole } from "lucide-react";
import Link from "next/link";

import { SchoolWordmark } from "@/components/brand/school-crest";
import { NavLink } from "@/components/layout/nav-link";
import type { NavigationItem } from "@/types/navigation";

type SidebarProps = {
  navigation: NavigationItem[];
  section: string;
};

function NavigationList({ navigation }: { navigation: NavigationItem[] }) {
  const items = navigation;
  const hrefs = items.map((item) => item.href);
  const seen = new Set<string>();

  return (
    <ul className="grid gap-1">
      {items.map((item) => {
        if (seen.has(item.href)) return null;
        seen.add(item.href);
        const Icon = item.icon;
        return (
          <li key={item.label}>
            <NavLink href={item.href} siblings={hrefs}>
              <Icon aria-hidden="true" className="size-[18px] shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar({ navigation, section }: SidebarProps) {
  return (
    <aside className="bg-brand-navy relative z-20 text-white lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col">
      <div
        aria-hidden="true"
        className="from-brand-navy-soft/60 pointer-events-none absolute inset-0 bg-gradient-to-b to-transparent"
      />
      <div className="relative flex min-h-18 items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <Link
          href="/"
          className="min-w-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-white/40"
        >
          <SchoolWordmark tone="light" subtitle={section} />
        </Link>
      </div>

      <nav
        aria-label="Workspace navigation"
        className="relative hidden flex-1 overflow-y-auto p-3 lg:block"
      >
        <NavigationList navigation={navigation} />
      </nav>

      <details className="group relative p-3 lg:hidden">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-xl px-3 text-sm font-semibold text-white outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/40">
          Workspace navigation
          <span className="text-xs text-white/60 group-open:hidden">Open</span>
          <span className="hidden text-xs text-white/60 group-open:inline">
            Close
          </span>
        </summary>
        <nav aria-label="Mobile workspace navigation" className="pt-2">
          <NavigationList navigation={navigation} />
        </nav>
      </details>

      <div className="relative hidden border-t border-white/10 p-4 lg:block">
        <div className="flex gap-3 rounded-xl bg-white/5 p-3">
          <LockKeyhole
            aria-hidden="true"
            className="text-brand-gold mt-0.5 size-4 shrink-0"
          />
          <p className="text-xs leading-5 text-white/65">
            Your session and school membership are verified on every request.
          </p>
        </div>
      </div>
    </aside>
  );
}
