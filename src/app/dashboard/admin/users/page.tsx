import { AdminUsers } from "@/components/dashboard/admin/admin-users";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Users & Access | CareNest Admin",
  description:
    "Manage CareNest accounts, roles, doctor verification, and account suspension.",
};

export default async function AdminUsersPage() {
  const session = await requireServerRole("ADMIN");
  return <AdminUsers currentUserEmail={session.user.email} />;
}
