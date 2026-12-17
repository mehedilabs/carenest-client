import { redirect } from "next/navigation";

import { getDashboardPathForRole } from "@/lib/role-routes";
import { requireServerSession } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function DashboardIndexPage() {
  const session = await requireServerSession();
  redirect(getDashboardPathForRole(session.user.role));
}
