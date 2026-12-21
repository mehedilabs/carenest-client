import { SupportTicketsPanel } from "@/components/dashboard/support-tickets-panel";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Support Tickets | CareNest Admin",
  description: "Manage CareNest support conversations.",
};

export default async function AdminSupportTicketsPage() {
  await requireServerRole("ADMIN");
  return <SupportTicketsPanel role="ADMIN" />;
}
