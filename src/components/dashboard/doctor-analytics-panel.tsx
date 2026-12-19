"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";

import { SectionCard, SummaryCard } from "@/components/dashboard/dashboard-ui";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  getOperatorAnalytics,
  type OperatorAnalytics,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function DoctorAnalyticsPanel({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [monthFilter, setMonthFilter] = useState("");
  const [patientSearch, setPatientSearch] = useState("");

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!operatorVerified) return;

    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = await getOperatorAnalytics();
        if (!cancelled) {
          setAnalytics(result);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load operator analytics right now.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [operatorVerified, refreshTick]);

  const maxMonthlyRevenue = useMemo(() => {
    if (!analytics || analytics.monthlyStats.length === 0) return 0;
    return Math.max(...analytics.monthlyStats.map((m) => m.revenue), 0);
  }, [analytics]);

  const filteredPatientPayments = useMemo(() => {
    if (!analytics) return [];
    const search = patientSearch.trim().toLowerCase();
    return analytics.patientPayments.filter((item) => {
      if (monthFilter) {
        const paidMonth = item.paidAt.slice(0, 7);
        const aptMonth = item.appointmentDate.slice(0, 7);
        if (paidMonth !== monthFilter && aptMonth !== monthFilter) {
          return false;
        }
      }
      if (search && !item.patientName.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });
  }, [analytics, monthFilter, patientSearch]);

  const availableMonths = useMemo(() => {
    if (!analytics) return [];
    const months = new Set(analytics.monthlyStats.map((m) => m.month));
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [analytics]);

  return (
    <div className="space-y-6">
      <SectionCard
        id="analytics"
        title="Analytics & Earnings"
        description="Earnings overview, monthly statistics, appointment breakdown, and patient-wise settlements"
        action={
          operatorVerified ? (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard/operator?section=payments"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-1.5",
                )}
              >
                Payment Records
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={refresh}
                disabled={isLoading}
                className="gap-1.5"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={
                    isLoading
                      ? "size-3.5 animate-spin motion-reduce:animate-none"
                      : "size-3.5"
                  }
                />
                Refresh
              </Button>
            </div>
          ) : null
        }
      >
        {!operatorVerified ? (
          <div className="border-border bg-muted/30 flex items-start gap-3 rounded-xl border p-4 text-sm">
            <ShieldAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-amber-600"
            />
            <div>
              <p className="text-primary font-semibold">
                Verification required to view analytics
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Once approved by an administrator, your earnings, appointment
                statistics, and patient rating metrics will appear here.
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-muted h-28 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="border-destructive/30 bg-destructive/5 rounded-xl border p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                aria-hidden="true"
                className="text-destructive mt-0.5 size-4 shrink-0"
              />
              <div>
                <p className="text-destructive font-semibold">
                  Could not load analytics
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {loadError}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={refresh}
                  className="mt-3"
                >
                  Try Again
                </Button>
              </div>
            </div>
          </div>
        ) : analytics ? (
          <div className="space-y-6">
            {/* Primary KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Total Earnings (Paid)"
                value={`${analytics.totalRevenue.toLocaleString()} ${analytics.currency}`}
                subtitle={`${analytics.paidTransactions} paid appointments`}
                icon={Banknote}
                tone="accent"
              />
              <SummaryCard
                title="Total Appointments"
                value={String(analytics.totalAppointments)}
                subtitle={`${analytics.todayAppointments} scheduled today`}
                icon={CalendarCheck}
              />
              <SummaryCard
                title="Completed Visits"
                value={String(analytics.completedAppointments)}
                subtitle={`${analytics.uniquePatients} unique patients`}
                icon={CheckCircle2}
              />
              <SummaryCard
                title="Patient Rating"
                value={
                  analytics.averageRating !== null
                    ? `${analytics.averageRating.toFixed(2)} / 5`
                    : "No reviews yet"
                }
                subtitle={
                  analytics.ratingCount > 0
                    ? `Based on ${analytics.ratingCount} patient ${analytics.ratingCount === 1 ? "review" : "reviews"}`
                    : "Appears after completed visit reviews"
                }
                icon={Star}
              />
            </div>

            {/* Appointment Status Breakdown */}
            <div className="border-border bg-muted/20 rounded-xl border p-4">
              <h3 className="text-primary text-sm font-bold">
                Appointment Statistics Breakdown
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border-border bg-background rounded-lg border p-3">
                  <p className="text-muted-foreground text-xs">Confirmed</p>
                  <p className="text-primary mt-1 text-lg font-bold">
                    {analytics.confirmedAppointments}
                  </p>
                </div>
                <div className="border-border bg-background rounded-lg border p-3">
                  <p className="text-muted-foreground text-xs">In Progress</p>
                  <p className="text-primary mt-1 text-lg font-bold">
                    {analytics.inProgressAppointments}
                  </p>
                </div>
                <div className="border-border bg-background rounded-lg border p-3">
                  <p className="text-muted-foreground text-xs">Completed</p>
                  <p className="text-emerald-700 mt-1 text-lg font-bold">
                    {analytics.completedAppointments}
                  </p>
                </div>
                <div className="border-border bg-background rounded-lg border p-3">
                  <p className="text-muted-foreground text-xs">Cancelled</p>
                  <p className="text-muted-foreground mt-1 text-lg font-bold">
                    {analytics.cancelledAppointments}
                  </p>
                </div>
              </div>
            </div>

            {/* Monthly Revenue Chart & Table */}
            <div className="border-border bg-muted/20 rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3
                    aria-hidden="true"
                    className="text-accent size-4"
                  />
                  <h3 className="text-primary text-sm font-bold">
                    Monthly Earnings &amp; Appointment Volume
                  </h3>
                </div>
                <span className="text-muted-foreground flex items-center gap-1 text-xs">
                  <Users aria-hidden="true" className="size-3.5" />
                  {analytics.uniquePatients} unique patients
                </span>
              </div>

              {analytics.monthlyStats.length === 0 ? (
                <p className="text-muted-foreground mt-4 text-xs">
                  No monthly appointment or revenue records yet.
                </p>
              ) : (
                <div className="mt-4 space-y-5">
                  {/* Visual Bar Chart */}
                  <div className="space-y-2.5">
                    {analytics.monthlyStats.map((row) => {
                      const pct =
                        maxMonthlyRevenue > 0
                          ? Math.max(4, Math.round((row.revenue / maxMonthlyRevenue) * 100))
                          : 0;
                      return (
                        <div key={`chart-${row.month}`} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-primary font-semibold">
                              {row.month}
                            </span>
                            <span className="text-muted-foreground">
                              {row.revenue.toLocaleString()} {analytics.currency}{" "}
                              · {row.appointmentCount} appts
                            </span>
                          </div>
                          <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
                            <div
                              className="bg-accent h-full rounded-full transition-all"
                              style={{ width: `${row.revenue > 0 ? pct : 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Detailed Monthly Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[440px] text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                          <th className="py-2 pr-3">Month</th>
                          <th className="py-2 pr-3">Appointments</th>
                          <th className="py-2 pr-3">Completed</th>
                          <th className="py-2 pr-3">Paid</th>
                          <th className="py-2 text-right">Earnings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-border divide-y">
                        {analytics.monthlyStats.map((row) => (
                          <tr key={row.month}>
                            <td className="text-primary py-2.5 pr-3 font-semibold">
                              {row.month}
                            </td>
                            <td className="text-foreground py-2.5 pr-3">
                              {row.appointmentCount}
                            </td>
                            <td className="text-muted-foreground py-2.5 pr-3">
                              {row.completedCount}
                            </td>
                            <td className="text-muted-foreground py-2.5 pr-3">
                              {row.paidTransactions}
                            </td>
                            <td className="text-primary py-2.5 text-right font-semibold">
                              {row.revenue.toLocaleString()} {analytics.currency}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Patient-Wise Payment Details */}
            <div className="border-border bg-muted/20 rounded-xl border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-primary text-sm font-bold">
                    Patient-Wise Payment Details
                  </h3>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    Who paid, how much, and for which consultation appointment
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="text-muted-foreground pointer-events-none absolute top-2.5 left-2.5 size-3.5"
                    />
                    <input
                      type="search"
                      aria-label="Search patient payments"
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      placeholder="Filter patient..."
                      className="border-border bg-background text-foreground h-8 w-40 rounded-lg border pr-2.5 pl-8 text-xs focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Filter by month"
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                    className="border-border bg-background text-foreground h-8 rounded-lg border px-2.5 text-xs focus:outline-none"
                  >
                    <option value="">All Months</option>
                    {availableMonths.map((month) => (
                      <option key={month} value={month}>
                        {month}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredPatientPayments.length === 0 ? (
                <p className="text-muted-foreground mt-4 text-xs">
                  No paid patient appointments match your filter.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                        <th className="py-2 pr-3">Patient</th>
                        <th className="py-2 pr-3">Appointment</th>
                        <th className="py-2 pr-3">Paid On</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {filteredPatientPayments.map((item) => (
                        <tr key={item.paymentId}>
                          <td className="text-primary py-2.5 pr-3 font-semibold">
                            {item.patientName}
                          </td>
                          <td className="text-foreground py-2.5 pr-3">
                            {item.appointmentDate} · {item.appointmentStartTime} –{" "}
                            {item.appointmentEndTime} (
                            {item.appointmentMode === "ONLINE"
                              ? "Online"
                              : "In-Person"}
                            )
                          </td>
                          <td className="text-muted-foreground py-2.5 pr-3">
                            {new Date(item.paidAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </td>
                          <td className="text-primary py-2.5 text-right font-semibold">
                            {item.amount.toLocaleString()} {item.currency}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
