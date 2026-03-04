import { AdminUsersClient } from "@/components/admin-users-client";
import { getDashboardOverview } from "@/lib/server/repositories/overview-repository";

export default async function DashboardUsersPage() {
  const overview = await getDashboardOverview();

  return <AdminUsersClient members={overview.members} metrics={overview.metrics} />;
}
