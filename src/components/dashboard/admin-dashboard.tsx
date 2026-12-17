"use client";

import {
  Activity,
  CalendarCheck,
  CreditCard,
  DollarSign,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react";

import {
  SectionCard,
  StatusBadge,
  SummaryCard,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";

const DOCTOR_VERIFICATION_LIST = [
  {
    name: "Dr. Imran Chowdhury",
    specialty: "Neurology · BMDC #A-49201",
    submitted: "Dec 16, 2026",
    status: "Pending Approval",
    tone: "pending" as BadgeTone,
  },
  {
    name: "Dr. Tasnim Akter",
    specialty: "Pediatrics · BMDC #A-51084",
    submitted: "Dec 15, 2026",
    status: "Pending Approval",
    tone: "pending" as BadgeTone,
  },
  {
    name: "Dr. Nusrat Jahan",
    specialty: "Cardiology · BMDC #A-38712",
    submitted: "Dec 12, 2026",
    status: "Verified",
    tone: "completed" as BadgeTone,
  },
];

const RECENT_ACTIVITY = [
  {
    id: "ACT-1",
    title: "New doctor application submitted",
    detail: "Dr. Imran Chowdhury (Neurology) awaiting credential review",
    time: "18 mins ago",
  },
  {
    id: "ACT-2",
    title: "Appointment confirmed",
    detail: "Amina Rahman booked Cardiology video consultation",
    time: "1 hour ago",
  },
  {
    id: "ACT-3",
    title: "Consultation payment settled",
    detail: "TXN-8841 ($65.00) processed for Dr. Nusrat Jahan",
    time: "3 hours ago",
  },
  {
    id: "ACT-4",
    title: "New patient registered",
    detail: "Kamrul Hasan joined via email registration",
    time: "5 hours ago",
  },
];

const APPOINTMENT_OVERVIEW = [
  {
    id: "APT-3104",
    patient: "Kamrul Hasan",
    doctor: "Dr. Nusrat Jahan",
    dateTime: "Dec 19, 2026 · 10:30 AM",
    status: "Confirmed",
    tone: "confirmed" as BadgeTone,
  },
  {
    id: "APT-3102",
    patient: "Sadia Afrin",
    doctor: "Dr. Tariq Mahmud",
    dateTime: "Dec 22, 2026 · 03:00 PM",
    status: "Pending",
    tone: "pending" as BadgeTone,
  },
  {
    id: "APT-3098",
    patient: "Amina Rahman",
    doctor: "Dr. Farhana Kabir",
    dateTime: "Dec 10, 2026 · 11:00 AM",
    status: "Completed",
    tone: "completed" as BadgeTone,
  },
  {
    id: "APT-3089",
    patient: "Nabil Hossain",
    doctor: "Dr. Rafiqul Islam",
    dateTime: "Dec 04, 2026 · 05:15 PM",
    status: "Cancelled",
    tone: "cancelled" as BadgeTone,
  },
];

const TRANSACTION_OVERVIEW = [
  {
    id: "TXN-8841",
    party: "Amina Rahman → Dr. Nusrat Jahan",
    date: "Dec 16, 2026",
    amount: "$65.00",
    status: "Paid",
    tone: "completed" as BadgeTone,
  },
  {
    id: "TXN-8835",
    party: "Kamrul Hasan → Dr. Farhana Kabir",
    date: "Dec 15, 2026",
    amount: "$40.00",
    status: "Paid",
    tone: "completed" as BadgeTone,
  },
  {
    id: "TXN-8829",
    party: "Nabil Hossain → Dr. Rafiqul Islam",
    date: "Dec 14, 2026",
    amount: "$55.00",
    status: "Refunded",
    tone: "cancelled" as BadgeTone,
  },
];

export function AdminDashboard({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="border-border bg-card rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              CareNest Platform Administration
            </span>
            <h1 className="font-heading text-primary mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Welcome, {userName}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Monitor platform users, specialist verification queue,
              appointments, and transaction activity.
            </p>
          </div>
          <div className="bg-secondary/70 border-border rounded-xl border px-4 py-3 text-xs sm:text-right">
            <p className="text-muted-foreground font-medium">Admin Account</p>
            <p className="text-primary mt-0.5 truncate font-semibold">
              {userEmail}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Users"
          value="1,284"
          subtitle="Registered patients & staff"
          icon={Users}
        />
        <SummaryCard
          title="Total Doctors"
          value="86"
          subtitle="79 verified · 7 pending approval"
          icon={Stethoscope}
          tone="accent"
        />
        <SummaryCard
          title="Total Appointments"
          value="3,412"
          subtitle="Across all specialties"
          icon={CalendarCheck}
        />
        <SummaryCard
          title="Total Revenue"
          value="$48,920"
          subtitle="Platform gross consultation volume"
          icon={DollarSign}
          tone="accent"
        />
      </div>

      {/* Doctor Verification Overview + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            id="verification"
            title="Doctor Verification Overview"
            description="Recent specialist applications and verification status"
            action={
              <UserCheck
                aria-hidden="true"
                className="text-accent size-5 shrink-0"
              />
            }
          >
            <div className="space-y-3">
              {DOCTOR_VERIFICATION_LIST.map((doc) => (
                <div
                  key={doc.name}
                  className="border-border bg-muted/40 flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-primary text-sm font-semibold">
                      {doc.name}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {doc.specialty} · Submitted {doc.submitted}
                    </p>
                  </div>
                  <StatusBadge label={doc.status} tone={doc.tone} />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <div>
          <SectionCard
            title="Recent Activity"
            description="Latest platform events"
            action={
              <Activity
                aria-hidden="true"
                className="text-accent size-5 shrink-0"
              />
            }
          >
            <div className="space-y-3">
              {RECENT_ACTIVITY.map((event) => (
                <div
                  key={event.id}
                  className="border-border bg-muted/40 rounded-xl border p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-primary text-xs font-semibold sm:text-sm">
                      {event.title}
                    </p>
                    <span className="text-muted-foreground shrink-0 text-[11px]">
                      {event.time}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {event.detail}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Appointment Overview + Transaction Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          id="appointments"
          title="Appointment Overview"
          description="Recent bookings across CareNest"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                  <th className="py-2.5 pr-3">Patient / Doctor</th>
                  <th className="py-2.5 pr-3">Schedule</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {APPOINTMENT_OVERVIEW.map((apt) => (
                  <tr key={apt.id}>
                    <td className="py-3 pr-3">
                      <p className="text-primary font-semibold">{apt.patient}</p>
                      <p className="text-muted-foreground text-xs">
                        {apt.doctor}
                      </p>
                    </td>
                    <td className="text-foreground py-3 pr-3 text-xs">
                      {apt.dateTime}
                    </td>
                    <td className="py-3 text-right">
                      <StatusBadge label={apt.status} tone={apt.tone} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          id="transactions"
          title="Transaction Overview"
          description="Recent platform consultation payments"
          action={
            <CreditCard
              aria-hidden="true"
              className="text-accent size-5 shrink-0"
            />
          }
        >
          <div className="space-y-3">
            {TRANSACTION_OVERVIEW.map((txn) => (
              <div
                key={txn.id}
                className="border-border bg-muted/40 flex items-center justify-between gap-3 rounded-xl border p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-primary truncate text-sm font-semibold">
                    {txn.party}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {txn.id} · {txn.date}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-primary text-sm font-bold">
                    {txn.amount}
                  </span>
                  <StatusBadge label={txn.status} tone={txn.tone} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
