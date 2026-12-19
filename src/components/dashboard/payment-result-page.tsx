"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Download,
  Home,
  LoaderCircle,
  RefreshCw,
  UserRound,
  XCircle,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  ApiError,
  createPaymentCheckoutSession,
  getPaymentResult,
  type PaymentResult,
} from "@/lib/api-client";
import { downloadPaymentReceipt } from "@/lib/payment-receipt";
import { cn } from "@/lib/utils";

function formatDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatTimestamp(value: string | null): string {
  if (!value) return "Not available";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-US", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function formatMoney(amount: number, currency: string): string {
  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency.toUpperCase()}`;
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="border-border flex items-start justify-between gap-4 border-b py-3 last:border-0">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-primary text-right text-sm font-semibold">{value}</dd>
    </div>
  );
}

function PaymentState({
  mode,
  result,
}: {
  mode: "success" | "cancelled";
  result: PaymentResult;
}) {
  const { appointment, payment } = result;
  const isConfirmed =
    payment?.status === "PAID" && appointment.status === "CONFIRMED";
  const isPending = payment?.status === "PENDING";

  if (mode === "success" && !isConfirmed) {
    return (
      <div
        role="status"
        className="border-border bg-muted/40 rounded-2xl border p-5"
      >
        <div className="flex items-start gap-3">
          {isPending ? (
            <Clock3 aria-hidden="true" className="text-primary size-5 shrink-0" />
          ) : (
            <AlertCircle
              aria-hidden="true"
              className="text-destructive size-5 shrink-0"
            />
          )}
          <div>
            <h2 className="text-primary font-semibold">
              {isPending
                ? "Payment confirmation is pending"
                : "Payment has not been confirmed"}
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              {isPending
                ? "Stripe is still confirming this payment. Refresh this page in a moment; no duplicate payment will be created."
                : "The verified backend records do not show a completed, confirmed booking."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "cancelled" && isConfirmed) {
    return (
      <div
        role="status"
        className="border-emerald-200 bg-emerald-50 rounded-2xl border p-5 text-emerald-900"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
          <div>
            <h2 className="font-semibold">This appointment is already paid</h2>
            <p className="mt-1 text-sm opacity-80">
              The verified backend records show that your payment completed
              successfully.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export function PaymentResultPage({
  appointmentId,
  mode,
}: {
  appointmentId: string;
  mode: "success" | "cancelled";
}) {
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!appointmentId) {
        setError("Missing appointment reference.");
        setIsLoading(false);
        return;
      }

      try {
        const data = await getPaymentResult(appointmentId);
        if (!cancelled) setResult(data);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "We couldn't verify this payment.",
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
  }, [appointmentId]);

  async function retryPayment() {
    if (!result?.retryEligible || isRetrying) return;
    setIsRetrying(true);
    setRetryError(null);

    try {
      const checkout = await createPaymentCheckoutSession(
        result.appointment.id,
      );
      window.location.assign(checkout.checkoutUrl);
    } catch (caught) {
      setRetryError(
        caught instanceof Error
          ? caught.message
          : "We couldn't restart payment.",
      );
      setIsRetrying(false);
    }
  }

  if (isLoading) {
    return (
      <main className="bg-background flex min-h-screen items-center justify-center px-4">
        <div className="text-center">
          <LoaderCircle
            aria-hidden="true"
            className="text-primary mx-auto size-7 animate-spin motion-reduce:animate-none"
          />
          <p className="text-muted-foreground mt-3 text-sm">
            Verifying payment records...
          </p>
        </div>
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="bg-background flex min-h-screen items-center justify-center px-4 py-10">
        <div className="border-border bg-background w-full max-w-lg rounded-2xl border p-6 text-center shadow-sm">
          <AlertCircle
            aria-hidden="true"
            className="text-destructive mx-auto size-10"
          />
          <h1 className="font-heading text-primary mt-4 text-2xl font-semibold">
            Unable to verify payment
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {error || "This payment result is unavailable."}
          </p>
          <Link
            href="/dashboard/patient"
            className={cn(
              buttonVariants({ variant: "default" }),
              "mt-6",
            )}
          >
            Go to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const { appointment, payment } = result;
  const isConfirmed =
    payment?.status === "PAID" && appointment.status === "CONFIRMED";
  const isSuccess = mode === "success" && isConfirmed;
  const isCancelled = mode === "cancelled";
  const isAlreadyPaid = mode === "cancelled" && isConfirmed;
  const isPending = mode === "success" && payment?.status === "PENDING";
  const doctorImage = appointment.doctorImage?.trim() ?? "";
  const specialty =
    appointment.doctorSpecialty ??
    appointment.doctorDepartment ??
    "CareNest specialist";
  const transactionId =
    payment?.transactionRef ??
    payment?.stripePaymentIntentId ??
    null;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,var(--color-secondary),transparent_38%),var(--color-background)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <section className="border-border bg-background rounded-3xl border p-5 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span
              className={cn(
                "flex size-14 shrink-0 items-center justify-center rounded-2xl",
                isSuccess || isAlreadyPaid
                  ? "bg-emerald-100 text-emerald-700"
                  : isPending
                    ? "bg-secondary text-primary"
                    : "bg-amber-100 text-amber-800",
              )}
            >
              {isSuccess || isAlreadyPaid ? (
                <CheckCircle2 aria-hidden="true" className="size-7" />
              ) : isPending ? (
                <Clock3 aria-hidden="true" className="size-7" />
              ) : (
                <XCircle aria-hidden="true" className="size-7" />
              )}
            </span>
            <div>
              <p className="text-muted-foreground text-xs font-semibold tracking-[0.14em] uppercase">
                CareNest payment
              </p>
              <h1 className="font-heading text-primary mt-1 text-3xl font-semibold sm:text-4xl">
                {isSuccess
                  ? "Payment Successful!"
                  : isAlreadyPaid
                    ? "Payment Already Completed"
                  : isPending
                    ? "Payment Confirmation Pending"
                    : mode === "success"
                      ? "Payment Not Confirmed"
                      : "Payment Cancelled"}
              </h1>
              <p className="text-muted-foreground mt-2 max-w-2xl text-sm sm:text-base">
                {isSuccess
                  ? "Your payment was verified and your appointment is confirmed."
                  : isAlreadyPaid
                    ? "The verified backend records show that this appointment was already paid and confirmed."
                  : isPending
                    ? "Stripe is still confirming this payment. No duplicate payment has been created."
                    : mode === "success"
                      ? "The verified backend records do not show a completed, confirmed booking."
                      : "Your checkout was not completed. You have not been charged through this checkout attempt."}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <PaymentState mode={mode} result={result} />
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="border-border bg-background rounded-2xl border p-5 shadow-sm sm:p-6">
            <h2 className="font-heading text-primary text-lg font-semibold">
              Appointment Details
            </h2>
            <div className="mt-5 flex items-center gap-4">
              <span className="bg-secondary text-primary relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl">
                {doctorImage ? (
                  <Image
                    src={doctorImage}
                    alt={appointment.doctorName}
                    width={112}
                    height={112}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound aria-hidden="true" className="size-6" />
                )}
              </span>
              <div>
                <p className="text-primary font-semibold">
                  {appointment.doctorName}
                </p>
                <p className="text-muted-foreground mt-1 text-sm">
                  {specialty}
                </p>
              </div>
            </div>
            <dl className="mt-5">
              <DetailRow label="Appointment reference" value={appointment.id} />
              <DetailRow label="Date" value={formatDate(appointment.date)} />
              <DetailRow
                label="Time"
                value={`${appointment.startTime}-${appointment.endTime}`}
              />
              <DetailRow
                label="Consultation type"
                value={appointment.mode === "ONLINE" ? "Online" : "In person"}
              />
              <DetailRow
                label="Current status"
                value={appointment.status.replaceAll("_", " ")}
              />
            </dl>
          </section>

          <section className="border-border bg-background rounded-2xl border p-5 shadow-sm sm:p-6">
            <h2 className="font-heading text-primary text-lg font-semibold">
              Payment Details
            </h2>
            <dl className="mt-5">
              <DetailRow
                label="Payment status"
                value={
                  payment?.status === "PAID"
                    ? "Paid"
                    : payment?.status === "PENDING"
                      ? "Not Completed"
                      : payment?.status ?? "Not Completed"
                }
              />
              {payment ? (
                <>
                  <DetailRow
                    label="Transaction ID"
                    value={transactionId ?? "Not available"}
                  />
                  <DetailRow
                    label="Payment date"
                    value={
                      payment.status === "PAID"
                        ? formatTimestamp(payment.paidAt ?? payment.createdAt)
                        : "Not completed"
                    }
                  />
                  <DetailRow
                    label="Payment method"
                    value={payment.paymentMethod ?? "Stripe Checkout"}
                  />
                  <DetailRow
                    label="Consultation fee"
                    value={formatMoney(payment.amount, payment.currency)}
                  />
                  <DetailRow
                    label="Total paid"
                    value={formatMoney(payment.amount, payment.currency)}
                  />
                </>
              ) : (
                <DetailRow label="Payment record" value="Not created" />
              )}
            </dl>
          </section>
        </div>

        <section className="border-border bg-background mt-6 rounded-2xl border p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-primary font-semibold">
                {isSuccess ? "Your receipt is ready" : "Payment actions"}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                {isSuccess
                  ? "Download a printable PDF containing your verified booking and payment details."
                  : result.retryReason ??
                    "Retry payment only if this appointment remains eligible."}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {isSuccess ? (
                <Button
                  type="button"
                  onClick={() => downloadPaymentReceipt(result)}
                >
                  <Download aria-hidden="true" className="size-4" />
                  Download Receipt
                </Button>
              ) : null}
              {isCancelled && result.retryEligible ? (
                <Button
                  type="button"
                  onClick={() => void retryPayment()}
                  disabled={isRetrying}
                >
                  {isRetrying ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <RefreshCw aria-hidden="true" className="size-4" />
                  )}
                  Try Payment Again
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        {retryError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive mt-4 rounded-xl border px-4 py-3 text-sm"
          >
            {retryError}
          </div>
        ) : null}

        <nav
          aria-label="Payment result navigation"
          className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center"
        >
          <Link
            href="/dashboard/patient"
            className={buttonVariants({ variant: "outline" })}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Go to Dashboard
          </Link>
          <Link href="/" className={buttonVariants({ variant: "ghost" })}>
            <Home aria-hidden="true" className="size-4" />
            Back to Home
          </Link>
        </nav>
      </div>
    </main>
  );
}
