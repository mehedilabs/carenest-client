import { AdminVerification } from "@/components/dashboard/admin/admin-verification";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Doctor Verification | CareNest Admin",
  description:
    "Review specialist applications, credentials, and license documents for CareNest.",
};

export default async function AdminVerificationPage() {
  await requireServerRole("ADMIN");
  return <AdminVerification />;
}
