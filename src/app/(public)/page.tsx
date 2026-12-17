import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ClipboardCheck,
  FileLock2,
  NotebookPen,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import aerial from "../../../public/images/school/aerial.webp";
import campus from "../../../public/images/school/campus.webp";
import celebration from "../../../public/images/school/celebration.webp";
import classroomLesson from "../../../public/images/school/classroom-lesson.webp";
import classroomReading from "../../../public/images/school/classroom-reading.webp";
import pupils from "../../../public/images/school/pupils.webp";

const portals = [
  {
    title: "Teachers",
    description:
      "Enter marks for every class and subject you teach, then submit them for review.",
    href: "/staff-login",
    action: "Open the staff workspace",
    image: classroomLesson,
    alt: "A lesson in progress in a St. Gerald's classroom",
    icon: NotebookPen,
  },
  {
    title: "Administrators",
    description:
      "Invite staff, set up terms and classes, approve marks and publish report cards.",
    href: "/staff-login",
    action: "Sign in to administer",
    image: aerial,
    alt: "Aerial view of the St. Gerald's Academy campus",
    icon: UsersRound,
  },
  {
    title: "Parents",
    description:
      "Use the code and PIN from the school to view your child's published reports.",
    href: "/parent",
    action: "Access a report",
    image: pupils,
    alt: "St. Gerald's pupils in uniform on the school steps",
    icon: FileLock2,
  },
] as const;

const workflow = [
  {
    title: "Marks entered",
    description: "Teachers record marks for their assigned classes.",
    icon: NotebookPen,
  },
  {
    title: "Reviewed & approved",
    description: "The head teacher checks, returns or approves each sheet.",
    icon: ClipboardCheck,
  },
  {
    title: "Reports published",
    description: "Report cards are generated, checked and released.",
    icon: BadgeCheck,
  },
  {
    title: "Parents informed",
    description: "Families view reports privately with their own code.",
    icon: ShieldCheck,
  },
] as const;

export default function LandingPage() {
  return (
    <main>
      {/* Hero */}
      <section className="bg-brand-navy relative isolate flex min-h-[100dvh] items-end overflow-hidden">
        <Image
          src={campus}
          alt="The St. Gerald's Academy campus in Matugga"
          fill
          priority
          sizes="100vw"
          className="animate-slow-zoom -z-20 object-cover"
        />
        <div
          aria-hidden="true"
          className="from-brand-navy via-brand-navy/70 to-brand-navy/20 absolute inset-0 -z-10 bg-gradient-to-t"
        />
        <div
          aria-hidden="true"
          className="from-brand-navy/80 absolute inset-0 -z-10 bg-gradient-to-r to-transparent"
        />

        <div className="mx-auto grid w-full max-w-7xl items-end gap-10 px-4 pt-32 pb-16 sm:px-6 lg:grid-cols-[1.25fr_0.75fr] lg:px-8 lg:pb-24">
          <div className="animate-fade-up max-w-3xl">
            <p className="text-brand-gold text-xs font-bold tracking-[0.2em] uppercase">
              St. Gerald&apos;s Primary &amp; Kindergarten · Matugga
            </p>
            <h1 className="mt-5 text-4xl leading-[1.04] font-extrabold tracking-[-0.035em] text-white sm:text-6xl lg:text-7xl">
              Every child&apos;s progress, recorded with care.
            </h1>
            <p className="mt-6 max-w-[58ch] text-base leading-7 text-white/80 sm:text-lg">
              The school&apos;s private portal for marks, approvals and report
              cards, from the classroom to the family at home.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/staff-login"
                className="bg-brand-gold text-brand-navy hover:bg-brand-gold-strong inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold shadow-lg shadow-black/20 transition-all outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-white/50"
              >
                Staff sign in
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                href="/parent"
                className="glass-dark inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold text-white transition-all outline-none hover:-translate-y-0.5 hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/50"
              >
                Access a student report
              </Link>
            </div>
          </div>

          <ol
            aria-label="How reports reach families"
            className="glass-dark animate-fade-up stagger hidden rounded-2xl p-3 text-white [animation-delay:200ms] lg:grid"
          >
            {workflow.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-white/8"
                >
                  <span className="bg-brand-gold text-brand-navy flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">
                      {index + 1}. {step.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-white/70">
                      {step.description}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Portals */}
      <section
        aria-labelledby="portals-heading"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
      >
        <div className="max-w-2xl">
          <p className="text-brand-red text-xs font-bold tracking-[0.18em] uppercase">
            One portal, three doors
          </p>
          <h2
            id="portals-heading"
            className="text-brand-navy mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl"
          >
            Built for the people who make St. Gerald&apos;s work.
          </h2>
        </div>
        <div className="stagger mt-12 grid gap-6 md:grid-cols-3">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.title}
                href={portal.href}
                className="group hover-lift border-border relative flex flex-col overflow-hidden rounded-2xl border bg-white outline-none focus-visible:ring-3 focus-visible:ring-[var(--focus)]/40"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={portal.image}
                    alt={portal.alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="bg-brand-gold text-brand-navy absolute top-4 left-4 flex size-10 items-center justify-center rounded-xl shadow-md">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-brand-navy text-xl font-extrabold">
                    {portal.title}
                  </h3>
                  <p className="text-muted-foreground mt-2 flex-1 text-sm leading-6">
                    {portal.description}
                  </p>
                  <span className="text-brand-red mt-5 inline-flex items-center gap-1.5 text-sm font-bold">
                    {portal.action}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Workflow */}
      <section
        aria-labelledby="workflow-heading"
        className="bg-brand-navy relative overflow-hidden text-white"
      >
        <div
          aria-hidden="true"
          className="bg-brand-gold/15 absolute -top-32 -right-24 size-96 rounded-full blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2
            id="workflow-heading"
            className="max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl"
          >
            From the mark book to the report card.
          </h2>
          <ol className="stagger mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflow.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="hover-lift rounded-2xl border border-white/10 bg-white/5 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="bg-brand-gold text-brand-navy flex size-11 items-center justify-center rounded-xl">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="font-mono text-sm text-white/40">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/70">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* School life */}
      <section
        aria-labelledby="school-heading"
        className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28"
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="relative col-span-2 aspect-[16/8] overflow-hidden rounded-2xl">
            <Image
              src={classroomReading}
              alt="Pupils reading together in class"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image
              src={celebration}
              alt="A school celebration at St. Gerald's"
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="bg-brand-gold text-brand-navy flex aspect-[4/3] flex-col justify-end rounded-2xl p-5">
            <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              A legacy of success.
            </p>
            <p className="mt-1 text-sm font-semibold">A future of promise.</p>
          </div>
        </div>
        <div>
          <p className="text-brand-red text-xs font-bold tracking-[0.18em] uppercase">
            Private by design
          </p>
          <h2
            id="school-heading"
            className="text-brand-navy mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl"
          >
            Your child&apos;s results stay between the school and your family.
          </h2>
          <ul className="mt-8 grid gap-4">
            {[
              "Only invited staff can sign in, and each teacher sees only the classes they teach.",
              "Every approval and publication is recorded in the school's audit log.",
              "Parents see only published reports, using a code and PIN issued by the school.",
            ].map((point) => (
              <li key={point} className="flex gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-brand-red mt-0.5 size-5 shrink-0"
                />
                <span className="text-muted-foreground text-sm leading-6">
                  {point}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground mt-8 text-sm leading-6">
            Only authorised users may access academic information.
          </p>
        </div>
      </section>
    </main>
  );
}
