"use client";

import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  CalendarCheck,
  CreditCard,
  Search,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  listAdminAppointments,
  type AdminAppointment,
  type AppointmentStatus,
} from "@/lib/api-client";
import {
  formatAttendance,
  formatDate,
  formatDateTime,
  formatMode,
  formatMoney,
} from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import {
  AdminAvatar,
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminPill,
  AdminRefreshButton,
  AdminSkeleton,
  adminInputClass,
  type AdminPaginationMeta,
} from "./admin-ui";
import {
  getAppointmentPillMeta,
  getPaymentPillMeta,
  getRefundStatusLabel,
} from "./admin-status";

const PAGE_SIZE = 10;

const EMPTY_PAGINATION: AdminPaginationMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

const STATUS_FILTERS: { value: AppointmentStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

function DetailField({
  label,
  value,
  mono = false,
  wide = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        "border-admin-line/80 bg-muted/40 rounded-2xl border p-3.5",
        wide && "sm:col-span-2",
      )}
    >
      <dt className="text-admin-muted text-[10px] font-bold tracking-[0.14em] uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          "text-admin-ink mt-1.5 text-sm font-semibold break-words",
          mono && "font-mono text-[11px] leading-relaxed",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function AdminAppointments() {
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [pagination, setPagination] =
    useState<AdminPaginationMeta>(EMPTY_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "">("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedAppointment, setSelectedAppointment] =
    useState<AdminAppointment | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchAppointments() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await listAdminAppointments({
          search,
          status: statusFilter,
          page,
          limit: PAGE_SIZE,
        });

        if (cancelled) {
          return;
        }

        if (
          result.pagination.total > 0 &&
          result.pagination.totalPages > 0 &&
          page > result.pagination.totalPages
        ) {
          setPage(result.pagination.totalPages);
          return;
        }

        setAppointments(result.appointments);
        setPagination(result.pagination);
      } catch (loadError) {
        if (cancelled) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load appointments.",
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchAppointments();

    return () => {
      cancelled = true;
    };
  }, [search, statusFilter, page, refreshKey]);

  useEffect(() => {
    if (!selectedAppointment) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedAppointment(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedAppointment]);

  const hasActiveFilters = Boolean(search || statusFilter);

  const header = (
    <AdminPageHeader
      eyebrow="Care operations"
      title="Appointments"
      description="Review every consultation across the platform, including patient and doctor details, schedule, visit mode, appointment status, and linked payment state."
      actions={
        <AdminRefreshButton
          onClick={() => setRefreshKey((key) => key + 1)}
          isRefreshing={isLoading && appointments.length > 0}
          disabled={isLoading}
          label="Refresh appointments"
        />
      }
    />
  );

  const selectedStatusPill = selectedAppointment
    ? getAppointmentPillMeta(selectedAppointment.status)
    : null;
  const selectedPaymentPill = selectedAppointment
    ? getPaymentPillMeta(selectedAppointment.payment?.status)
    : null;
  const selectedCurrency =
    selectedAppointment?.payment?.currency ?? "BDT";

  return (
    <div className="space-y-7">
      {header}

      <AdminPanel
        title="Consultation ledger"
        description="Server-paginated bookings with status filters and patient or doctor search."
        action={
          <span className="bg-secondary text-admin-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold">
            <CalendarCheck aria-hidden="true" className="size-3.5" />
            {pagination.total} matching
          </span>
        }
      >
        <div className="mb-5 space-y-3">
          <div
            role="group"
            aria-label="Filter appointments by status"
            className="flex flex-wrap gap-2"
          >
            {STATUS_FILTERS.map((option) => {
              const active = statusFilter === option.value;
              return (
                <button
                  key={option.value || "ALL"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStatusFilter(option.value);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                    active
                      ? "border-admin-ink bg-admin-ink text-white"
                      : "border-admin-line bg-admin-surface text-admin-muted hover:border-admin-moss/40 hover:text-admin-ink",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
            className="border-admin-line/80 bg-muted/40 flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="text-admin-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by patient or doctor name"
                aria-label="Search appointments"
                className={cn(adminInputClass, "pl-10")}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                className="bg-admin-ink hover:bg-admin-ink-soft h-10 gap-1.5 rounded-xl px-4 text-white"
              >
                <Search aria-hidden="true" className="size-3.5" />
                Search
              </Button>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setStatusFilter("");
                    setPage(1);
                  }}
                  className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-10 rounded-xl"
                >
                  Reset
                </Button>
              ) : null}
            </div>
          </form>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <AdminSkeleton key={index} className="h-[82px] w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <AdminErrorState
            message={error}
            onRetry={() => setRefreshKey((key) => key + 1)}
          />
        ) : appointments.length === 0 ? (
          <AdminEmptyState
            icon={CalendarCheck}
            title="No appointments found"
            description={
              hasActiveFilters
                ? "No bookings match the current search and status filter. Try clearing one of them."
                : "Patient bookings will appear here as soon as they are created."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setStatusFilter("");
                    setPage(1);
                  }}
                  className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary"
                >
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-admin-line/80 text-admin-muted border-b text-[10px] font-bold tracking-[0.14em] uppercase">
                    <th className="pb-3 pr-4">Patient / Doctor</th>
                    <th className="pb-3 pr-4">Schedule & mode</th>
                    <th className="pb-3 pr-4">Fee & payment</th>
                    <th className="pb-3 pr-4">Appointment</th>
                    <th className="pb-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-admin-line/70 divide-y">
                  {appointments.map((appointment) => {
                    const statusPill = getAppointmentPillMeta(
                      appointment.status,
                    );
                    const paymentPill = getPaymentPillMeta(
                      appointment.payment?.status,
                    );
                    const currency =
                      appointment.payment?.currency ?? "BDT";

                    return (
                      <tr key={appointment.id}>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            <AdminAvatar
                              name={appointment.patientName}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="text-admin-ink truncate font-semibold">
                                {appointment.patientName}
                              </p>
                              <p className="text-admin-muted mt-0.5 flex items-center gap-1.5 truncate text-xs">
                                <Stethoscope
                                  aria-hidden="true"
                                  className="size-3.5 shrink-0"
                                />
                                {appointment.doctorName}
                              </p>
                              <p className="text-admin-muted mt-0.5 font-mono text-[10px]">
                                #{appointment.id.slice(-8)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs">
                          <p className="text-admin-ink font-semibold">
                            {formatDate(appointment.date)}
                          </p>
                          <p className="text-admin-muted mt-0.5">
                            {appointment.startTime} – {appointment.endTime}
                          </p>
                          <p className="text-admin-moss mt-1 font-medium">
                            {formatMode(appointment.mode)}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="text-admin-ink text-xs font-semibold whitespace-nowrap tabular-nums">
                            {formatMoney(
                              appointment.consultationFee,
                              currency,
                            )}
                          </p>
                          <div className="mt-1.5">
                            <AdminPill
                              label={paymentPill.label}
                              tone={paymentPill.tone}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <AdminPill
                            label={statusPill.label}
                            tone={statusPill.tone}
                          />
                        </td>
                        <td className="py-3.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedAppointment(appointment)}
                            className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-9 gap-1.5 rounded-xl"
                          >
                            View
                            <ArrowUpRight
                              aria-hidden="true"
                              className="size-3.5"
                            />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {appointments.map((appointment) => {
                const statusPill = getAppointmentPillMeta(
                  appointment.status,
                );
                const paymentPill = getPaymentPillMeta(
                  appointment.payment?.status,
                );
                const currency = appointment.payment?.currency ?? "BDT";

                return (
                  <article
                    key={appointment.id}
                    className="border-admin-line/80 bg-admin-surface rounded-2xl border p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AdminAvatar name={appointment.patientName} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-admin-ink truncate text-sm font-semibold">
                              {appointment.patientName}
                            </p>
                            <p className="text-admin-muted mt-0.5 flex items-center gap-1.5 truncate text-xs">
                              <Stethoscope
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                              />
                              {appointment.doctorName}
                            </p>
                          </div>
                          <AdminPill
                            label={statusPill.label}
                            tone={statusPill.tone}
                          />
                        </div>
                        <div className="text-admin-muted mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          <span>{formatDate(appointment.date)}</span>
                          <span>
                            {appointment.startTime} – {appointment.endTime}
                          </span>
                          <span className="text-admin-moss font-medium">
                            {formatMode(appointment.mode)}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-admin-ink text-xs font-semibold tabular-nums">
                              {formatMoney(
                                appointment.consultationFee,
                                currency,
                              )}
                            </span>
                            <AdminPill
                              label={paymentPill.label}
                              tone={paymentPill.tone}
                            />
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedAppointment(appointment)}
                            className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-9 gap-1.5 rounded-xl"
                          >
                            View details
                            <ArrowUpRight
                              aria-hidden="true"
                              className="size-3.5"
                            />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <AdminPagination
              pagination={pagination}
              onPageChange={setPage}
              disabled={isLoading}
            />
          </>
        )}
      </AdminPanel>

      {selectedAppointment && selectedStatusPill && selectedPaymentPill ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close appointment details"
            onClick={() => setSelectedAppointment(null)}
            className="admin-overlay-enter bg-primary/40 fixed inset-0 cursor-default backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-appointment-detail-title"
            className="admin-dialog-enter admin-panel-shadow bg-card border-border relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border shadow-2xl sm:rounded-2xl"
          >
            <div className="border-admin-line bg-admin-surface flex items-start justify-between gap-4 border-b p-5 sm:p-6">
              <div className="min-w-0">
                <p className="text-admin-coral text-[10px] font-bold tracking-[0.2em] uppercase">
                  Appointment record
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h2
                    id="admin-appointment-detail-title"
                    className="font-heading text-admin-ink truncate text-xl font-bold tracking-[-0.02em]"
                  >
                    {selectedAppointment.patientName}
                  </h2>
                  <AdminPill
                    label={selectedStatusPill.label}
                    tone={selectedStatusPill.tone}
                  />
                </div>
                <p className="text-admin-muted mt-1 font-mono text-[11px]">
                  #{selectedAppointment.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
                aria-label="Close appointment details"
                className="text-admin-muted hover:bg-secondary hover:text-admin-ink rounded-xl p-2 transition-colors"
              >
                <X aria-hidden="true" className="size-4.5" />
              </button>
            </div>

            <div className="admin-sheet-scroll min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border-admin-line bg-admin-surface rounded-2xl border p-4">
                  <div className="text-admin-muted flex items-center gap-2 text-[10px] font-bold tracking-[0.14em] uppercase">
                    <UserRound aria-hidden="true" className="size-3.5" />
                    Patient
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <AdminAvatar
                      name={selectedAppointment.patientName}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-admin-ink truncate text-sm font-semibold">
                        {selectedAppointment.patientName}
                      </p>
                      <p className="text-admin-muted mt-0.5 font-mono text-[10px] break-all">
                        {selectedAppointment.patientId}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-admin-line bg-admin-surface rounded-2xl border p-4">
                  <div className="text-admin-muted flex items-center gap-2 text-[10px] font-bold tracking-[0.14em] uppercase">
                    <Stethoscope aria-hidden="true" className="size-3.5" />
                    Doctor / Specialist
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <AdminAvatar
                      name={selectedAppointment.doctorName}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-admin-ink truncate text-sm font-semibold">
                        {selectedAppointment.doctorName}
                      </p>
                      <p className="text-admin-muted mt-0.5 font-mono text-[10px] break-all">
                        {selectedAppointment.doctorId}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <section>
                <h3 className="font-heading text-admin-ink text-base font-bold">
                  Schedule & visit
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailField
                    label="Appointment date"
                    value={formatDate(selectedAppointment.date)}
                  />
                  <DetailField
                    label="Time range"
                    value={`${selectedAppointment.startTime} – ${selectedAppointment.endTime}`}
                  />
                  <DetailField
                    label="Consultation mode"
                    value={formatMode(selectedAppointment.mode)}
                  />
                  <DetailField
                    label="Consultation fee"
                    value={formatMoney(
                      selectedAppointment.consultationFee,
                      selectedCurrency,
                    )}
                  />
                  <DetailField
                    label="Attendance"
                    value={formatAttendance(
                      selectedAppointment.attendanceStatus,
                    )}
                  />
                  <DetailField
                    label="Appointment status"
                    value={selectedStatusPill.label}
                  />
                </dl>
              </section>

              <section>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-admin-ink text-base font-bold">
                    Linked payment
                  </h3>
                  <AdminPill
                    label={selectedPaymentPill.label}
                    tone={selectedPaymentPill.tone}
                  />
                </div>

                {selectedAppointment.payment ? (
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    <DetailField
                      label="Amount"
                      value={formatMoney(
                        selectedAppointment.payment.amount,
                        selectedAppointment.payment.currency,
                      )}
                    />
                    <DetailField
                      label="Payment status"
                      value={selectedPaymentPill.label}
                    />
                    <DetailField
                      label="Refund state"
                      value={getRefundStatusLabel(
                        selectedAppointment.payment.refundStatus,
                      )}
                    />
                    <DetailField
                      label="Payment method"
                      value={selectedAppointment.payment.paymentMethod}
                    />
                    <DetailField
                      label="Paid at"
                      value={formatDateTime(
                        selectedAppointment.payment.paidAt,
                      )}
                    />
                    <DetailField
                      label="Refunded at"
                      value={formatDateTime(
                        selectedAppointment.payment.refundedAt,
                      )}
                    />
                    <DetailField
                      label="Transaction reference"
                      value={
                        selectedAppointment.payment.transactionRef ??
                        "Not assigned"
                      }
                      mono
                      wide
                    />
                    <DetailField
                      label="Stripe payment intent"
                      value={
                        selectedAppointment.payment.stripePaymentIntentId ??
                        "Not assigned"
                      }
                      mono
                      wide
                    />
                    <DetailField
                      label="Stripe checkout session"
                      value={
                        selectedAppointment.payment.stripeCheckoutSessionId
                      }
                      mono
                      wide
                    />
                    <DetailField
                      label="Payment record ID"
                      value={selectedAppointment.payment.id}
                      mono
                      wide
                    />
                  </dl>
                ) : (
                  <div className="border-admin-line text-admin-muted mt-3 flex items-start gap-3 rounded-2xl border border-dashed bg-muted/40 p-4 text-xs leading-relaxed">
                    <CreditCard
                      aria-hidden="true"
                      className="text-admin-muted mt-0.5 size-4 shrink-0"
                    />
                    <p>
                      No payment record is linked to this appointment yet. A
                      payment will appear here after a checkout session is
                      created for the booking.
                    </p>
                  </div>
                )}
              </section>

              <section>
                <h3 className="font-heading text-admin-ink text-base font-bold">
                  Record timestamps
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailField
                    label="Created"
                    value={formatDateTime(selectedAppointment.createdAt)}
                  />
                  <DetailField
                    label="Last updated"
                    value={formatDateTime(selectedAppointment.updatedAt)}
                  />
                </dl>
              </section>
            </div>

            <div className="border-admin-line bg-admin-surface/95 border-t p-4 sm:p-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedAppointment(null)}
                className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-10 w-full rounded-xl sm:w-auto"
              >
                Close details
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
