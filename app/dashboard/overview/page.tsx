import { AdminOverview } from "@/components/admin-overview";
import { requireAdminPageUser } from "@/lib/server/auth";
import { getDashboardOverview } from "@/lib/server/repositories/overview-repository";

export default async function DashboardOverviewPage() {
  const [user, overview] = await Promise.all([
    requireAdminPageUser(),
    getDashboardOverview(),
  ]);

  return <AdminOverview adminName={user.fullName} overview={overview} />;
}
