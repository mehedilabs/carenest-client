import { PatientDashboard } from "@/components/dashboard/patient-dashboard";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function PatientDashboardPage() {
  const session = await requireServerRole("USER");

  return (
    <PatientDashboard
      userName={session.user.name?.trim() || "Patient"}
      userEmail={session.user.email}
    />
  );
}
