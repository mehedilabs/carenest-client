import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireServerRole("ADMIN");
  return children;
}
