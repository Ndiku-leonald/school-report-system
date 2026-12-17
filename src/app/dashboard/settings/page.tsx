import { ExternalLink, Globe2, KeyRound, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SCHOOL_WEBSITE, SchoolCrest } from "@/components/brand/school-crest";
import { PageHeader } from "@/components/layout/page-header";
import { SchoolProfileForm } from "@/components/settings/school-profile-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePermission } from "@/lib/authorization/guards";
import { hasPermission } from "@/lib/authorization/permissions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const context = await requirePermission("SCHOOL_SETTINGS_VIEW");
  const school = context.staff.activeMembership.school;
  const canManage = hasPermission(context, "SCHOOL_SETTINGS_MANAGE");

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="School"
        title="Settings"
        description="The school details printed on report cards and shown across the portal."
      />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <Card className="glass animate-fade-up">
          <CardHeader>
            <CardTitle>School profile</CardTitle>
            <CardDescription>
              School code {school.school_code} · time zone {school.timezone}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SchoolProfileForm
              canManage={canManage}
              school={{
                name: school.name,
                address: school.address,
                phone: school.phone,
                email: school.email,
              }}
            />
          </CardContent>
        </Card>
        <div className="stagger grid content-start gap-4">
          <div className="bg-brand-navy relative overflow-hidden rounded-2xl p-6 text-white">
            <div
              aria-hidden="true"
              className="bg-brand-gold/25 absolute -top-10 -right-10 size-40 rounded-full blur-2xl"
            />
            <SchoolCrest size={56} />
            <p className="mt-4 text-lg font-extrabold">{school.name}</p>
            <p className="text-sm text-white/70">
              {school.address ?? "Address not set"}
            </p>
            <a
              href={SCHOOL_WEBSITE}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-gold mt-4 inline-flex items-center gap-1.5 text-sm font-bold hover:underline"
            >
              <Globe2 aria-hidden="true" className="size-4" />
              School website
              <ExternalLink aria-hidden="true" className="size-3.5" />
            </a>
          </div>
          <div className="glass flex items-start gap-3 rounded-2xl p-5">
            <KeyRound
              aria-hidden="true"
              className="text-brand-red mt-0.5 size-5"
            />
            <span>
              <span className="text-foreground block text-sm font-bold">
                Changing your password
              </span>
              <span className="text-muted-foreground block text-xs leading-5">
                Sign out, then choose &ldquo;Forgot your password?&rdquo; on the
                sign-in page. We email you a secure reset link.
              </span>
            </span>
          </div>
          {hasPermission(context, "AUDIT_VIEW") ? (
            <Link
              href="/dashboard/audit"
              className="glass hover-lift flex items-start gap-3 rounded-2xl p-5"
            >
              <ShieldCheck
                aria-hidden="true"
                className="text-brand-red mt-0.5 size-5"
              />
              <span>
                <span className="text-foreground block text-sm font-bold">
                  Audit log
                </span>
                <span className="text-muted-foreground block text-xs leading-5">
                  See who changed what, and when.
                </span>
              </span>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
