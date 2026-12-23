import { Suspense } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { normalizeUserRole } from "@/lib/role-routes";
import { requireServerSession } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireServerSession();

  const role = normalizeUserRole(session.user.role);
  const user = {
    name: session.user.name?.trim() || "CareNest User",
    email: session.user.email,
    image: session.user.image ?? null,
    role,
    operatorVerified: Boolean(session.user.operatorVerified),
    isDemoAdmin:
      role === "ADMIN" &&
      Boolean((session.user as { isDemoAdmin?: unknown }).isDemoAdmin),
  };

  return (
    <Suspense fallback={null}>
      <DashboardShell user={user}>{children}</DashboardShell>
    </Suspense>
  );
}
