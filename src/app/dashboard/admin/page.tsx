import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await requireServerRole("ADMIN");

  return (
    <AdminDashboard
      userName={session.user.name?.trim() || "Admin"}
      userEmail={session.user.email}
    />
  );
}
