import { ScrollText } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card } from "@/components/ui/card";
import {
  auditTone,
  describeAuditAction,
  describeEntityType,
} from "@/lib/audit/format";
import { requirePermission } from "@/lib/authorization/guards";
import { createAdministrativeSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Audit log" };

const PAGE_SIZE = 100;

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Kampala",
});

const toneDot = {
  danger: "bg-brand-red",
  success: "bg-success",
  neutral: "bg-brand-gold",
} as const;

export default async function AuditPage() {
  const context = await requirePermission("AUDIT_VIEW");
  // The caller's own session: row-level security limits rows to schools
  // where the caller holds AUDIT_VIEW, and the filter keeps the active one.
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, created_at, reason, actor_profile_id")
    .eq("school_id", context.activeSchoolId)
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);

  if (error) {
    console.error("Audit log query failed.", { resource: "audit_logs" });
    throw new Error("The audit log could not be loaded.");
  }

  // Profiles are private to their owner under RLS, so actor names are looked
  // up with the service role, limited to actors in the rows already visible.
  const actorIds = [
    ...new Set(
      data.flatMap((entry) =>
        entry.actor_profile_id ? [entry.actor_profile_id] : [],
      ),
    ),
  ];
  const actorNames = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: actors } = await createAdministrativeSupabaseClient()
      .from("profiles")
      .select("id, first_name, last_name")
      .in("id", actorIds);
    for (const actor of actors ?? []) {
      actorNames.set(actor.id, `${actor.first_name} ${actor.last_name}`);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Accountability"
        title="Audit log"
        description={`The latest ${PAGE_SIZE} recorded actions in this school: sign-ins, staff changes, approvals and publications. Entries cannot be edited or deleted.`}
      />
      {data.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No recorded activity yet"
          description="Actions such as inviting staff or approving marks appear here."
        />
      ) : (
        <Card className="glass overflow-hidden">
          <ol className="stagger divide-border divide-y">
            {data.map((entry) => {
              const actor = entry.actor_profile_id
                ? (actorNames.get(entry.actor_profile_id) ??
                  "Former staff member")
                : "System";
              return (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2.5 shrink-0 rounded-full",
                        toneDot[auditTone(entry.action)],
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-foreground text-sm font-bold">
                        {describeAuditAction(entry.action)}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {actor} · {describeEntityType(entry.entity_type)}
                        {entry.reason ? ` · ${entry.reason}` : ""}
                      </p>
                    </div>
                  </div>
                  <time
                    dateTime={entry.created_at}
                    className="text-muted-foreground pl-5 text-xs tabular-nums sm:pl-0"
                  >
                    {timeFormat.format(new Date(entry.created_at))}
                  </time>
                </li>
              );
            })}
          </ol>
        </Card>
      )}
    </div>
  );
}
