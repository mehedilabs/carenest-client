"use client";

import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  Stethoscope,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import {
  SectionCard,
  StatusBadge,
  SummaryCard,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";

interface PatientAppointment {
  id: string;
  doctor: string;
  specialty: string;
  dateTime: string;
  mode: string;
  fee: string;
  status: "Pending" | "Confirmed" | "Completed" | "Cancelled";
  tone: BadgeTone;
}

const RECENT_APPOINTMENTS: PatientAppointment[] = [
  {
    id: "APT-2048",
    doctor: "Dr. Nusrat Jahan",
    specialty: "Cardiology",
    dateTime: "Dec 19, 2026 · 10:30 AM",
    mode: "Video Consultation",
    fee: "$65.00",
    status: "Confirmed",
    tone: "confirmed",
  },
  {
    id: "APT-2045",
    doctor: "Dr. Tariq Mahmud",
    specialty: "Dermatology",
    dateTime: "Dec 22, 2026 · 03:00 PM",
    mode: "Video Consultation",
    fee: "$50.00",
    status: "Pending",
    tone: "pending",
  },
  {
    id: "APT-2031",
    doctor: "Dr. Farhana Kabir",
    specialty: "General Medicine",
    dateTime: "Dec 10, 2026 · 11:00 AM",
    mode: "Video Consultation",
    fee: "$40.00",
    status: "Completed",
    tone: "completed",
  },
  {
    id: "APT-2019",
    doctor: "Dr. Rafiqul Islam",
    specialty: "Orthopedics",
    dateTime: "Dec 04, 2026 · 05:15 PM",
    mode: "Clinic Visit",
    fee: "$55.00",
    status: "Cancelled",
    tone: "cancelled",
  },
];

const PAYMENT_HISTORY = [
  {
    id: "TXN-8841",
    date: "Dec 16, 2026",
    description: "Consultation — Dr. Nusrat Jahan",
    amount: "$65.00",
    status: "Paid",
  },
  {
    id: "TXN-8810",
    date: "Dec 10, 2026",
    description: "Consultation — Dr. Farhana Kabir",
    amount: "$40.00",
    status: "Paid",
  },
  {
    id: "TXN-8774",
    date: "Nov 28, 2026",
    description: "Follow-up — Dr. Farhana Kabir",
    amount: "$30.00",
    status: "Paid",
  },
];

export function PatientDashboard({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  const handlePlaceholderAction = (label: string) => {
    toast.info(`${label} preview`, {
      description: "This action will be enabled in an upcoming phase.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="border-border bg-card relative overflow-hidden rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <Stethoscope aria-hidden="true" className="size-3.5" />
              CareNest Patient Care
            </span>
            <h1 className="font-heading text-primary mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Welcome back, {userName}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Track your upcoming telehealth consultations, past visits, and
              billing records in one place.
            </p>
          </div>
          <div className="bg-secondary/70 border-border rounded-xl border px-4 py-3 text-xs sm:text-right">
            <p className="text-muted-foreground font-medium">Signed in as</p>
            <p className="text-primary mt-0.5 truncate font-semibold">
              {userEmail}
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard
          title="Total Appointments"
          value="12"
          subtitle="All consultations booked"
          icon={CalendarCheck}
        />
        <SummaryCard
          title="Upcoming Appointments"
          value="2"
          subtitle="Next visit on Dec 19, 2026"
          icon={CalendarClock}
          tone="accent"
        />
        <SummaryCard
          title="Completed Appointments"
          value="9"
          subtitle="Prescriptions & summaries saved"
          icon={CheckCircle2}
        />
      </div>

      {/* Upcoming Consultation Preview */}
      <SectionCard
        title="Upcoming Consultation Preview"
        description="Your next scheduled telehealth session"
        action={<StatusBadge label="Confirmed" tone="confirmed" />}
      >
        <div className="bg-secondary/50 border-border flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-xl">
              <Video aria-hidden="true" className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-primary text-sm font-bold sm:text-base">
                Dr. Nusrat Jahan — Cardiology
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                Dec 19, 2026 at 10:30 AM · Video Consultation (30 mins)
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Booking ID: APT-2048 · Fee: $65.00
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => handlePlaceholderAction("Join consultation")}
            className="w-full shrink-0 sm:w-auto"
          >
            Session Details
          </Button>
        </div>
      </SectionCard>

      {/* Recent Appointments + Payment History */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            id="appointments"
            title="Recent Appointments"
            description="Overview of your recent and upcoming specialist visits"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                    <th className="py-2.5 pr-3">Doctor</th>
                    <th className="py-2.5 pr-3">Date &amp; Time</th>
                    <th className="py-2.5 pr-3">Fee</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {RECENT_APPOINTMENTS.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-3">
                        <p className="text-primary font-semibold">
                          {item.doctor}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {item.specialty} · {item.mode}
                        </p>
                      </td>
                      <td className="text-foreground py-3 pr-3 text-xs sm:text-sm">
                        {item.dateTime}
                      </td>
                      <td className="text-primary py-3 pr-3 font-medium">
                        {item.fee}
                      </td>
                      <td className="py-3 text-right">
                        <StatusBadge label={item.status} tone={item.tone} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>

        <div>
          <SectionCard
            id="payments"
            title="Payment History"
            description="Recent consultation receipts"
            action={
              <CreditCard
                aria-hidden="true"
                className="text-accent size-5 shrink-0"
              />
            }
          >
            <div className="space-y-3">
              {PAYMENT_HISTORY.map((payment) => (
                <div
                  key={payment.id}
                  className="border-border bg-muted/40 flex items-center justify-between gap-3 rounded-xl border p-3"
                >
                  <div className="min-w-0">
                    <p className="text-primary truncate text-sm font-semibold">
                      {payment.description}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {payment.date} · {payment.id}
                    </p>
                    <p className="text-primary mt-1 text-xs font-bold">
                      {payment.amount}{" "}
                      <span className="text-emerald-700 font-medium">
                        ({payment.status})
                      </span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handlePlaceholderAction(`Receipt ${payment.id}`)
                    }
                    aria-label={`Download receipt ${payment.id}`}
                    className="shrink-0 gap-1.5"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    <span className="hidden sm:inline">Receipt</span>
                  </Button>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
