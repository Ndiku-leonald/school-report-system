import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import classroomLesson from "../../../public/images/school/classroom-lesson.webp";
import { SchoolWordmark } from "@/components/brand/school-crest";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="bg-background grid min-h-[100dvh] lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="bg-brand-navy relative isolate hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <Image
          src={classroomLesson}
          alt=""
          fill
          priority
          sizes="45vw"
          className="animate-slow-zoom -z-20 object-cover"
        />
        <div
          aria-hidden="true"
          className="from-brand-navy via-brand-navy/80 to-brand-navy/40 absolute inset-0 -z-10 bg-gradient-to-t"
        />
        <Link
          href="/"
          className="w-fit rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-white/50"
        >
          <SchoolWordmark tone="light" subtitle="Staff workspace" />
        </Link>
        <div className="animate-fade-up max-w-md">
          <p className="text-brand-gold text-xs font-bold tracking-[0.18em] uppercase">
            Staff workspace
          </p>
          <p className="mt-4 text-3xl leading-tight font-extrabold tracking-tight">
            Marks, approvals and report cards in one secure place.
          </p>
          <p className="mt-4 text-sm leading-6 text-white/75">
            Your account, role and school membership are checked every time you
            open the workspace.
          </p>
        </div>
        <p className="text-xs text-white/60">
          Never share passwords or invitation links.
        </p>
      </aside>
      <section className="flex min-h-[100dvh] flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-focus/25 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-semibold outline-none focus-visible:ring-3"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to home
          </Link>
          <span className="lg:hidden">
            <SchoolWordmark subtitle="Staff workspace" />
          </span>
        </div>
        <div className="animate-fade-up flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          {children}
        </div>
      </section>
    </main>
  );
}
