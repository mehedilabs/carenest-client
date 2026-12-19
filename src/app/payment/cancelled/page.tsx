import { PaymentResultPage } from "@/components/dashboard/payment-result-page";
import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Payment Cancelled | CareNest",
};

export default async function PaymentCancelledPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireServerRole("USER");
  const params = await searchParams;
  const rawAppointmentId = params.appointmentId;
  const appointmentId = Array.isArray(rawAppointmentId)
    ? rawAppointmentId[0] ?? ""
    : rawAppointmentId ?? "";

  return <PaymentResultPage appointmentId={appointmentId} mode="cancelled" />;
}
