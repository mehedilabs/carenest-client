"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  CalendarCheck,
  CircleDollarSign,
  CreditCard,
  ReceiptText,
  Search,
  Stethoscope,
  Undo2,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  getAdminOverview,
  listAdminTransactions,
  type AdminOverview,
  type PaymentRecord,
} from "@/lib/api-client";
import {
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
import { getPaymentPillMeta, getRefundStatusLabel } from "./admin-status";

const PAGE_SIZE = 10;

const EMPTY_PAGINATION: AdminPaginationMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

const STATUS_FILTERS: {
  value: PaymentRecord["status"] | "";
  label: string;
}[] = [
  { value: "", label: "All statuses" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "EXPIRED", label: "Expired" },
  { value: "REFUNDED", label: "Refunded" },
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

export function AdminTransactions() {
  const [transactions, setTransactions] = useState<PaymentRecord[]>([]);
  const [pagination, setPagination] =
    useState<AdminPaginationMeta>(EMPTY_PAGINATION);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOverviewLoading, setIsOverviewLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    PaymentRecord["status"] | ""
  >("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedTransaction, setSelectedTransaction] =
    useState<PaymentRecord | null>(null);

  const refreshAll = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchTransactions() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await listAdminTransactions({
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

        setTransactions(result.transactions);
        setPagination(result.pagination);
      } catch (loadError) {
        if (cancelled) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load transactions.",
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchTransactions();

    return () => {
      cancelled = true;
    };
  }, [search, statusFilter, page, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    async function fetchOverview() {
      setIsOverviewLoading(true);

      try {
        const result = await getAdminOverview();
        if (!cancelled) {
          setOverview(result);
        }
      } catch {
        // Summary figures are optional; the transaction ledger remains usable.
      } finally {
        if (!cancelled) {
          setIsOverviewLoading(false);
        }
      }
    }

    void fetchOverview();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!selectedTransaction) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedTransaction(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedTransaction]);

  const hasActiveFilters = Boolean(search || statusFilter);
  const pagePaidTotal = transactions
    .filter((transaction) => transaction.status === "PAID")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const pageCurrency =
    transactions.find((transaction) => transaction.currency)?.currency ??
    overview?.currency ??
    "BDT";

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("");
    setPage(1);
  }

  const header = (
    <AdminPageHeader
      eyebrow="Finance & ledger"
      title="Transactions"
      description="Trace consultation payments from checkout through settlement and refunds, with linked patient, doctor, and appointment context."
      actions={
        <AdminRefreshButton
          onClick={refreshAll}
          isRefreshing={isLoading && transactions.length > 0}
          disabled={isLoading}
          label="Refresh ledger"
        />
      }
    />
  );

  const selectedStatusPill = selectedTransaction
    ? getPaymentPillMeta(selectedTransaction.status)
    : null;

  return (
    <div className="space-y-7">
      {header}

      <dl className="grid gap-px overflow-hidden rounded-[26px] border border-admin-line bg-admin-line admin-panel-shadow sm:grid-cols-3">
        <div className="bg-admin-surface min-w-0 p-5 sm:p-6">
          <dt className="text-admin-muted flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.18em] uppercase">
            Collected revenue
            <span className="bg-admin-mint text-admin-moss flex size-8 items-center justify-center rounded-xl">
              <CircleDollarSign aria-hidden="true" className="size-4" />
            </span>
          </dt>
          <dd className="font-heading text-admin-ink mt-3 text-2xl font-bold tracking-[-0.04em] tabular-nums sm:text-3xl">
            {isOverviewLoading && !overview ? (
              <AdminSkeleton className="h-8 w-36" />
            ) : overview ? (
              formatMoney(overview.totalRevenue, overview.currency)
            ) : (
              "—"
            )}
          </dd>
          <dd className="text-admin-muted mt-1.5 text-xs leading-relaxed">
            Paid consultation revenue across CareNest.
          </dd>
        </div>

        <div className="bg-admin-surface min-w-0 p-5 sm:p-6">
          <dt className="text-admin-muted flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.18em] uppercase">
            Paid transactions
            <span className="bg-secondary text-primary flex size-8 items-center justify-center rounded-xl">
              <ReceiptText aria-hidden="true" className="size-4" />
            </span>
          </dt>
          <dd className="font-heading text-admin-ink mt-3 text-2xl font-bold tracking-[-0.04em] tabular-nums sm:text-3xl">
            {isOverviewLoading && !overview ? (
              <AdminSkeleton className="h-8 w-24" />
            ) : overview ? (
              overview.paidTransactions.toLocaleString("en-US")
            ) : (
              "—"
            )}
          </dd>
          <dd className="text-admin-muted mt-1.5 text-xs leading-relaxed">
            Settled payment records in MongoDB.
          </dd>
        </div>

        <div className="bg-admin-surface min-w-0 p-5 sm:p-6">
          <dt className="text-admin-muted flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.18em] uppercase">
            Ledger matches
            <span className="bg-amber-50 text-amber-800 flex size-8 items-center justify-center rounded-xl">
              <CreditCard aria-hidden="true" className="size-4" />
            </span>
          </dt>
          <dd className="font-heading text-admin-ink mt-3 text-2xl font-bold tracking-[-0.04em] tabular-nums sm:text-3xl">
            {isLoading && transactions.length === 0 ? (
              <AdminSkeleton className="h-8 w-20" />
            ) : (
              pagination.total.toLocaleString("en-US")
            )}
          </dd>
          <dd className="text-admin-muted mt-1.5 text-xs leading-relaxed">
            {pagination.total > 0
              ? `${formatMoney(pagePaidTotal, pageCurrency)} paid on this page.`
              : "Records matching the current filters."}
          </dd>
        </div>
      </dl>

      <AdminPanel
        title="Payment ledger"
        description="Server-paginated transaction records. Search by transaction reference, payment intent, or checkout session ID."
        action={
          <span className="bg-secondary text-admin-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold">
            <CreditCard aria-hidden="true" className="size-3.5" />
            {pagination.total} matching
          </span>
        }
      >
        <div className="mb-5 space-y-3">
          <div
            role="group"
            aria-label="Filter transactions by status"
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
                placeholder="Search transaction reference or Stripe ID"
                aria-label="Search transactions"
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
                  onClick={resetFilters}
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
          <AdminErrorState message={error} onRetry={refreshAll} />
        ) : transactions.length === 0 ? (
          <AdminEmptyState
            icon={CreditCard}
            title="No transactions found"
            description={
              hasActiveFilters
                ? "No payment records match the current search and status filter. Try clearing one of them."
                : "Checkout payments will appear here as patients pay for consultations."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetFilters}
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
              <table className="w-full min-w-[940px] text-left text-sm">
                <thead>
                  <tr className="border-admin-line/80 text-admin-muted border-b text-[10px] font-bold tracking-[0.14em] uppercase">
                    <th className="pb-3 pr-4">Transaction</th>
                    <th className="pb-3 pr-4">Patient / Appointment</th>
                    <th className="pb-3 pr-4">Doctor</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-admin-line/70 divide-y">
                  {transactions.map((transaction) => {
                    const statusPill = getPaymentPillMeta(transaction.status);
                    const patientLabel =
                      transaction.patientName?.trim() || "Unlinked patient";
                    const doctorLabel =
                      transaction.doctorName?.trim() || "Unlinked doctor";

                    return (
                      <tr key={transaction.id}>
                        <td className="py-3.5 pr-4">
                          <p className="text-admin-ink font-mono text-xs font-semibold">
                            {transaction.transactionRef ?? "No reference"}
                          </p>
                          <p className="text-admin-muted mt-0.5 font-mono text-[10px]">
                            #{transaction.id.slice(-8)}
                          </p>
                          <p className="text-admin-muted mt-0.5 text-[11px]">
                            {formatDate(transaction.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <AdminAvatar name={patientLabel} size="sm" />
                            <div className="min-w-0">
                              <p className="text-admin-ink max-w-40 truncate text-xs font-semibold">
                                {patientLabel}
                              </p>
                              <p className="text-admin-muted mt-0.5 max-w-40 truncate font-mono text-[10px]">
                                Appt #{transaction.appointmentId.slice(-8)}
                              </p>
                            </div>
                          </div>
                          <p className="text-admin-muted mt-1.5 text-[11px]">
                            {transaction.appointmentDate
                              ? formatDate(transaction.appointmentDate)
                              : "No appointment date"}
                            {transaction.appointmentMode
                              ? ` · ${formatMode(transaction.appointmentMode)}`
                              : ""}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="text-admin-ink max-w-40 truncate text-xs font-semibold">
                            {doctorLabel}
                          </p>
                          <p className="text-admin-muted mt-0.5 text-[11px]">
                            {transaction.paymentMethod ?? "Stripe Checkout"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="text-admin-ink text-xs font-bold whitespace-nowrap tabular-nums">
                            {formatMoney(transaction.amount, transaction.currency)}
                          </p>
                          <p className="text-admin-muted mt-0.5 text-[11px]">
                            {transaction.paidAt
                              ? `Paid ${formatDate(transaction.paidAt)}`
                              : "Not paid"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <AdminPill
                            label={statusPill.label}
                            tone={statusPill.tone}
                          />
                          {transaction.refundStatus !== "NONE" ? (
                            <p className="text-admin-muted mt-1.5 text-[11px]">
                              {getRefundStatusLabel(transaction.refundStatus)}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedTransaction(transaction)}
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
              {transactions.map((transaction) => {
                const statusPill = getPaymentPillMeta(transaction.status);
                const patientLabel =
                  transaction.patientName?.trim() || "Unlinked patient";
                const doctorLabel =
                  transaction.doctorName?.trim() || "Unlinked doctor";

                return (
                  <article
                    key={transaction.id}
                    className="border-admin-line/80 bg-admin-surface rounded-2xl border p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AdminAvatar name={patientLabel} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-admin-ink truncate text-sm font-semibold">
                              {patientLabel}
                            </p>
                            <p className="text-admin-muted mt-0.5 flex items-center gap-1.5 truncate text-xs">
                              <Stethoscope
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                              />
                              {doctorLabel}
                            </p>
                          </div>
                          <AdminPill
                            label={statusPill.label}
                            tone={statusPill.tone}
                          />
                        </div>
                        <p className="text-admin-muted mt-2 font-mono text-[10px] break-all">
                          {transaction.transactionRef ?? "No transaction reference"}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-admin-ink text-sm font-bold tabular-nums">
                              {formatMoney(transaction.amount, transaction.currency)}
                            </p>
                            <p className="text-admin-muted mt-0.5 text-[11px]">
                              {transaction.appointmentDate
                                ? formatDate(transaction.appointmentDate)
                                : "No appointment date"}
                              {transaction.refundStatus !== "NONE"
                                ? ` · ${getRefundStatusLabel(transaction.refundStatus)}`
                                : ""}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedTransaction(transaction)}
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

      {selectedTransaction && selectedStatusPill ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close transaction details"
            onClick={() => setSelectedTransaction(null)}
            className="admin-overlay-enter bg-primary/40 fixed inset-0 cursor-default backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-transaction-detail-title"
            className="admin-dialog-enter admin-panel-shadow bg-card border-border relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border shadow-2xl sm:rounded-2xl"
          >
            <div className="border-admin-line bg-admin-surface flex items-start justify-between gap-4 border-b p-5 sm:p-6">
              <div className="min-w-0">
                <p className="text-admin-coral text-[10px] font-bold tracking-[0.2em] uppercase">
                  Transaction record
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h2
                    id="admin-transaction-detail-title"
                    className="font-heading text-admin-ink text-xl font-bold tracking-[-0.02em]"
                  >
                    {formatMoney(
                      selectedTransaction.amount,
                      selectedTransaction.currency,
                    )}
                  </h2>
                  <AdminPill
                    label={selectedStatusPill.label}
                    tone={selectedStatusPill.tone}
                  />
                </div>
                <p className="text-admin-muted mt-1 font-mono text-[11px] break-all">
                  {selectedTransaction.transactionRef ??
                    "No transaction reference assigned"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                aria-label="Close transaction details"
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
                      name={
                        selectedTransaction.patientName?.trim() ||
                        "Unlinked patient"
                      }
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-admin-ink truncate text-sm font-semibold">
                        {selectedTransaction.patientName?.trim() ||
                          "Unlinked patient"}
                      </p>
                      <p className="text-admin-muted mt-0.5 font-mono text-[10px] break-all">
                        {selectedTransaction.patientId}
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
                      name={
                        selectedTransaction.doctorName?.trim() ||
                        "Unlinked doctor"
                      }
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-admin-ink truncate text-sm font-semibold">
                        {selectedTransaction.doctorName?.trim() ||
                          "Unlinked doctor"}
                      </p>
                      <p className="text-admin-muted mt-0.5 font-mono text-[10px] break-all">
                        {selectedTransaction.doctorId}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <section>
                <h3 className="font-heading text-admin-ink text-base font-bold">
                  Payment details
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailField
                    label="Amount"
                    value={formatMoney(
                      selectedTransaction.amount,
                      selectedTransaction.currency,
                    )}
                  />
                  <DetailField
                    label="Payment status"
                    value={selectedStatusPill.label}
                  />
                  <DetailField
                    label="Refund status"
                    value={getRefundStatusLabel(
                      selectedTransaction.refundStatus,
                    )}
                  />
                  <DetailField
                    label="Payment method"
                    value={
                      selectedTransaction.paymentMethod ?? "Stripe Checkout"
                    }
                  />
                  <DetailField
                    label="Paid at"
                    value={formatDateTime(selectedTransaction.paidAt)}
                  />
                  <DetailField
                    label="Refunded at"
                    value={formatDateTime(selectedTransaction.refundedAt)}
                  />
                  {selectedTransaction.refundReason ? (
                    <DetailField
                      label="Refund reason"
                      value={selectedTransaction.refundReason}
                      wide
                    />
                  ) : null}
                </dl>
              </section>

              <section>
                <h3 className="font-heading text-admin-ink text-base font-bold">
                  Linked appointment
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailField
                    label="Appointment ID"
                    value={selectedTransaction.appointmentId}
                    mono
                    wide
                  />
                  <DetailField
                    label="Appointment date"
                    value={formatDate(selectedTransaction.appointmentDate)}
                  />
                  <DetailField
                    label="Appointment mode"
                    value={formatMode(selectedTransaction.appointmentMode)}
                  />
                  <DetailField
                    label="Time range"
                    value={
                      selectedTransaction.appointmentStartTime &&
                      selectedTransaction.appointmentEndTime
                        ? `${selectedTransaction.appointmentStartTime} – ${selectedTransaction.appointmentEndTime}`
                        : "—"
                    }
                    wide
                  />
                </dl>
              </section>

              <section>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-admin-ink text-base font-bold">
                    Stripe & system references
                  </h3>
                  <span className="text-admin-muted inline-flex items-center gap-1.5 text-[11px]">
                    <Undo2 aria-hidden="true" className="size-3.5" />
                    Read-only ledger record
                  </span>
                </div>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailField
                    label="Transaction reference"
                    value={
                      selectedTransaction.transactionRef ?? "Not assigned"
                    }
                    mono
                    wide
                  />
                  <DetailField
                    label="Stripe payment intent"
                    value={
                      selectedTransaction.stripePaymentIntentId ??
                      "Not assigned"
                    }
                    mono
                    wide
                  />
                  <DetailField
                    label="Stripe checkout session"
                    value={selectedTransaction.stripeCheckoutSessionId}
                    mono
                    wide
                  />
                  <DetailField
                    label="Stripe refund ID"
                    value={
                      selectedTransaction.stripeRefundId ?? "Not applicable"
                    }
                    mono
                    wide
                  />
                  <DetailField
                    label="Payment record ID"
                    value={selectedTransaction.id}
                    mono
                    wide
                  />
                  <DetailField
                    label="Created"
                    value={formatDateTime(selectedTransaction.createdAt)}
                  />
                  <DetailField
                    label="Last updated"
                    value={formatDateTime(selectedTransaction.updatedAt)}
                  />
                  <DetailField
                    label="Dismissed"
                    value={formatDateTime(selectedTransaction.dismissedAt)}
                    wide
                  />
                </dl>
              </section>

              <div className="border-admin-line text-admin-muted flex items-start gap-3 rounded-2xl border border-dashed bg-muted/40 p-4 text-xs leading-relaxed">
                <CalendarCheck
                  aria-hidden="true"
                  className="text-admin-moss mt-0.5 size-4 shrink-0"
                />
                <p>
                  Transaction records are generated by Stripe Checkout and
                  displayed here for oversight. Refunds and payment statuses
                  are managed by the payment workflow rather than edited in the
                  admin console.
                </p>
              </div>
            </div>

            <div className="border-admin-line bg-admin-surface/95 border-t p-4 sm:p-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedTransaction(null)}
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
