import { AdminWebsiteReviews } from "@/components/dashboard/admin/admin-website-reviews";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Website Reviews | CareNest Admin",
  description:
    "Moderate CareNest platform reviews submitted by patients and doctors.",
};

export default async function AdminWebsiteReviewsPage() {
  await requireServerRole("ADMIN");
  return <AdminWebsiteReviews />;
}
