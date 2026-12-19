"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  RefreshCw,
  Star,
  Stethoscope,
  UserRound,
  Video,
} from "lucide-react";

import {
  SectionCard,
  StatusBadge,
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

function getDhakaTodayString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatDoctorDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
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

const QUICK_ACTIONS = [
  {
    label: "Manage Schedule",
    href: "/dashboard/operator?section=schedule",
    icon: CalendarClock,
  },
  {
    label: "Appointments",
    href: "/dashboard/operator?section=appointments",
    icon: CalendarCheck,
  },
  {
    label: "Patient Queue",
    href: "/dashboard/operator?section=queue",
    icon: ClipboardList,
  },
  {
    label: "Analytics & Earnings",
    href: "/dashboard/operator?section=analytics",
    icon: BarChart3,
  },
] as const;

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
    operatorVerified && activeSection === "overview",
  );
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refreshOverview = useCallback(() => {
    setOverviewError(null);
    setIsOverviewLoading(true);
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!operatorVerified || activeSection !== "overview") {
      return;
    }

    let cancelled = false;
    async function loadSummary() {
      setIsOverviewLoading(true);
      try {
        const [analyticsRes, appointmentsRes] = await Promise.all([
          getOperatorAnalytics(),
          listDoctorAppointments({ page: 1, limit: 20 }),
        ]);
        if (!cancelled) {
          setAnalytics(analyticsRes);
          setRecentAppointments(appointmentsRes.appointments);
          setOverviewError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setOverviewError(
            error instanceof Error
              ? error.message
              : "Unable to load your practice overview right now.",
          );
        }
      } finally {
        if (!cancelled) setIsOverviewLoading(false);
      }
    }

    void loadSummary();
    return () => {
      cancelled = true;
    };
  }, [operatorVerified, activeSection, refreshTick]);

  const todayString = getDhakaTodayString();

  const { todaySchedule, upcomingAppointments } = useMemo(() => {
    const today = recentAppointments
      .filter(
        (item) =>
          item.date === todayString &&
          item.status !== "CANCELLED" &&
          item.status !== "EXPIRED" &&
          item.status !== "PENDING_PAYMENT",
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const upcoming = recentAppointments
      .filter(
        (item) =>
          item.date > todayString &&
          (item.status === "CONFIRMED" || item.status === "IN_PROGRESS"),
      )
      .sort((a, b) =>
        `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
      );

    return { todaySchedule: today, upcomingAppointments: upcoming };
  }, [recentAppointments, todayString]);

  const verificationBanner = !operatorVerified ? (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-950 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-amber-700"
        />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold sm:text-base">Pending Approval</p>
            <span className="rounded-full border border-amber-300 bg-white/70 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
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
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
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

  const snapshotReady = operatorVerified && !(isOverviewLoading && !analytics);
  const metricText = (value: number | undefined | null) => {
    if (!snapshotReady || value == null) return "—";
    return value.toLocaleString("en-US");
  };
  const earningsText = snapshotReady
    ? `${(analytics?.totalRevenue ?? 0).toLocaleString("en-US")} ${analytics?.currency ?? "BDT"}`
    : "—";

  // Overview section (default)
  return (
    <div className="space-y-6">
      {verificationBanner}

      {/* Welcome & quick actions */}
      <section className="dash-hero-soft border-border rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch lg:justify-between">
          <div className="min-w-0 max-w-2xl">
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
            <h1 className="font-heading text-primary mt-3 text-2xl font-bold tracking-tight sm:text-[1.75rem]">
              Welcome back, {userName}
            </h1>
            <p className="text-muted-foreground mt-1.5 max-w-xl text-sm leading-relaxed">
              Here is today&apos;s clinic schedule, upcoming consultations, and
              your practice summary.
            </p>
            <div className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <UserRound aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="text-primary truncate font-medium">
                  {userEmail}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock aria-hidden="true" className="size-3.5" />
                {formatDoctorDate(todayString)} (Asia/Dhaka)
              </span>
            </div>
          </div>

          <div className="border-border bg-card/80 w-full shrink-0 rounded-xl border p-3.5 lg:max-w-sm">
            <p className="text-primary text-xs font-semibold">Quick actions</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group border-border bg-background hover:border-accent/40 hover:bg-secondary/60 text-primary flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-semibold leading-snug transition-colors sm:text-xs"
                  >
                    <span className="bg-secondary text-primary group-hover:bg-background flex size-6 shrink-0 items-center justify-center rounded-lg transition-colors">
                      <Icon aria-hidden="true" className="size-3.5" />
                    </span>
                    <span className="min-w-0">{action.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {overviewError ? (
        <div
          role="alert"
          className="border-destructive/25 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
        >
          <div className="text-destructive flex items-start gap-2.5 text-xs sm:text-sm">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{overviewError}</span>
          </div>
          <button
            type="button"
            onClick={refreshOverview}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "gap-1.5",
            )}
          >
            <RefreshCw aria-hidden="true" className="size-3.5" />
            Retry
          </button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <SectionCard
            title="Today's schedule"
            description={`Consultations booked for ${formatDoctorDate(todayString)}`}
            action={
              <Link
                href="/dashboard/operator?section=queue"
                className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              >
                Open patient queue
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            }
          >
            {!operatorVerified ? (
              <p className="text-muted-foreground rounded-xl border border-dashed border-border bg-muted/30 p-5 text-xs leading-relaxed">
                Today&apos;s schedule will appear here once your specialist
                profile is verified.
              </p>
            ) : isOverviewLoading && !analytics ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-muted h-14 animate-pulse rounded-xl motion-reduce:animate-none"
                  />
                ))}
              </div>
            ) : todaySchedule.length === 0 ? (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-5 text-center sm:p-6">
                <CalendarClock
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-6"
                />
                <p className="text-primary mt-2 text-sm font-semibold">
                  No consultations scheduled for today
                </p>
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  Publish available slots in Manage Schedule to accept new
                  bookings.
                </p>
                <Link
                  href="/dashboard/operator?section=schedule"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-3",
                  )}
                >
                  Manage Schedule
                </Link>
              </div>
            ) : (
              <div className="divide-border divide-y">
                {todaySchedule.slice(0, 5).map((item) => {
                  const badge = getStatusBadgeMeta(item.status);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="bg-secondary text-primary flex w-16 shrink-0 flex-col items-center rounded-xl px-2 py-1.5 text-center">
                          <span className="text-xs font-bold tabular-nums">
                            {item.startTime}
                          </span>
                          <span className="text-muted-foreground text-[10px] tabular-nums">
                            {item.endTime}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-primary truncate text-sm font-semibold">
                            {item.patientName}
                          </p>
                          <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="inline-flex items-center gap-1">
                              {item.mode === "ONLINE" ? (
                                <Video
                                  aria-hidden="true"
                                  className="text-accent size-3.5"
                                />
                              ) : (
                                <MapPin
                                  aria-hidden="true"
                                  className="text-accent size-3.5"
                                />
                              )}
                              {item.mode === "ONLINE" ? "Online" : "In-Person"}
                            </span>
                            <span className="text-border">•</span>
                            <span>
                              {item.consultationFee.toLocaleString("en-US")} BDT
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pl-[4.75rem] sm:pl-0">
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </div>
                    </div>
                  );
                })}
                {todaySchedule.length > 5 ? (
                  <p className="text-muted-foreground pt-3 text-xs">
                    Showing 5 of {todaySchedule.length} consultations.{" "}
                    <Link
                      href="/dashboard/operator?section=appointments"
                      className="text-accent font-semibold hover:underline"
                    >
                      View all appointments
                    </Link>
                  </p>
                ) : null}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Upcoming appointments"
            description="Confirmed consultations scheduled after today"
            action={
              <Link
                href="/dashboard/operator?section=appointments"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-1.5",
                )}
              >
                Manage Appointments
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            }
          >
            {!operatorVerified ? (
              <p className="text-muted-foreground text-xs leading-relaxed">
                Upcoming bookings will appear here once your specialist profile
                is verified.
              </p>
            ) : isOverviewLoading && !analytics ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-muted h-12 animate-pulse rounded-xl motion-reduce:animate-none"
                  />
                ))}
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <p className="text-muted-foreground rounded-xl border border-dashed border-border bg-muted/30 p-5 text-xs leading-relaxed">
                No future consultations are booked yet. New confirmed
                appointments will appear here automatically.
              </p>
            ) : (
              <div className="divide-border divide-y">
                {upcomingAppointments.slice(0, 4).map((item) => {
                  const badge = getStatusBadgeMeta(item.status);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-primary truncate text-sm font-semibold">
                          {item.patientName}
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          {formatDoctorDate(item.date)} · {item.startTime} –{" "}
                          {item.endTime} ·{" "}
                          {item.mode === "ONLINE" ? "Online" : "In-Person"}
                        </p>
                      </div>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </div>
                  );
                })}
                {upcomingAppointments.length > 4 ? (
                  <p className="text-muted-foreground pt-3 text-xs">
                    +{upcomingAppointments.length - 4} more upcoming
                    consultations in Appointments.
                  </p>
                ) : null}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="min-w-0 space-y-5">
          {/* Practice snapshot */}
          <section className="border-border bg-card rounded-2xl border p-4 shadow-xs sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-heading text-primary text-base font-bold tracking-tight sm:text-lg">
                  Practice snapshot
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Live appointment and earnings summary
                </p>
              </div>
              {operatorVerified ? (
                <button
                  type="button"
                  onClick={refreshOverview}
                  disabled={isOverviewLoading}
                  aria-label="Refresh practice snapshot"
                  className="text-muted-foreground hover:bg-secondary hover:text-primary inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    aria-hidden="true"
                    className={cn(
                      "size-4",
                      isOverviewLoading && "animate-spin motion-reduce:animate-none",
                    )}
                  />
                </button>
              ) : null}
            </div>

            <dl className="border-border bg-muted/30 mt-4 grid grid-cols-3 divide-x divide-border rounded-xl border">
              <div className="min-w-0 px-2 py-3 text-center sm:px-3">
                <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.08em] uppercase">
                  Today
                </dt>
                <dd className="text-primary mt-1 text-xl font-bold tabular-nums">
                  {metricText(analytics?.todayAppointments)}
                </dd>
              </div>
              <div className="min-w-0 px-2 py-3 text-center sm:px-3">
                <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.08em] uppercase">
                  Total
                </dt>
                <dd className="text-primary mt-1 text-xl font-bold tabular-nums">
                  {metricText(analytics?.totalAppointments)}
                </dd>
              </div>
              <div className="min-w-0 px-2 py-3 text-center sm:px-3">
                <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.08em] uppercase">
                  Patients
                </dt>
                <dd className="text-primary mt-1 text-xl font-bold tabular-nums">
                  {metricText(analytics?.uniquePatients)}
                </dd>
              </div>
            </dl>

            <dl className="text-muted-foreground mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  aria-hidden="true"
                  className="text-accent size-3.5 shrink-0"
                />
                <dt>Completed</dt>
                <dd className="text-primary ml-auto font-semibold tabular-nums">
                  {metricText(analytics?.completedAppointments)}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <Clock
                  aria-hidden="true"
                  className="text-accent size-3.5 shrink-0"
                />
                <dt>Confirmed</dt>
                <dd className="text-primary ml-auto font-semibold tabular-nums">
                  {metricText(analytics?.confirmedAppointments)}
                </dd>
              </div>
            </dl>

            <div className="border-border bg-secondary/50 mt-4 rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-muted-foreground text-xs font-medium">
                  Total earnings (paid)
                </p>
                <Banknote
                  aria-hidden="true"
                  className="text-accent size-4 shrink-0"
                />
              </div>
              <p className="text-primary mt-1.5 text-xl font-bold tracking-tight tabular-nums">
                {earningsText}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  {snapshotReady
                    ? `${analytics?.paidTransactions ?? 0} paid consultations`
                    : operatorVerified
                      ? "Loading payment summary"
                      : "Available after verification"}
                </span>
                <Link
                  href="/dashboard/operator?section=analytics"
                  className="text-accent inline-flex items-center gap-1 font-semibold hover:underline"
                >
                  Analytics &amp; Earnings
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* Patient feedback */}
          <SectionCard
            title="Patient feedback"
            description="Ratings from completed consultations"
          >
            {!operatorVerified ? (
              <p className="text-muted-foreground text-xs leading-relaxed">
                Patient ratings will appear here after your account is verified
                and consultations are reviewed.
              </p>
            ) : isOverviewLoading && !analytics ? (
              <div className="space-y-2">
                <div className="bg-muted h-6 w-28 animate-pulse rounded-lg motion-reduce:animate-none" />
                <div className="bg-muted h-3 w-40 animate-pulse rounded-lg motion-reduce:animate-none" />
              </div>
            ) : analytics &&
              analytics.averageRating !== null &&
              analytics.ratingCount > 0 ? (
              <div>
                <div className="flex flex-wrap items-end gap-2">
                  <p className="font-heading text-primary text-3xl leading-none font-bold tracking-tight tabular-nums">
                    {analytics.averageRating.toFixed(1)}
                    <span className="text-muted-foreground text-sm font-medium">
                      {" "}
                      / 5
                    </span>
                  </p>
                  <div
                    className="mb-0.5 flex items-center gap-0.5"
                    aria-hidden="true"
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          "size-3.5",
                          star <= Math.round(analytics.averageRating ?? 0)
                            ? "fill-amber-400 text-amber-500"
                            : "text-border",
                        )}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                  Based on {analytics.ratingCount} patient{" "}
                  {analytics.ratingCount === 1 ? "review" : "reviews"}.
                </p>
                <Link
                  href="/dashboard/operator?section=analytics"
                  className="text-accent mt-3 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  View analytics
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            ) : (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-4 text-center">
                <Star
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-5"
                />
                <p className="text-primary mt-2 text-xs font-semibold">
                  No patient ratings yet
                </p>
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  Feedback appears here once patients review completed
                  consultations.
                </p>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
