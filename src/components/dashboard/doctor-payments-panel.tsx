"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

import {
  SectionCard,
  StatusBadge,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  listDoctorPayments,
  type DoctorsPaginationMeta,
  type PaymentRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 10;

const DEFAULT_PAGINATION: DoctorsPaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
};

function getPaymentStatusBadge(payment: PaymentRecord): {
  label: string;
  tone: BadgeTone;
} {
  if (payment.refundStatus === "SUCCEEDED" || payment.status === "REFUNDED") {
    return { label: "Refunded", tone: "cancelled" };
  }
  if (payment.refundStatus === "PENDING") {
    return { label: "Refund Pending", tone: "pending" };
  }
  switch (payment.status) {
    case "PAID":
      return { label: "Paid", tone: "confirmed" };
    case "FAILED":
      return { label: "Failed", tone: "cancelled" };
    case "EXPIRED":
      return { label: "Expired", tone: "cancelled" };
    case "PENDING":
    default:
      return { label: "Pending", tone: "pending" };
  }
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DoctorPaymentsPanel({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [pagination, setPagination] =
    useState<DoctorsPaginationMeta>(DEFAULT_PAGINATION);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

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
        const result = await listDoctorPayments({
          page,
          limit: PAGE_LIMIT,
          ...(statusFilter ? { status: statusFilter } : {}),
        });
        if (!cancelled) {
          setPayments(result.payments);
          setPagination(result.pagination);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load payment transactions right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [operatorVerified, page, statusFilter, refreshTick]);

  return (
    <SectionCard
      id="payments"
      title="Payment Transactions"
      description="Detailed transaction history for patient consultation payments"
      action={
        operatorVerified ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter transactions by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border-border bg-background text-foreground h-9 rounded-lg border px-2.5 text-xs focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="EXPIRED">Expired</option>
              <option value="REFUNDED">Refunded</option>
            </select>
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
                className={cn(
                  "size-3.5",
                  isLoading && "animate-spin motion-reduce:animate-none",
                )}
              />
              Refresh
            </Button>
          </div>
        ) : null
      }
    >
      {!operatorVerified ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 sm:text-sm">
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-amber-700"
            />
            <p>
              Payment transaction history unlocks once an administrator approves
              your specialist profile.
            </p>
          </div>
        </div>
      ) : isLoading ? (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm">
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          Loading payment transactions...
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
        >
          <div className="text-destructive flex items-start gap-2 text-xs sm:text-sm">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : payments.length === 0 ? (
        <div className="border-border bg-muted/20 rounded-xl border border-dashed p-8 text-center">
          <CreditCard
            aria-hidden="true"
            className="text-muted-foreground mx-auto size-8"
          />
          <p className="text-primary mt-2 text-sm font-semibold">
            No payment transactions found
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {statusFilter
              ? "No transactions match the selected status filter."
              : "Patient consultation payment records will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {payments.map((payment) => {
              const badge = getPaymentStatusBadge(payment);
              const txId =
                payment.transactionRef ||
                payment.stripePaymentIntentId ||
                payment.stripeCheckoutSessionId;
              const isFailedOrRefunded =
                payment.status === "FAILED" ||
                payment.status === "REFUNDED" ||
                payment.refundStatus !== "NONE";

              return (
                <div
                  key={payment.id}
                  className="border-border bg-muted/30 space-y-2.5 rounded-xl border p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-primary truncate text-sm font-bold">
                          {payment.patientName || "Patient"}
                        </p>
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </div>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        Appointment:{" "}
                        {payment.appointmentDate
                          ? `${payment.appointmentDate} · ${payment.appointmentStartTime ?? ""} – ${payment.appointmentEndTime ?? ""}`
                          : payment.appointmentId}
                        {payment.appointmentMode
                          ? ` (${payment.appointmentMode === "ONLINE" ? "Online" : "In-Person"})`
                          : ""}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-primary text-sm font-bold">
                        {payment.amount.toLocaleString()}{" "}
                        {payment.currency.toUpperCase()}
                      </p>
                      <p className="text-muted-foreground text-[11px]">
                        {payment.paymentMethod || "Stripe Checkout"}
                      </p>
                    </div>
                  </div>

                  <dl className="border-border grid grid-cols-1 gap-2 border-t pt-2.5 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Payment Date &amp; Time</dt>
                      <dd className="text-foreground font-medium">
                        {formatDateTime(payment.paidAt ?? payment.createdAt)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">Transaction ID</dt>
                      <dd className="text-foreground truncate font-mono text-[11px]">
                        {txId}
                      </dd>
                    </div>
                  </dl>

                  {isFailedOrRefunded ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-950">
                      <p className="font-semibold">
                        {payment.status === "FAILED"
                          ? "Payment Failed"
                          : `Refund Status: ${payment.refundStatus}`}
                      </p>
                      {payment.refundReason ? (
                        <p className="mt-0.5">Reason: {payment.refundReason}</p>
                      ) : null}
                      {payment.stripeRefundId ? (
                        <p className="mt-0.5 font-mono text-[11px]">
                          Refund ID: {payment.stripeRefundId}
                        </p>
                      ) : null}
                      {payment.refundedAt ? (
                        <p className="mt-0.5">
                          Refunded at: {formatDateTime(payment.refundedAt)}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {pagination.totalPages > 1 ? (
            <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs">
              <p className="text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} transactions)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="gap-1"
                >
                  <ChevronLeft className="size-3.5" />
                  Prev
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="gap-1"
                >
                  Next
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </SectionCard>
  );
}
