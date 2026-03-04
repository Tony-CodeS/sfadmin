import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin-shell";
import { requireAdminPageUser } from "@/lib/server/auth";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAdminPageUser();

  return <AdminShell user={user}>{children}</AdminShell>;
}
