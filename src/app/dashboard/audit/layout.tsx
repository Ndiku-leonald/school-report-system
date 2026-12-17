import type { ReactNode } from "react";

import { requirePermission } from "@/lib/authorization/guards";

export default async function AuditLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission("AUDIT_VIEW");
  return children;
}
