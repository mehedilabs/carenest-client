import { ProfilePage } from "@/components/dashboard/profile-page";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Profile | CareNest",
  description: "Manage your CareNest administrator profile.",
};

export default async function AdminProfilePage() {
  await requireServerRole("ADMIN");
  return <ProfilePage role="ADMIN" />;
}
