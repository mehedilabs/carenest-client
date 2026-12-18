"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Stethoscope,
  UserRound,
  Users,
} from "lucide-react";

import {
  SectionCard,
  StatusBadge,
  SummaryCard,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { DoctorAnalyticsPanel } from "@/components/dashboard/doctor-analytics-panel";
import { DoctorAppointmentsManager } from "@/components/dashboard/doctor-appointments-manager";
import { DoctorNotesManager } from "@/components/dashboard/doctor-notes-manager";
import { DoctorPatientRecords } from "@/components/dashboard/doctor-patient-records";
import { DoctorPaymentsPanel } from "@/components/dashboard/doctor-payments-panel";
import { DoctorPrescriptionsManager } from "@/components/dashboard/doctor-prescriptions-manager";
import { DoctorScheduleManager } from "@/components/dashboard/doctor-schedule-manager";
import { buttonVariants } from "@/components/ui/button";
import {
  getOperatorAnalytics,
  listDoctorAppointments,
  type AppointmentStatus,
  type DoctorPatientAppointment,
  type OperatorAnalytics,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

type DoctorSection =
  | "overview"
  | "schedule"
  | "appointments"
  | "queue"
  | "payments"
  | "analytics"
  | "prescriptions"
  | "notes"
  | "profile";

function resolveDoctorSection(raw: string | null): DoctorSection {
  switch (raw) {
    case "schedule":
    case "appointments":
    case "queue":
    case "payments":
    case "analytics":
    case "prescriptions":
    case "notes":
    case "profile":
      return raw;
    default:
      return "overview";
  }
}

function getStatusBadgeMeta(status: AppointmentStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed", tone: "confirmed" };
    case "IN_PROGRESS":
      return { label: "In Progress", tone: "confirmed" };
    case "COMPLETED":
      return { label: "Completed", tone: "completed" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "cancelled" };
    case "EXPIRED":
      return { label: "Expired", tone: "cancelled" };
    default:
      return { label: "Pending", tone: "pending" };
  }
}

export function DoctorDashboard({
  userName,
  userEmail,
  operatorVerified,
}: {
  userName: string;
  userEmail: string;
  operatorVerified: boolean;
}) {
  const searchParams = useSearchParams();
  const activeSection = resolveDoctorSection(searchParams.get("section"));

  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [recentAppointments, setRecentAppointments] = useState<
    DoctorPatientAppointment[]
  >([]);
  const [isOverviewLoading, setIsOverviewLoading] = useState(
    operatorVerified &&
      (activeSection === "overview" || activeSection === "payments"),
  );

  useEffect(() => {
    if (
      !operatorVerified ||
      (activeSection !== "overview" && activeSection !== "payments")
    ) {
      return;
    }

    let cancelled = false;
    async function loadSummary() {
      setIsOverviewLoading(true);
      try {
        const [analyticsRes, appointmentsRes] = await Promise.all([
          getOperatorAnalytics(),
          activeSection === "overview"
            ? listDoctorAppointments({ page: 1, limit: 5 })
            : Promise.resolve(null),
        ]);
        if (!cancelled) {
          setAnalytics(analyticsRes);
          if (appointmentsRes) {
            setRecentAppointments(appointmentsRes.appointments);
          }
        }
      } catch {
        // Overview degrades gracefully if backend is temporarily unreachable
      } finally {
        if (!cancelled) setIsOverviewLoading(false);
      }
    }

    void loadSummary();
    return () => {
      cancelled = true;
    };
  }, [operatorVerified, activeSection]);

  const verificationBanner = !operatorVerified ? (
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
            <p className="text-sm font-bold sm:text-base">Pending Approval</p>
            <span className="rounded-full border border-amber-300 bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              Unverified Specialist
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-amber-900 sm:text-sm">
            Your doctor application is awaiting admin verification. You can
            explore your dashboard now; public profile publishing and protected
            clinical actions will unlock once approved.
          </p>
        </div>
      </div>
    </div>
  ) : null;

  if (activeSection === "schedule") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorScheduleManager operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "queue") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorPatientRecords operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "appointments") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorAppointmentsManager operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "analytics") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorAnalyticsPanel operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "payments") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorPaymentsPanel operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "prescriptions") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorPrescriptionsManager operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "notes") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <DoctorNotesManager operatorVerified={operatorVerified} />
      </div>
    );
  }

  if (activeSection === "profile") {
    return (
      <div className="space-y-6">
        {verificationBanner}
        <SectionCard
          id="profile"
          title="My Profile"
          description="Your CareNest specialist account details"
          action={
            <UserRound
              aria-hidden="true"
              className="text-accent size-5 shrink-0"
            />
          }
        >
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="border-border bg-muted/30 rounded-xl border p-4">
              <dt className="text-muted-foreground text-xs font-medium">
                Specialist Name
              </dt>
              <dd className="text-primary mt-1 font-semibold">{userName}</dd>
            </div>
            <div className="border-border bg-muted/30 rounded-xl border p-4">
              <dt className="text-muted-foreground text-xs font-medium">
                Account Email
              </dt>
              <dd className="text-primary mt-1 truncate font-semibold">
                {userEmail}
              </dd>
            </div>
            <div className="border-border bg-muted/30 rounded-xl border p-4 sm:col-span-2">
              <dt className="text-muted-foreground text-xs font-medium">
                Verification Status
              </dt>
              <dd className="mt-1.5">
                <StatusBadge
                  label={
                    operatorVerified ? "Verified Specialist" : "Pending Approval"
                  }
                  tone={operatorVerified ? "confirmed" : "pending"}
                />
              </dd>
            </div>
          </dl>
        </SectionCard>
      </div>
    );
  }

  // Overview section (default)
  return (
    <div className="space-y-6">
      {verificationBanner}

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
              Review your live consultation summary, scheduled visits, and
              earnings.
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
          value={
            isOverviewLoading && !analytics
              ? "..."
              : String(analytics?.totalAppointments ?? 0)
          }
          subtitle={`${analytics?.completedAppointments ?? 0} completed · ${analytics?.confirmedAppointments ?? 0} confirmed`}
          icon={CalendarCheck}
        />
        <SummaryCard
          title="Today's Appointments"
          value={
            isOverviewLoading && !analytics
              ? "..."
              : String(analytics?.todayAppointments ?? 0)
          }
          subtitle="Scheduled for today (Asia/Dhaka)"
          icon={CalendarClock}
          tone="accent"
        />
        <SummaryCard
          title="Total Revenue"
          value={
            isOverviewLoading && !analytics
              ? "..."
              : `${(analytics?.totalRevenue ?? 0).toLocaleString()} ${analytics?.currency ?? "BDT"}`
          }
          subtitle={`${analytics?.uniquePatients ?? 0} unique patients`}
          icon={Users}
        />
      </div>

      {/* Recent Scheduled Consultations Preview */}
      <SectionCard
        title="Recent Scheduled Consultations"
        description="Latest patient bookings assigned to your clinic schedule"
        action={
          <Link
            href="/dashboard/operator?section=appointments"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Manage Appointments
          </Link>
        }
      >
        {!operatorVerified ? (
          <p className="text-muted-foreground text-xs">
            Scheduled consultations will appear here once your specialist
            profile is approved.
          </p>
        ) : isOverviewLoading && recentAppointments.length === 0 ? (
          <div className="space-y-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-muted h-16 animate-pulse rounded-xl"
              />
            ))}
          </div>
        ) : recentAppointments.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            No patient appointments scheduled yet. Publish slots in Manage
            Schedule to accept bookings.
          </p>
        ) : (
          <div className="space-y-3">
            {recentAppointments.map((item) => {
              const badge = getStatusBadgeMeta(item.status);
              return (
                <div
                  key={item.id}
                  className="border-border bg-muted/40 flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-primary text-sm font-semibold">
                      {item.patientName}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                      {item.date} · {item.startTime} – {item.endTime} ·{" "}
                      {item.mode === "ONLINE" ? "Online" : "In-Person"}
                    </p>
                  </div>
                  <StatusBadge label={badge.label} tone={badge.tone} />
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
