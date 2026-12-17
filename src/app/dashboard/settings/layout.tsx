import type { ReactNode } from "react";

import { requirePermission } from "@/lib/authorization/guards";

export default async function SettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission("SCHOOL_SETTINGS_VIEW");
  return children;
}
