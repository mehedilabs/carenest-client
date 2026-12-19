"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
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
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <AdminSkeleton className="h-[286px] rounded-2xl" />
        <AdminSkeleton className="h-[286px] rounded-2xl" />
      </div>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-card p-4 sm:p-5">
            <AdminSkeleton className="h-4 w-24" />
            <AdminSkeleton className="mt-3 h-7 w-24" />
            <AdminSkeleton className="mt-2.5 h-3 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)]">
        <AdminSkeleton className="h-80 rounded-2xl" />
        <AdminSkeleton className="h-80 rounded-2xl" />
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
      description="Live platform revenue, membership, specialist verification, and consultation activity."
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
      <div className="space-y-6">
        {header}
        <OverviewSkeleton />
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="space-y-6">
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
  const clampedCompletion = Math.max(0, Math.min(100, completionRate));
  const clampedVerification = Math.max(0, Math.min(100, verificationRate));

  const metricCells = [
    {
      label: "Total users",
      value: overview.totalUsers.toLocaleString("en-US"),
      detail: `${overview.totalPatients.toLocaleString("en-US")} patients · ${overview.totalDoctors.toLocaleString("en-US")} doctors`,
      icon: Users,
    },
    {
      label: "Active appointments",
      value: overview.activeAppointments.toLocaleString("en-US"),
      detail: `${overview.totalAppointments.toLocaleString("en-US")} total · ${overview.completedAppointments.toLocaleString("en-US")} completed`,
      icon: CalendarCheck,
    },
    {
      label: "Verified specialists",
      value: overview.verifiedDoctors.toLocaleString("en-US"),
      detail: `of ${overview.totalDoctors.toLocaleString("en-US")} registered doctors`,
      icon: UserCheck,
    },
    {
      label: "Active accounts",
      value: activeAccounts.toLocaleString("en-US"),
      detail: `${overview.suspendedUsers.toLocaleString("en-US")} suspended accounts`,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6">
      {header}

      {error ? (
        <AdminErrorState
          message={error}
          onRetry={refreshOverview}
          retryLabel="Retry refresh"
        />
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="admin-hero relative isolate overflow-hidden rounded-2xl p-5 text-white shadow-lg sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-14 size-56 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-2 size-36 rounded-full border border-white/10"
          />
          <div className="relative flex h-full flex-col justify-between gap-7">
            <div>
              <p className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] text-white/70 uppercase sm:text-[11px]">
                <span
                  aria-hidden="true"
                  className="h-px w-5 shrink-0 bg-white/50"
                />
                Platform revenue
              </p>
              <p className="font-heading mt-3 text-3xl leading-none font-bold tracking-tight tabular-nums sm:text-4xl">
                {formatMoney(overview.totalRevenue, overview.currency)}
              </p>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70">
                Collected from{" "}
                <span className="font-semibold text-white">
                  {overview.paidTransactions.toLocaleString("en-US")} paid{" "}
                  {overview.paidTransactions === 1
                    ? "transaction"
                    : "transactions"}
                </span>
                , with an average paid consultation of{" "}
                <span className="font-semibold text-white">
                  {formatMoney(averagePaidTicket, overview.currency)}
                </span>
                .
              </p>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-white/70">Consultation completion</span>
                <span className="font-semibold text-white tabular-nums">
                  {formatPercent(completionRate)}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="bg-accent h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${clampedCompletion}%` }}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-white/70">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck
                    aria-hidden="true"
                    className="size-3.5 text-white/80"
                  />
                  {overview.totalAppointments.toLocaleString("en-US")} total
                  appointments
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="size-3.5 text-white/80"
                  />
                  {overview.completedAppointments.toLocaleString("en-US")}{" "}
                  completed
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className={cn(adminPanelClass, "flex flex-col p-5 sm:p-6")}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-accent text-[10px] font-semibold tracking-[0.16em] uppercase">
                Doctor verification
              </p>
              <h2 className="font-heading text-primary mt-1 text-base font-bold tracking-tight sm:text-lg">
                Pending doctor verifications
              </h2>
            </div>
            <span className="bg-secondary text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
              <UserCheck aria-hidden="true" className="size-4" />
            </span>
          </div>

          <div className="mt-5 flex items-end gap-3">
            <p className="font-heading text-primary text-4xl leading-none font-bold tracking-tight tabular-nums">
              {overview.pendingApplications.toLocaleString("en-US")}
            </p>
            <AdminPill
              label={
                overview.pendingApplications > 0
                  ? "Needs review"
                  : "Queue clear"
              }
              tone={overview.pendingApplications > 0 ? "warning" : "success"}
              className="mb-0.5"
            />
          </div>
          <p className="text-muted-foreground mt-2 text-xs leading-relaxed sm:text-sm">
            {overview.pendingApplications === 1
              ? "One application is waiting for credential inspection."
              : "Applications are waiting for credential inspection."}
          </p>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground font-medium">
                Verified specialist coverage
              </span>
              <span className="text-primary font-semibold tabular-nums">
                {formatPercent(verificationRate)}
              </span>
            </div>
            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-accent h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${clampedVerification}%` }}
              />
            </div>
            <p className="text-muted-foreground mt-2 text-[11px] leading-relaxed">
              {overview.verifiedDoctors.toLocaleString("en-US")} verified out of{" "}
              {overview.totalDoctors.toLocaleString("en-US")} registered
              specialists.
            </p>
          </div>

          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link
              href={ADMIN_ROUTE_PATHS.verification}
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "h-9 flex-1 gap-1.5 sm:flex-none",
              )}
            >
              Review applications
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
            <Link
              href={ADMIN_ROUTE_PATHS.users}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-border bg-card text-primary hover:bg-secondary h-9 flex-1 sm:flex-none",
              )}
            >
              Manage users
            </Link>
          </div>
        </section>
      </div>

      <dl className="border-border bg-border grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-2 xl:grid-cols-4">
        {metricCells.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="bg-card min-w-0 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.12em] uppercase">
                  {metric.label}
                </dt>
                <span className="bg-secondary text-primary flex size-7 shrink-0 items-center justify-center rounded-lg">
                  <Icon aria-hidden="true" className="size-3.5" />
                </span>
              </div>
              <dd className="font-heading text-primary mt-2 text-2xl font-bold tracking-tight tabular-nums">
                {metric.value}
              </dd>
              <dd className="text-muted-foreground mt-1 text-xs leading-relaxed">
                {metric.detail}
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
            <span className="bg-secondary text-primary flex size-9 items-center justify-center rounded-xl">
              <Stethoscope aria-hidden="true" className="size-4" />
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
            <ol className="space-y-4">
              {topSpecialties.map((specialty, index) => {
                const width = Math.max(
                  6,
                  Math.round(
                    (specialty.appointmentCount / maxSpecialtyCount) * 100,
                  ),
                );

                return (
                  <li key={specialty.department}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="text-primary truncate text-sm font-semibold">
                            {specialty.department}
                          </p>
                          <p className="text-muted-foreground mt-0.5 text-[11px]">
                            {specialty.doctorCount} doctor
                            {specialty.doctorCount === 1 ? "" : "s"} with
                            bookings
                          </p>
                        </div>
                      </div>
                      <p className="text-primary shrink-0 text-xs font-bold tabular-nums">
                        {specialty.appointmentCount}
                      </p>
                    </div>
                    <div className="bg-muted mt-2 h-1.5 overflow-hidden rounded-full">
                      <div
                        className="bg-accent h-full rounded-full"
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
          title="Recent platform activity"
          description="Latest appointments created across CareNest."
          action={
            <Link
              href={ADMIN_ROUTE_PATHS.appointments}
              className="text-accent hover:text-primary inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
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
                    <tr className="border-border text-muted-foreground border-b text-[10px] font-semibold tracking-[0.12em] uppercase">
                      <th className="pb-2.5 pr-3">Patient / Doctor</th>
                      <th className="pb-2.5 pr-3">Schedule</th>
                      <th className="pb-2.5 pr-3">Mode</th>
                      <th className="pb-2.5 pr-3">Fee</th>
                      <th className="pb-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border divide-y">
                    {recentAppointments.map((appointment) => {
                      const pill = getAppointmentPillMeta(appointment.status);
                      return (
                        <tr key={appointment.id}>
                          <td className="py-3 pr-3">
                            <p className="text-primary font-semibold">
                              {appointment.patientName}
                            </p>
                            <p className="text-muted-foreground mt-0.5 text-xs">
                              {appointment.doctorName}
                            </p>
                          </td>
                          <td className="py-3 pr-3 text-xs">
                            <p className="text-primary">
                              {formatDate(appointment.date)}
                            </p>
                            <p className="text-muted-foreground mt-0.5">
                              {appointment.startTime} – {appointment.endTime}
                            </p>
                          </td>
                          <td className="text-muted-foreground py-3 pr-3 text-xs">
                            {formatMode(appointment.mode)}
                          </td>
                          <td className="text-primary py-3 pr-3 text-xs font-semibold whitespace-nowrap tabular-nums">
                            {formatMoney(
                              appointment.consultationFee,
                              overview.currency,
                            )}
                          </td>
                          <td className="py-3 text-right">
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
                      className="border-border bg-muted/30 rounded-xl border p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-primary truncate text-sm font-semibold">
                            {appointment.patientName}
                          </p>
                          <p className="text-muted-foreground mt-0.5 truncate text-xs">
                            {appointment.doctorName}
                          </p>
                        </div>
                        <AdminPill label={pill.label} tone={pill.tone} />
                      </div>
                      <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        <span>{formatDate(appointment.date)}</span>
                        <span>
                          {appointment.startTime} – {appointment.endTime}
                        </span>
                        <span>{formatMode(appointment.mode)}</span>
                      </div>
                      <p className="text-primary mt-2 text-xs font-semibold tabular-nums">
                        {formatMoney(
                          appointment.consultationFee,
                          overview.currency,
                        )}
                      </p>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </AdminPanel>
      </div>

      <p className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5">
          <CircleDollarSign
            aria-hidden="true"
            className="text-accent size-3.5"
          />
          Revenue reflects paid consultations recorded in CareNest.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users aria-hidden="true" className="text-accent size-3.5" />
          Overview data refreshes on request.
        </span>
      </p>
    </div>
  );
}
