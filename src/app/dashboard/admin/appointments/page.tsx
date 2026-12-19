import { AdminAppointments } from "@/components/dashboard/admin/admin-appointments";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Appointments | CareNest Admin",
  description:
    "Inspect CareNest consultations, schedules, visit modes, and linked payment states.",
};

export default async function AdminAppointmentsPage() {
  await requireServerRole("ADMIN");
  return <AdminAppointments />;
}
