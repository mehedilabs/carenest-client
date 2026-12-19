import { redirect } from "next/navigation";

import { AdminOverview } from "@/components/dashboard/admin/admin-overview";
import { ADMIN_ROUTE_PATHS } from "@/lib/admin-routes";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Overview | CareNest",
  description:
    "Live CareNest platform overview for membership, verification, appointments, and revenue.",
};

const LEGACY_SECTION_DESTINATIONS: Record<string, string> = {
  verification: ADMIN_ROUTE_PATHS.verification,
  users: ADMIN_ROUTE_PATHS.users,
  appointments: ADMIN_ROUTE_PATHS.appointments,
  transactions: ADMIN_ROUTE_PATHS.transactions,
};

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await requireServerRole("ADMIN");
  const params = await searchParams;
  const rawSection = params.section;
  const section = (Array.isArray(rawSection) ? rawSection[0] : rawSection)
    ?.trim()
    .toLowerCase();
  const legacyDestination = section
    ? LEGACY_SECTION_DESTINATIONS[section]
    : undefined;

  if (legacyDestination) {
    redirect(legacyDestination);
  }

  return (
    <AdminOverview userName={session.user.name?.trim() || "Admin"} />
  );
}
