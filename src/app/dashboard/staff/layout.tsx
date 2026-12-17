import type { ReactNode } from "react";

import { requirePermission } from "@/lib/authorization/guards";

export default async function StaffLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission("STAFF_VIEW");
  return children;
}
