import Link from "next/link";
import type { ReactNode } from "react";

import {
  SCHOOL_NAME,
  SCHOOL_WEBSITE,
  SchoolWordmark,
} from "@/components/brand/school-crest";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background min-h-[100dvh]">
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label={`${SCHOOL_NAME} home`}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-white/50"
          >
            <SchoolWordmark tone="light" />
          </Link>
          <nav
            aria-label="Public navigation"
            className="flex items-center gap-1 sm:gap-2"
          >
            <Link
              href="/parent"
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-white/85 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40 sm:inline-flex"
            >
              Parent access
            </Link>
            <Link
              href="/staff-login"
              className="bg-brand-gold text-brand-navy hover:bg-brand-gold-strong rounded-lg px-3.5 py-2 text-sm font-bold shadow-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-white/50"
            >
              Staff sign in
            </Link>
          </nav>
        </div>
      </header>
      {children}
      <footer className="bg-brand-navy text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr] lg:px-8">
          <div>
            <SchoolWordmark tone="light" />
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">
              The official results and report-card portal of St. Gerald&apos;s
              Primary &amp; Kindergarten, Matugga.
            </p>
          </div>
          <div>
            <p className="text-brand-gold text-xs font-bold tracking-[0.16em] uppercase">
              Portals
            </p>
            <ul className="mt-3 grid gap-2 text-sm">
              <li>
                <Link
                  className="text-white/80 hover:text-white"
                  href="/staff-login"
                >
                  Staff workspace
                </Link>
              </li>
              <li>
                <Link className="text-white/80 hover:text-white" href="/parent">
                  Parent report access
                </Link>
              </li>
              <li>
                <Link
                  className="text-white/80 hover:text-white"
                  href="/forgot-password"
                >
                  Reset a staff password
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-brand-gold text-xs font-bold tracking-[0.16em] uppercase">
              The school
            </p>
            <ul className="mt-3 grid gap-2 text-sm">
              <li>
                <a
                  className="text-white/80 hover:text-white"
                  href={SCHOOL_WEBSITE}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit stgacademy.ac.ug
                </a>
              </li>
              <li className="text-white/60">Matugga, Wakiso, Uganda</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/50 sm:px-6 lg:px-8">
            © {new Date().getFullYear()} {SCHOOL_NAME}. Academic information is
            private and available only to authorised staff and verified parents.
          </p>
        </div>
      </footer>
    </div>
  );
}
