"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

type NavLinkProps = {
  href: string;
  /** Every navigation href, so only the most specific match is active. */
  siblings: readonly string[];
  children: ReactNode;
};

export function isActiveNavigationHref(
  pathname: string,
  href: string,
  siblings: readonly string[],
) {
  const matches = (candidate: string) =>
    pathname === candidate || pathname.startsWith(`${candidate}/`);
  if (!matches(href)) return false;
  return !siblings.some(
    (other) => other.length > href.length && matches(other),
  );
}

export function NavLink({ href, siblings, children }: NavLinkProps) {
  const pathname = usePathname();
  const active = isActiveNavigationHref(pathname, href, siblings);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-3 focus-visible:ring-white/40",
        active
          ? "bg-brand-gold text-brand-navy shadow-[0_8px_24px_-12px_rgba(243,205,24,0.8)]"
          : "text-white/70 hover:translate-x-0.5 hover:bg-white/10 hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}
