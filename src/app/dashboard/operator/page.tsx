import { DoctorDashboard } from "@/components/dashboard/doctor-dashboard";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function OperatorDashboardPage() {
  const session = await requireServerRole("OPERATOR");

  return (
    <DoctorDashboard
      userName={session.user.name?.trim() || "Doctor"}
      userEmail={session.user.email}
      operatorVerified={session.user.operatorVerified}
    />
  );
}
