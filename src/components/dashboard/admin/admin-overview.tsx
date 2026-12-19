"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  getAdminOverview,
  type AdminOverview as AdminOverviewData,
} from "@/lib/api-client";
import {
  formatDate,
  formatMode,
  formatMoney,
  formatPercent,
} from "@/lib/admin-format";
import { ADMIN_ROUTE_PATHS } from "@/lib/admin-routes";
import { cn } from "@/lib/utils";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPanel,
  AdminPill,
  AdminRefreshButton,
  AdminSkeleton,
  adminPanelClass,
} from "./admin-ui";
import { getAppointmentPillMeta } from "./admin-status";

function OverviewSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
        <AdminSkeleton className="h-[310px] rounded-[30px]" />
        <AdminSkeleton className="h-[310px] rounded-[26px]" />
      </div>
      <div className="grid gap-px overflow-hidden rounded-[26px] border border-admin-line bg-admin-line sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-admin-surface p-5">
            <AdminSkeleton className="h-4 w-24" />
            <AdminSkeleton className="mt-4 h-9 w-28" />
            <AdminSkeleton className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)]">
        <AdminSkeleton className="h-[360px] rounded-[26px]" />
        <AdminSkeleton className="h-[360px] rounded-[26px]" />
      </div>
    </div>
  );
}

export function AdminOverview({ userName }: { userName: string }) {
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchOverview() {
      try {
        const data = await getAdminOverview();
        if (!active) {
          return;
        }
        setOverview(data);
        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load the platform overview.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void fetchOverview();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function retryInitial() {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  function refreshOverview() {
    setIsRefreshing(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  const firstName = userName.trim().split(/\s+/)[0] || "Admin";

  const header = (
    <AdminPageHeader
      eyebrow="Command center"
      title={`Welcome back, ${firstName}`}
      description="A live view of CareNest membership, specialist verification, bookings, and collected revenue."
      actions={
        <AdminRefreshButton
          onClick={refreshOverview}
          isRefreshing={isRefreshing}
          disabled={isLoading}
          label="Refresh overview"
        />
      }
    />
  );

  if (isLoading && !overview) {
    return (
      <div className="space-y-7">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="space-y-7">
        {header}
        <AdminErrorState
          message={error ?? "Failed to load the platform overview."}
          onRetry={retryInitial}
        />
      </div>
    );
  }

  const completionRate =
    overview.totalAppointments > 0
      ? (overview.completedAppointments / overview.totalAppointments) * 100
      : 0;
  const verificationRate =
    overview.totalDoctors > 0
      ? (overview.verifiedDoctors / overview.totalDoctors) * 100
      : 0;
  const averagePaidTicket =
    overview.paidTransactions > 0
      ? overview.totalRevenue / overview.paidTransactions
      : 0;
  const activeAccounts = Math.max(
    0,
    overview.totalUsers - overview.suspendedUsers,
  );
  const topSpecialties = overview.topSpecialties;
  const maxSpecialtyCount = Math.max(
    1,
    ...topSpecialties.map((specialty) => specialty.appointmentCount),
  );
  const recentAppointments = overview.recentAppointments;

  const metricCells = [
    {
      label: "Community",
      value: overview.totalUsers.toLocaleString("en-US"),
      detail: `${overview.totalPatients.toLocaleString("en-US")} patients · ${overview.totalDoctors.toLocaleString("en-US")} doctors`,
      note: "Registered CareNest accounts",
      icon: Users,
    },
    {
      label: "Bookings",
      value: overview.totalAppointments.toLocaleString("en-US"),
      detail: `${overview.activeAppointments.toLocaleString("en-US")} active · ${overview.completedAppointments.toLocaleString("en-US")} completed`,
      note: "Appointments across all specialties",
      icon: CalendarCheck,
    },
    {
      label: "Verification",
      value: overview.pendingApplications.toLocaleString("en-US"),
      detail: `${overview.verifiedDoctors.toLocaleString("en-US")} verified of ${overview.totalDoctors.toLocaleString("en-US")} doctors`,
      note: "Applications awaiting review",
      icon: ShieldCheck,
    },
    {
      label: "Account safety",
      value: activeAccounts.toLocaleString("en-US"),
      detail: `${overview.suspendedUsers.toLocaleString("en-US")} suspended accounts`,
      note: "Active accounts in good standing",
      icon: UserCheck,
    },
  ];

  return (
    <div className="space-y-7">
      {header}

      {error ? (
        <AdminErrorState
          message={error}
          onRetry={refreshOverview}
          retryLabel="Retry refresh"
        />
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
        <section className="admin-hero relative isolate overflow-hidden rounded-[30px] p-6 text-white shadow-[0_26px_65px_-40px_rgba(16,45,39,0.85)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-4 size-40 rounded-full border border-white/10"
          />
          <div className="relative flex h-full flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-admin-gold uppercase sm:text-[11px]">
                <span
                  aria-hidden="true"
                  className="h-px w-6 bg-admin-gold/70"
                />
                Paid consultation revenue
              </p>
              <p className="mt-4 text-[2.15rem] leading-none font-semibold tracking-[-0.045em] tabular-nums sm:text-[3.35rem]">
                {formatMoney(overview.totalRevenue, overview.currency)}
              </p>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
                Collected from{" "}
                <span className="font-semibold text-white">
                  {overview.paidTransactions.toLocaleString("en-US")} paid{" "}
                  {overview.paidTransactions === 1
                    ? "transaction"
                    : "transactions"}
                </span>
                , with an average paid booking of{" "}
                <span className="font-semibold text-white">
                  {formatMoney(averagePaidTicket, overview.currency)}
                </span>
                .
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[11px] font-medium text-white/80">
                  <CalendarCheck
                    aria-hidden="true"
                    className="size-3.5 text-admin-gold"
                  />
                  {overview.totalAppointments.toLocaleString("en-US")} total
                  appointments
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[11px] font-medium text-white/80">
                  <CheckCircle2
                    aria-hidden="true"
                    className="size-3.5 text-admin-gold"
                  />
                  {overview.completedAppointments.toLocaleString("en-US")}{" "}
                  completed
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 lg:flex-col lg:items-end lg:text-right">
              <div
                className="grid size-24 shrink-0 place-items-center rounded-full p-2 sm:size-28"
                style={{
                  background: `conic-gradient(#E8C98F ${completionRate * 3.6}deg, rgba(255,255,255,0.14) 0deg)`,
                }}
              >
                <div className="flex size-full items-center justify-center rounded-full bg-[#153c33]">
                  <span className="font-heading text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.7rem]">
                    {formatPercent(completionRate)}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-white/45 uppercase">
                  Completion rate
                </p>
                <p className="mt-1 max-w-44 text-xs leading-relaxed text-white/70">
                  {overview.completedAppointments.toLocaleString("en-US")} of{" "}
                  {overview.totalAppointments.toLocaleString("en-US")}{" "}
                  appointments closed
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          className={cn(adminPanelClass, "flex min-h-full flex-col p-6 sm:p-7")}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-admin-coral text-[10px] font-bold tracking-[0.2em] uppercase">
                Trust & verification
              </p>
              <h2 className="font-heading text-admin-ink mt-2 text-xl font-bold tracking-[-0.02em]">
                Credential queue
              </h2>
            </div>
            <span className="bg-[#fbf2db] text-[#855c18] flex size-11 shrink-0 items-center justify-center rounded-2xl">
              <UserCheck aria-hidden="true" className="size-5" />
            </span>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <p className="font-heading text-admin-ink text-5xl leading-none font-bold tracking-[-0.05em] tabular-nums sm:text-6xl">
              {overview.pendingApplications.toLocaleString("en-US")}
            </p>
            <AdminPill
              label={
                overview.pendingApplications > 0
                  ? "Needs review"
                  : "Queue clear"
              }
              tone={overview.pendingApplications > 0 ? "warning" : "success"}
              className="mb-1"
            />
          </div>
          <p className="text-admin-muted mt-2 text-sm leading-relaxed">
            {overview.pendingApplications === 1
              ? "Application is waiting for credential inspection."
              : "Applications are waiting for credential inspection."}
          </p>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-admin-muted font-medium">
                Verified specialist coverage
              </span>
              <span className="text-admin-ink font-bold tabular-nums">
                {formatPercent(verificationRate)}
              </span>
            </div>
            <div className="bg-[#eee8da] h-2 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-gradient-to-r from-admin-moss to-admin-sage transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${Math.max(0, Math.min(100, verificationRate))}%` }}
              />
            </div>
            <p className="text-admin-muted mt-2 text-[11px] leading-relaxed">
              {overview.verifiedDoctors.toLocaleString("en-US")} verified out of{" "}
              {overview.totalDoctors.toLocaleString("en-US")} registered
              specialists.
            </p>
          </div>

          <div className="mt-auto flex flex-wrap gap-2 pt-7">
            <Link
              href={ADMIN_ROUTE_PATHS.verification}
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "bg-admin-ink hover:bg-admin-ink-soft h-10 gap-1.5 rounded-xl px-4 text-white",
              )}
            >
              Open review queue
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link
              href={ADMIN_ROUTE_PATHS.users}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-admin-line bg-transparent text-admin-ink hover:bg-[#f3efe4] h-10 rounded-xl px-4",
              )}
            >
              Manage users
            </Link>
          </div>
        </section>
      </div>

      <dl className="grid gap-px overflow-hidden rounded-[26px] border border-admin-line bg-admin-line admin-panel-shadow sm:grid-cols-2 xl:grid-cols-4">
        {metricCells.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="bg-admin-surface min-w-0 p-5">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-admin-muted text-[10px] font-bold tracking-[0.18em] uppercase">
                  {metric.label}
                </dt>
                <span className="bg-admin-mint text-admin-moss flex size-8 shrink-0 items-center justify-center rounded-xl">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
              </div>
              <dd className="font-heading text-admin-ink mt-3 text-3xl font-bold tracking-[-0.04em] tabular-nums">
                {metric.value}
              </dd>
              <dd className="text-admin-ink/75 mt-2 text-xs leading-relaxed">
                {metric.detail}
              </dd>
              <dd className="text-admin-muted mt-1 text-[11px] leading-relaxed">
                {metric.note}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)]">
        <AdminPanel
          title="Top specialties"
          description="Departments ranked by real appointment volume."
          action={
            <span className="bg-admin-mint text-admin-moss flex size-10 items-center justify-center rounded-2xl">
              <Stethoscope aria-hidden="true" className="size-4.5" />
            </span>
          }
        >
          {topSpecialties.length === 0 ? (
            <AdminEmptyState
              icon={Stethoscope}
              title="No specialty activity yet"
              description="Rankings will appear here as patients book consultations across departments."
            />
          ) : (
            <ol className="space-y-5">
              {topSpecialties.map((specialty, index) => {
                const width = Math.max(
                  6,
                  Math.round(
                    (specialty.appointmentCount / maxSpecialtyCount) * 100,
                  ),
                );

                return (
                  <li key={specialty.department}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="bg-[#f3efe4] text-admin-muted mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="text-admin-ink truncate text-sm font-semibold">
                            {specialty.department}
                          </p>
                          <p className="text-admin-muted mt-0.5 text-[11px]">
                            {specialty.doctorCount} doctor
                            {specialty.doctorCount === 1 ? "" : "s"} with
                            bookings
                          </p>
                        </div>
                      </div>
                      <p className="text-admin-ink shrink-0 text-xs font-bold tabular-nums">
                        {specialty.appointmentCount}
                      </p>
                    </div>
                    <div className="bg-[#eee8da] mt-3 h-2 overflow-hidden rounded-full">
                      <div
                        className="from-admin-moss to-admin-sage h-full rounded-full bg-gradient-to-r"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </AdminPanel>

        <AdminPanel
          title="Recent appointments"
          description="The latest bookings created across CareNest."
          action={
            <Link
              href={ADMIN_ROUTE_PATHS.appointments}
              className="text-admin-moss hover:text-admin-ink inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
            >
              All appointments
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          }
        >
          {recentAppointments.length === 0 ? (
            <AdminEmptyState
              icon={CalendarCheck}
              title="No appointments yet"
              description="New patient bookings will appear here with their schedule, mode, and status."
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-admin-line/80 text-admin-muted border-b text-[10px] font-bold tracking-[0.14em] uppercase">
                      <th className="pb-3 pr-3">Patient / Doctor</th>
                      <th className="pb-3 pr-3">Schedule</th>
                      <th className="pb-3 pr-3">Mode</th>
                      <th className="pb-3 pr-3">Fee</th>
                      <th className="pb-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-admin-line/70 divide-y">
                    {recentAppointments.map((appointment) => {
                      const pill = getAppointmentPillMeta(appointment.status);
                      return (
                        <tr key={appointment.id}>
                          <td className="py-3.5 pr-3">
                            <p className="text-admin-ink font-semibold">
                              {appointment.patientName}
                            </p>
                            <p className="text-admin-muted mt-0.5 text-xs">
                              {appointment.doctorName}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3 text-xs">
                            <p className="text-admin-ink">
                              {formatDate(appointment.date)}
                            </p>
                            <p className="text-admin-muted mt-0.5">
                              {appointment.startTime} – {appointment.endTime}
                            </p>
                          </td>
                          <td className="text-admin-muted py-3.5 pr-3 text-xs">
                            {formatMode(appointment.mode)}
                          </td>
                          <td className="text-admin-ink py-3.5 pr-3 text-xs font-semibold whitespace-nowrap tabular-nums">
                            {formatMoney(
                              appointment.consultationFee,
                              overview.currency,
                            )}
                          </td>
                          <td className="py-3.5 text-right">
                            <AdminPill label={pill.label} tone={pill.tone} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {recentAppointments.map((appointment) => {
                  const pill = getAppointmentPillMeta(appointment.status);
                  return (
                    <article
                      key={appointment.id}
                      className="border-admin-line/80 bg-[#fffdf8] rounded-2xl border p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-admin-ink truncate text-sm font-semibold">
                            {appointment.patientName}
                          </p>
                          <p className="text-admin-muted mt-0.5 truncate text-xs">
                            {appointment.doctorName}
                          </p>
                        </div>
                        <AdminPill label={pill.label} tone={pill.tone} />
                      </div>
                      <div className="text-admin-muted mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        <span>{formatDate(appointment.date)}</span>
                        <span>
                          {appointment.startTime} – {appointment.endTime}
                        </span>
                        <span>{formatMode(appointment.mode)}</span>
                      </div>
                      <p className="text-admin-ink mt-2 text-xs font-semibold tabular-nums">
                        {formatMoney(appointment.consultationFee, overview.currency)}
                      </p>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </AdminPanel>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-admin-line/70 bg-[#fffdf8]/60 px-4 py-3 text-[11px] text-admin-muted">
        <span className="inline-flex items-center gap-2">
          <CircleDollarSign aria-hidden="true" className="text-admin-moss size-3.5" />
          Revenue reflects payments with a paid status in MongoDB.
        </span>
        <span className="inline-flex items-center gap-2">
          <Users aria-hidden="true" className="text-admin-moss size-3.5" />
          Counts refresh on request and whenever you revisit this page.
        </span>
      </div>
    </div>
  );
}
