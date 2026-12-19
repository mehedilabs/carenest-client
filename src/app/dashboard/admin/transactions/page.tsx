import { AdminTransactions } from "@/components/dashboard/admin/admin-transactions";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Transactions | CareNest Admin",
  description:
    "Review CareNest consultation payments, refunds, and Stripe references.",
};

export default async function AdminTransactionsPage() {
  await requireServerRole("ADMIN");
  return <AdminTransactions />;
}
