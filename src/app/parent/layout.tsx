import { ArrowLeft, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import pupils from "../../../public/images/school/pupils.webp";
import { SCHOOL_NAME, SchoolWordmark } from "@/components/brand/school-crest";

export default function ParentLayout({ children }: { children: ReactNode }) {
  return (
    <main className="bg-background min-h-[100dvh]">
      <header className="bg-brand-navy text-white">
        <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            aria-label={`${SCHOOL_NAME} home`}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-white/50"
          >
            <SchoolWordmark tone="light" subtitle="Parent report access" />
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white/80 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Home
            </Link>
            <form action="/parent/api/logout" method="post">
              <button
                type="submit"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-white/80 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[0.85fr_1.15fr] md:items-start lg:gap-16">
        <aside className="animate-fade-up">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-[0_30px_60px_-40px_var(--shadow-color)]">
            <Image
              src={pupils}
              alt="St. Gerald's pupils on the school steps"
              fill
              priority
              sizes="(min-width: 768px) 40vw, 100vw"
              className="object-cover"
            />
            <span className="glass text-brand-navy absolute bottom-3 left-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold">
              <ShieldCheck
                aria-hidden="true"
                className="text-brand-red size-4"
              />
              Private report access
            </span>
          </div>
          <p className="text-brand-red mt-8 text-xs font-bold tracking-[0.16em] uppercase">
            Private report access
          </p>
          <h1 className="text-brand-navy mt-3 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            View a student&apos;s published reports.
          </h1>
          <p className="text-muted-foreground mt-4 text-base leading-7">
            Sign in with the one-time access code and PIN issued by the school.
            Only published report-card artifacts for an eligible student are
            available here.
          </p>
        </aside>
        <div className="animate-fade-up [animation-delay:120ms]">
          {children}
        </div>
      </div>
    </main>
  );
}
