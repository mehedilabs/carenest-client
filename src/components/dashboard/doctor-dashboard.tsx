"use client";

import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Stethoscope,
  Users,
} from "lucide-react";

import {
  SectionCard,
  StatusBadge,
  SummaryCard,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { DoctorPatientRecords } from "@/components/dashboard/doctor-patient-records";
import { DoctorScheduleManager } from "@/components/dashboard/doctor-schedule-manager";

interface DoctorAppointment {
  id: string;
  patient: string;
  visitType: string;
  dateTime: string;
  status: "Pending" | "Confirmed" | "Completed" | "Cancelled";
  tone: BadgeTone;
}

const TODAY_SCHEDULE = [
  {
    slot: "09:30 AM – 10:00 AM",
    patient: "Amina Rahman",
    type: "Video Consultation",
    status: "Completed" as const,
    tone: "completed" as BadgeTone,
  },
  {
    slot: "10:30 AM – 11:00 AM",
    patient: "Kamrul Hasan",
    type: "Follow-up Review",
    status: "Confirmed" as const,
    tone: "confirmed" as BadgeTone,
  },
  {
    slot: "11:30 AM – 12:00 PM",
    patient: "Sadia Afrin",
    type: "Video Consultation",
    status: "Pending" as const,
    tone: "pending" as BadgeTone,
  },
  {
    slot: "02:30 PM – 03:00 PM",
    patient: "Mahmudul Karim",
    type: "Initial Screening",
    status: "Confirmed" as const,
    tone: "confirmed" as BadgeTone,
  },
];

const RECENT_APPOINTMENTS: DoctorAppointment[] = [
  {
    id: "APT-3104",
    patient: "Kamrul Hasan",
    visitType: "Cardiology Follow-up · Video",
    dateTime: "Today · 10:30 AM",
    status: "Confirmed",
    tone: "confirmed",
  },
  {
    id: "APT-3102",
    patient: "Sadia Afrin",
    visitType: "Blood Pressure Review · Video",
    dateTime: "Today · 11:30 AM",
    status: "Pending",
    tone: "pending",
  },
  {
    id: "APT-3098",
    patient: "Amina Rahman",
    visitType: "Routine Checkup · Video",
    dateTime: "Today · 09:30 AM",
    status: "Completed",
    tone: "completed",
  },
  {
    id: "APT-3089",
    patient: "Nabil Hossain",
    visitType: "Lab Report Consultation",
    dateTime: "Yesterday · 04:00 PM",
    status: "Cancelled",
    tone: "cancelled",
  },
];

const PATIENT_QUEUE = [
  {
    token: "#Q-01",
    patient: "Kamrul Hasan",
    waitNote: "Next in queue · 10:30 AM",
    reason: "Follow-up ECG & medication check",
    status: "Ready",
    tone: "confirmed" as BadgeTone,
  },
  {
    token: "#Q-02",
    patient: "Sadia Afrin",
    waitNote: "Scheduled · 11:30 AM",
    reason: "Hypertension consultation",
    status: "Waiting",
    tone: "pending" as BadgeTone,
  },
  {
    token: "#Q-03",
    patient: "Mahmudul Karim",
    waitNote: "Scheduled · 02:30 PM",
    reason: "New specialist referral",
    status: "Waiting",
    tone: "pending" as BadgeTone,
  },
];

export function DoctorDashboard({
  userName,
  userEmail,
  operatorVerified,
}: {
  userName: string;
  userEmail: string;
  operatorVerified: boolean;
}) {
  return (
    <div className="space-y-6">
      {/* Verification Status Banner */}
      {!operatorVerified ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-amber-700"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold sm:text-base">
                  Pending Approval
                </p>
                <span className="rounded-full border border-amber-300 bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Unverified Specialist
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-amber-900 sm:text-sm">
                Your doctor application is awaiting admin verification. You can
                explore your dashboard now; public profile publishing and
                protected clinical actions will unlock once approved.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Welcome Section */}
      <div className="border-border bg-card rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <Stethoscope aria-hidden="true" className="size-3.5" />
                Doctor Workspace
              </span>
              {operatorVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                  Verified Specialist
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  <Clock aria-hidden="true" className="size-3.5" />
                  Pending Approval
                </span>
              )}
            </div>
            <h1 className="font-heading text-primary mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Welcome, {userName}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Review today&apos;s consultation schedule, patient queue, and
              recent appointments.
            </p>
          </div>
          <div className="bg-secondary/70 border-border rounded-xl border px-4 py-3 text-xs sm:text-right">
            <p className="text-muted-foreground font-medium">Provider Account</p>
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
          value="148"
          subtitle="All scheduled & completed visits"
          icon={CalendarCheck}
        />
        <SummaryCard
          title="Today's Appointments"
          value="6"
          subtitle="4 video · 2 clinic consultations"
          icon={CalendarClock}
          tone="accent"
        />
        <SummaryCard
          title="Total Patients"
          value="94"
          subtitle="Active patients under care"
          icon={Users}
        />
      </div>

      {/* Schedule Management */}
      <DoctorScheduleManager operatorVerified={operatorVerified} />

      {/* Assigned Patients & Medical Records */}
      <DoctorPatientRecords operatorVerified={operatorVerified} />

      {/* Today's Schedule + Patient Queue */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Today's Schedule Preview"
          description="Upcoming consultation slots for today"
        >
          <div className="space-y-3">
            {TODAY_SCHEDULE.map((item) => (
              <div
                key={item.slot}
                className="border-border bg-muted/40 flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-primary text-sm font-semibold">
                    {item.slot}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                    {item.patient} · {item.type}
                  </p>
                </div>
                <StatusBadge label={item.status} tone={item.tone} />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          id="queue"
          title="Patient Queue Preview"
          description="Patients waiting for consultation"
          action={
            <ClipboardList
              aria-hidden="true"
              className="text-accent size-5 shrink-0"
            />
          }
        >
          <div className="space-y-3">
            {PATIENT_QUEUE.map((entry) => (
              <div
                key={entry.token}
                className="border-border bg-muted/40 flex items-start justify-between gap-3 rounded-xl border p-3.5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="bg-secondary text-primary shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold">
                    {entry.token}
                  </span>
                  <div className="min-w-0">
                    <p className="text-primary truncate text-sm font-semibold">
                      {entry.patient}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {entry.reason}
                    </p>
                    <p className="text-muted-foreground mt-1 text-[11px] font-medium">
                      {entry.waitNote}
                    </p>
                  </div>
                </div>
                <StatusBadge label={entry.status} tone={entry.tone} />
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Recent Appointments */}
      <SectionCard
        id="appointments"
        title="Recent Appointments"
        description="Latest patient bookings and consultation statuses"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                <th className="py-2.5 pr-3">Patient</th>
                <th className="py-2.5 pr-3">Visit Type</th>
                <th className="py-2.5 pr-3">Date &amp; Time</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {RECENT_APPOINTMENTS.map((item) => (
                <tr key={item.id}>
                  <td className="text-primary py-3 pr-3 font-semibold">
                    {item.patient}
                  </td>
                  <td className="text-muted-foreground py-3 pr-3 text-xs sm:text-sm">
                    {item.visitType}
                  </td>
                  <td className="text-foreground py-3 pr-3 text-xs sm:text-sm">
                    {item.dateTime}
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
  );
}
