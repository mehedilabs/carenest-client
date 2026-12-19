"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CreditCard,
  Download,
  FileText,
  LoaderCircle,
  MapPin,
  NotebookPen,
  ReceiptText,
  RefreshCw,
  Search,
  Star,
  Stethoscope,
  Timer,
  UserRound,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  SectionCard,
  StatusBadge,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { PatientNotesView } from "@/components/dashboard/patient-notes-view";
import { PatientPrescriptionsView } from "@/components/dashboard/patient-prescriptions-view";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  ApiError,
  cancelAppointment,
  createPaymentCheckoutSession,
  dismissAppointment,
  dismissPayment,
  listMyAppointments,
  listMyPayments,
  listPatientConsultationNotes,
  listPatientPrescriptions,
  submitAppointmentReview,
  type ConsultationNoteRecord,
  type PatientAppointment,
  type PaymentRecord,
  type PrescriptionRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

function getDoctorInitials(name: string): string {
  return (
    name
      .replace(/^Dr\.?\s+/i, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "DR"
  );
}

function AppointmentDoctorAvatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = image?.trim() ?? "";
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div className="bg-secondary text-primary border-border relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-xs font-bold">
      {showImage ? (
        <Image
          src={src}
          alt={name}
          width={88}
          height={88}
          unoptimized
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getDoctorInitials(name)}</span>
      )}
    </div>
  );
}

function computeRemainingSeconds(expiresAt: string | null, nowMs: number): number {
  if (!expiresAt) return 0;
  const expiryMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiryMs)) return 0;
  return Math.max(0, Math.ceil((expiryMs - nowMs) / 1000));
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function isUpcomingDateTime(apt: PatientAppointment, nowMs: number): boolean {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(nowMs));
  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const todayStr = `${lookup.year}-${lookup.month}-${lookup.day}`;
  const nowMinutes = Number(lookup.hour) * 60 + Number(lookup.minute);

  if (apt.date > todayStr) return true;
  if (apt.date < todayStr) return false;
  const [h, m] = apt.startTime.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return true;
  return h * 60 + m > nowMinutes;
}

function getAppointmentPresentation(
  apt: PatientAppointment,
  nowMs: number,
): {
  label: string;
  tone: BadgeTone;
  explanation: string;
  isActiveHold: boolean;
  isExpiredAvailable: boolean;
  isSlotUnavailable: boolean;
  canDismiss: boolean;
  remainingSeconds: number;
} {
  const remainingSeconds = computeRemainingSeconds(apt.expiresAt, nowMs);

  if (apt.status === "CONFIRMED") {
    return {
      label: "Confirmed",
      tone: "confirmed",
      explanation: "Payment succeeded and your consultation is confirmed.",
      isActiveHold: false,
      isExpiredAvailable: false,
      isSlotUnavailable: false,
      canDismiss: false,
      remainingSeconds: 0,
    };
  }

  if (apt.status === "IN_PROGRESS") {
    return {
      label: "In Progress",
      tone: "confirmed",
      explanation: "Your consultation is currently in progress with the doctor.",
      isActiveHold: false,
      isExpiredAvailable: false,
      isSlotUnavailable: false,
      canDismiss: false,
      remainingSeconds: 0,
    };
  }

  if (apt.status === "COMPLETED") {
    return {
      label: "Completed",
      tone: "completed",
      explanation: "This consultation has been completed.",
      isActiveHold: false,
      isExpiredAvailable: false,
      isSlotUnavailable: false,
      canDismiss: true,
      remainingSeconds: 0,
    };
  }

  if (apt.status === "CANCELLED") {
    return {
      label: "Cancelled",
      tone: "cancelled",
      explanation:
        "This reservation was cancelled and the consultation slot was released.",
      isActiveHold: false,
      isExpiredAvailable: false,
      isSlotUnavailable: false,
      canDismiss: true,
      remainingSeconds: 0,
    };
  }

  if (apt.status === "PENDING_PAYMENT" && remainingSeconds > 0) {
    return {
      label: "Payment Pending",
      tone: "pending",
      explanation:
        "This slot is temporarily reserved for you. Complete payment before the timer expires to confirm your booking.",
      isActiveHold: true,
      isExpiredAvailable: false,
      isSlotUnavailable: false,
      canDismiss: false,
      remainingSeconds,
    };
  }

  if (
    apt.status === "EXPIRED" ||
    (apt.status === "PENDING_PAYMENT" && remainingSeconds <= 0)
  ) {
    if (apt.slotAvailable === false) {
      return {
        label: "Slot No Longer Available",
        tone: "cancelled",
        explanation:
          "Your reservation expired because payment was not completed in time. Another patient has now booked this slot, so you can no longer pay for this appointment. Please choose another available appointment slot.",
        isActiveHold: false,
        isExpiredAvailable: false,
        isSlotUnavailable: true,
        canDismiss: true,
        remainingSeconds: 0,
      };
    }

    return {
      label: "Reservation Expired",
      tone: "cancelled",
      explanation:
        "Your payment was not completed within the 5-minute reservation period. Your reservation has expired, but this slot is still available. Another patient may book it at any time.",
      isActiveHold: false,
      isExpiredAvailable: true,
      isSlotUnavailable: false,
      canDismiss: true,
      remainingSeconds: 0,
    };
  }

  return {
    label: "Pending",
    tone: "pending",
    explanation: "Your consultation booking is currently pending.",
    isActiveHold: false,
    isExpiredAvailable: false,
    isSlotUnavailable: false,
    canDismiss: true,
    remainingSeconds: 0,
  };
}

function getPaymentBadge(payment: PaymentRecord): {
  label: string;
  tone: BadgeTone;
} {
  switch (payment.status) {
    case "PAID":
      return { label: "Paid", tone: "completed" };
    case "REFUNDED":
      return { label: "Refunded", tone: "pending" };
    case "PENDING":
      return { label: "Pending (Unpaid)", tone: "pending" };
    case "EXPIRED":
    case "FAILED":
    default:
      return { label: "Unpaid", tone: "cancelled" };
  }
}

function formatTransactionTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(dateStr: string): string {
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

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

type PatientSection =
  | "overview"
  | "specialists"
  | "appointments"
  | "payments"
  | "prescriptions"
  | "notes"
  | "profile";

function resolvePatientSection(raw: string | null): PatientSection {
  switch (raw) {
    case "specialists":
    case "appointments":
    case "payments":
    case "prescriptions":
    case "notes":
    case "profile":
      return raw;
    default:
      return "overview";
  }
}

export function PatientDashboard({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  const searchParams = useSearchParams();
  const activeSection = resolvePatientSection(searchParams.get("section"));

  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [consultationNotes, setConsultationNotes] = useState<
    ConsultationNoteRecord[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [payingAppointmentId, setPayingAppointmentId] = useState<string | null>(
    null,
  );
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [dismissingPaymentId, setDismissingPaymentId] = useState<string | null>(
    null,
  );
  const [reviewingAppointmentId, setReviewingAppointmentId] = useState<
    string | null
  >(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const expirySyncedIdsRef = useRef<Set<string>>(new Set());

  const refreshData = useCallback(() => {
    setNowMs(Date.now());
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchPatientData() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const [apts, pays, rxList, noteList] = await Promise.all([
          listMyAppointments(),
          listMyPayments(),
          listPatientPrescriptions().catch(() => null),
          listPatientConsultationNotes().catch(() => null),
        ]);
        if (!cancelled) {
          setAppointments(apts);
          setPayments(pays);
          if (rxList) {
            setPrescriptions(rxList);
          }
          if (noteList) {
            setConsultationNotes(noteList);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load your appointments and payments.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchPatientData();

  return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    const hasActiveHold = appointments.some(
      (apt) => apt.status === "PENDING_PAYMENT",
    );
    if (!hasActiveHold) {
      return;
    }

    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const newlyExpired = appointments.some(
        (apt) =>
          apt.status === "PENDING_PAYMENT" &&
          computeRemainingSeconds(apt.expiresAt, currentNow) <= 0 &&
          !expirySyncedIdsRef.current.has(apt.id),
      );
      if (newlyExpired) {
        appointments.forEach((apt) => {
          if (
            apt.status === "PENDING_PAYMENT" &&
            computeRemainingSeconds(apt.expiresAt, currentNow) <= 0
          ) {
            expirySyncedIdsRef.current.add(apt.id);
          }
        });
        refreshData();
      }
    }, 1000);

  return () => window.clearInterval(interval);
  }, [appointments, refreshData]);

  const stats = useMemo(() => {
    const activeHolds = appointments.filter(
      (a) =>
        a.status === "PENDING_PAYMENT" &&
        computeRemainingSeconds(a.expiresAt, nowMs) > 0,
    );
    const confirmedUpcoming = appointments
      .filter((a) => a.status === "CONFIRMED" && isUpcomingDateTime(a, nowMs))
      .sort((a, b) =>
        `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
      );
    const activeUpcoming = activeHolds
      .filter((a) => isUpcomingDateTime(a, nowMs))
      .sort((a, b) =>
        `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
      );

    const upcoming = [...confirmedUpcoming, ...activeUpcoming];
    const completed = appointments.filter((a) => a.status === "COMPLETED");

    return {
      total: appointments.length,
      upcomingCount: confirmedUpcoming.length + activeHolds.length,
      completedCount: completed.length,
      nextConsultation: upcoming[0] ?? null,
    };
  }, [appointments, nowMs]);

  const recentPrescriptions = useMemo(
    () =>
      [...prescriptions].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      ),
    [prescriptions],
  );

  const recentNotes = useMemo(
    () =>
      [...consultationNotes].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      ),
    [consultationNotes],
  );

  const recentPayments = useMemo(
    () =>
      [...payments].sort((a, b) =>
        (b.paidAt ?? b.createdAt).localeCompare(a.paidAt ?? a.createdAt),
      ),
    [payments],
  );

  async function handlePayNow(appointment: PatientAppointment) {
    if (payingAppointmentId || cancellingId) {
      return;
    }

    setPayingAppointmentId(appointment.id);
    try {
      const result = await createPaymentCheckoutSession(appointment.id);
      if (!isSafeHttpUrl(result.checkoutUrl)) {
        throw new Error("Invalid Stripe Checkout redirect URL.");
      }
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start payment for this appointment.";
      toast.error("Payment could not be started", { description: message });

      if (error instanceof ApiError && error.status === 409) {
        refreshData();
      }
      setPayingAppointmentId(null);
    }
  }

  async function handleCancel(appointment: PatientAppointment) {
    if (payingAppointmentId || cancellingId || dismissingId) {
      return;
    }

    setCancellingId(appointment.id);
    try {
      await cancelAppointment(appointment.id);
      toast.success("Reservation cancelled", {
        description: "The consultation slot has been released.",
      });
      refreshData();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to cancel this appointment.";
      toast.error("Cancellation failed", { description: message });
      refreshData();
    } finally {
      setCancellingId(null);
    }
  }

  async function handleDismiss(appointment: PatientAppointment) {
    if (payingAppointmentId || cancellingId || dismissingId) {
      return;
    }

    setDismissingId(appointment.id);
    try {
      await dismissAppointment(appointment.id);
      setAppointments((prev) => prev.filter((item) => item.id !== appointment.id));
      toast.success("Appointment dismissed", {
        description: "Removed from your appointments list.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to dismiss this appointment.";
      toast.error("Dismiss failed", { description: message });
      refreshData();
    } finally {
      setDismissingId(null);
    }
  }

  async function handleDismissPayment(payment: PaymentRecord) {
    if (payment.status === "PAID" || dismissingPaymentId) {
      return;
    }

    setDismissingPaymentId(payment.id);
    try {
      await dismissPayment(payment.id);
      setPayments((prev) => prev.filter((item) => item.id !== payment.id));
      toast.success("Transaction dismissed", {
        description: "Removed from your Payment History.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to dismiss this payment record.";
      toast.error("Dismiss failed", { description: message });
      refreshData();
    } finally {
      setDismissingPaymentId(null);
    }
  }

  function handleDownloadReceipt(payment: PaymentRecord) {
    if (payment.status !== "PAID") {
      return;
    }

    const txId =
      payment.transactionRef ??
      payment.stripePaymentIntentId ??
      payment.stripeCheckoutSessionId;
    const paidTimestamp = formatTransactionTimestamp(
      payment.paidAt ?? payment.createdAt,
    );
    const lines = [
      "==========================================",
      "           CARENEST PAYMENT RECEIPT       ",
      "==========================================",
      `Receipt / Payment ID : ${payment.id}`,
      `Transaction ID       : ${txId}`,
      `Booking Reference    : ${payment.appointmentId}`,
      `Patient              : ${userName} (${userEmail})`,
      ...(payment.doctorName
        ? [`Doctor               : ${payment.doctorName}`]
        : []),
      ...(payment.appointmentDate
        ? [
            `Consultation Slot    : ${payment.appointmentDate} ${payment.appointmentStartTime ?? ""}-${payment.appointmentEndTime ?? ""}`.trim(),
          ]
        : []),
      `Amount Paid          : ${payment.amount.toLocaleString("en-US")} ${payment.currency.toUpperCase()}`,
      `Payment Status       : PAID`,
      `Paid At              : ${paidTimestamp}`,
      "==========================================",
      "Thank you for choosing CareNest Telehealth.",
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `carenest-receipt-${payment.appointmentId.slice(-8)}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    toast.success("Receipt downloaded", {
      description: `Saved receipt for booking ${payment.appointmentId.slice(-8)}.`,
    });
  }

  async function handleSubmitReview(appointmentId: string) {
    if (isSubmittingReview) return;
    setIsSubmittingReview(true);
    try {
      const updated = await submitAppointmentReview(appointmentId, {
        rating: reviewRating,
        review: reviewText.trim() || null,
      });
      setAppointments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setReviewingAppointmentId(null);
      setReviewText("");
      setReviewRating(5);
      toast.success("Review submitted", {
        description: "Thank you for rating your consultation.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to submit your review right now.";
      toast.error("Review failed", { description: message });
    } finally {
      setIsSubmittingReview(false);
    }
  }

  const appointmentsSection = (
    <SectionCard
      id="appointments"
      title="My Appointments"
      description="Your consultation reservations and booking history"
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refreshData}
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
      }
    >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Loading appointments...
              </div>
            ) : loadError ? (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-2 text-xs text-destructive sm:text-sm">
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{loadError}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={refreshData}
                >
                  Retry
                </Button>
              </div>
            ) : appointments.length === 0 ? (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
                <CalendarClock
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-8"
                />
                <p className="text-primary mt-2 text-sm font-semibold">
                  No appointments yet
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Browse verified specialists to book your first consultation.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {appointments.map((apt) => {
                  const info = getAppointmentPresentation(apt, nowMs);
                  const canPay = info.isActiveHold || info.isExpiredAvailable;
                  const canCancel = info.isActiveHold;

  return (
                    <div
                      key={apt.id}
                      id={`appointment-${apt.id}`}
                      className="border-border bg-muted/40 relative scroll-mt-24 rounded-xl border p-4 transition-colors"
                    >
                      {info.canDismiss ? (
                        <button
                          type="button"
                          onClick={() => void handleDismiss(apt)}
                          disabled={
                            dismissingId === apt.id ||
                            payingAppointmentId !== null ||
                            cancellingId !== null
                          }
                          aria-label={`Dismiss ${apt.doctorName} appointment`}
                          className="text-muted-foreground hover:bg-muted hover:text-primary absolute top-3 right-3 flex size-7 items-center justify-center rounded-lg transition-colors disabled:opacity-50"
                        >
                          {dismissingId === apt.id ? (
                            <LoaderCircle
                              aria-hidden="true"
                              className="size-3.5 animate-spin motion-reduce:animate-none"
                            />
                          ) : (
                            <X aria-hidden="true" className="size-4" />
                          )}
                        </button>
                      ) : null}

                      <div className="flex items-start gap-3 pr-8">
                        <AppointmentDoctorAvatar
                          name={apt.doctorName}
                          image={apt.doctorImage}
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-primary truncate text-sm font-bold sm:text-base">
                              {apt.doctorName}
                            </p>
                            <StatusBadge label={info.label} tone={info.tone} />
                            {info.isActiveHold ? (
                              <span className="bg-primary text-primary-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                                <Timer aria-hidden="true" className="size-3" />
                                {formatCountdown(info.remainingSeconds)}
                              </span>
                            ) : null}
                          </div>

                          {apt.doctorSpecialty || apt.doctorDepartment ? (
                            <p className="text-accent text-xs font-medium">
                              {[apt.doctorDepartment, apt.doctorSpecialty]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}

                          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                            <span>
                              {formatDate(apt.date)} · {apt.startTime} –{" "}
                              {apt.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium">
                              {apt.mode === "ONLINE" ? (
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
                              {apt.mode === "ONLINE" ? "Online" : "In-Person"}
                            </span>
                            <span className="text-primary font-semibold">
                              {apt.consultationFee.toLocaleString("en-US")} BDT
                            </span>
                          </div>

                          <p className="text-muted-foreground text-xs leading-relaxed">
                            {info.explanation}
                          </p>
                        </div>
                      </div>

                      {canPay || canCancel || info.isSlotUnavailable ? (
                        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3">
                          {canPay ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={
                                payingAppointmentId !== null ||
                                cancellingId !== null ||
                                dismissingId !== null
                              }
                              onClick={() => void handlePayNow(apt)}
                              className="w-full gap-1.5 sm:w-auto"
                            >
                              {payingAppointmentId === apt.id ? (
                                <LoaderCircle
                                  aria-hidden="true"
                                  className="size-3.5 animate-spin motion-reduce:animate-none"
                                />
                              ) : (
                                <CreditCard
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              )}
                              {info.isExpiredAvailable
                                ? "Pay Now — Check Availability"
                                : "Pay Now"}
                            </Button>
                          ) : null}
                          {canCancel ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={
                                payingAppointmentId !== null ||
                                cancellingId !== null ||
                                dismissingId !== null
                              }
                              onClick={() => void handleCancel(apt)}
                              className="border-destructive/30 text-destructive hover:bg-destructive/10 w-full gap-1.5 sm:w-auto"
                            >
                              {cancellingId === apt.id ? (
                                <LoaderCircle
                                  aria-hidden="true"
                                  className="size-3.5 animate-spin motion-reduce:animate-none"
                                />
                              ) : (
                                <XCircle
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              )}
                              Cancel Reservation
                            </Button>
                          ) : null}
                          {info.isSlotUnavailable ? (
                            <Link
                              href="/doctors"
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "w-full sm:w-auto",
                              )}
                            >
                              Find Another Slot
                            </Link>
                          ) : null}
                        </div>
                      ) : null}

                      {apt.status === "COMPLETED" ? (
                        <div className="border-border/60 mt-3 border-t pt-3">
                          {apt.patientRating != null ? (
                            <div className="bg-secondary/40 rounded-lg p-3 text-xs">
                              <div className="flex items-center gap-1.5 font-semibold text-amber-700">
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      aria-hidden="true"
                                      className={cn(
                                        "size-3.5",
                                        star <= (apt.patientRating ?? 0)
                                          ? "fill-amber-400 text-amber-500"
                                          : "text-muted-foreground",
                                      )}
                                    />
                                  ))}
                                </div>
                                <span>
                                  Your Rating: {apt.patientRating} / 5
                                </span>
                              </div>
                              {apt.patientReview ? (
                                <p className="text-foreground mt-1.5">
                                  &ldquo;{apt.patientReview}&rdquo;
                                </p>
                              ) : null}
                            </div>
                          ) : reviewingAppointmentId === apt.id ? (
                            <div className="border-border bg-background space-y-3 rounded-xl border p-3.5">
                              <div className="flex items-center justify-between">
                                <p className="text-primary text-xs font-semibold">
                                  Rate Dr. {apt.doctorName}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewingAppointmentId(null);
                                    setReviewText("");
                                  }}
                                  className="text-muted-foreground text-xs underline"
                                >
                                  Cancel
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    aria-label={`Rate ${star} out of 5`}
                                    onClick={() => setReviewRating(star)}
                                    className="p-0.5"
                                  >
                                    <Star
                                      aria-hidden="true"
                                      className={cn(
                                        "size-5 transition-colors",
                                        star <= reviewRating
                                          ? "fill-amber-400 text-amber-500"
                                          : "text-muted-foreground",
                                      )}
                                    />
                                  </button>
                                ))}
                                <span className="text-muted-foreground ml-1 text-xs font-medium">
                                  {reviewRating} / 5
                                </span>
                              </div>
                              <textarea
                                rows={2}
                                value={reviewText}
                                onChange={(e) => setReviewText(e.target.value)}
                                placeholder="Share your consultation experience (optional)..."
                                maxLength={1000}
                                disabled={isSubmittingReview}
                                className="border-border bg-background text-foreground w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                              />
                              <div className="flex justify-end">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isSubmittingReview}
                                  onClick={() => void handleSubmitReview(apt.id)}
                                  className="gap-1.5"
                                >
                                  {isSubmittingReview ? (
                                    <LoaderCircle
                                      aria-hidden="true"
                                      className="size-3.5 animate-spin"
                                    />
                                  ) : (
                                    <Star
                                      aria-hidden="true"
                                      className="size-3.5"
                                    />
                                  )}
                                  Submit Review
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setReviewingAppointmentId(apt.id);
                                  setReviewRating(5);
                                  setReviewText("");
                                }}
                                className="gap-1.5"
                              >
                                <Star aria-hidden="true" className="size-3.5" />
                                Rate &amp; Review
                              </Button>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
      )}
    </SectionCard>
  );

  const paymentsSection = (
    <SectionCard
      id="payments"
      title="Payment History"
      description="Your consultation payment attempts"
      action={
        <CreditCard
          aria-hidden="true"
          className="text-accent size-5 shrink-0"
        />
      }
    >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Loading payments...
              </div>
            ) : payments.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-xs">
                No payment records yet.
              </p>
            ) : (
              <div className="space-y-3">
                {payments.map((payment) => {
                  const badge = getPaymentBadge(payment);
                  const isPaid = payment.status === "PAID";
                  const canDismissPayment = !isPaid;
                  const txId =
                    payment.transactionRef ??
                    payment.stripePaymentIntentId ??
                    payment.stripeCheckoutSessionId;
                  const timestamp = formatTransactionTimestamp(
                    isPaid
                      ? (payment.paidAt ?? payment.createdAt)
                      : payment.createdAt,
                  );

                  return (
                    <div
                      key={payment.id}
                      className="border-border bg-muted/40 relative rounded-xl border p-3.5"
                    >
                      {canDismissPayment ? (
                        <button
                          type="button"
                          onClick={() => void handleDismissPayment(payment)}
                          disabled={dismissingPaymentId === payment.id}
                          aria-label="Dismiss unpaid transaction"
                          className="text-muted-foreground hover:bg-muted hover:text-primary absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-lg transition-colors disabled:opacity-50"
                        >
                          {dismissingPaymentId === payment.id ? (
                            <LoaderCircle
                              aria-hidden="true"
                              className="size-3.5 animate-spin motion-reduce:animate-none"
                            />
                          ) : (
                            <X aria-hidden="true" className="size-4" />
                          )}
                        </button>
                      ) : null}

                      <div
                        className={cn(
                          "flex items-start justify-between gap-2",
                          canDismissPayment && "pr-7",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-primary truncate text-sm font-bold">
                            {payment.amount.toLocaleString("en-US")}{" "}
                            {payment.currency.toUpperCase()}
                          </p>
                          {payment.doctorName ? (
                            <p className="text-foreground mt-0.5 truncate text-xs font-medium">
                              {payment.doctorName}
                            </p>
                          ) : null}
                        </div>
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </div>

                      <div className="text-muted-foreground mt-2 space-y-0.5 text-[11px]">
                        <p className="truncate">
                          <span className="font-medium">Transaction ID:</span>{" "}
                          <span className="font-mono">{txId}</span>
                        </p>
                        <p className="truncate">
                          <span className="font-medium">Booking Ref:</span>{" "}
                          <span className="font-mono">
                            {payment.appointmentId}
                          </span>
                        </p>
                        <p className="truncate">
                          <span className="font-medium">Timestamp:</span>{" "}
                          {timestamp}
                        </p>
                        {payment.refundReason ? (
                          <p className="truncate pt-0.5">
                            {payment.refundReason}
                          </p>
                        ) : null}
                      </div>

                      {isPaid ? (
                        <div className="mt-3 border-t border-border/60 pt-2.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadReceipt(payment)}
                            className="w-full gap-1.5"
                          >
                            <Download
                              aria-hidden="true"
                              className="size-3.5"
                            />
                            Download Receipt
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
      )}
    </SectionCard>
  );

  if (activeSection === "appointments") {
    return <div className="space-y-6">{appointmentsSection}</div>;
  }

  if (activeSection === "payments") {
    return <div className="space-y-6">{paymentsSection}</div>;
  }

  if (activeSection === "specialists") {
    return (
      <div className="space-y-6">
        <SectionCard
          id="specialists"
          title="Find Specialists"
          description="Browse verified CareNest doctors and reserve a consultation slot"
          action={
            <Search aria-hidden="true" className="text-accent size-5 shrink-0" />
          }
        >
          <div className="border-border bg-secondary/40 flex flex-col gap-5 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3.5">
              <span className="border-border bg-card text-primary flex size-11 shrink-0 items-center justify-center rounded-xl border">
                <Search aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-primary text-base font-bold">
                  Explore Verified Specialists
                </p>
                <p className="text-muted-foreground mt-1 max-w-lg text-xs leading-relaxed sm:text-sm">
                  Filter by department or city, view available consultation
                  slots, and book online or in-person visits.
                </p>
              </div>
            </div>
            <Link
              href="/doctors"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "w-full shrink-0 gap-1.5 sm:w-auto",
              )}
            >
              Browse Doctors Directory
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </SectionCard>
      </div>
    );
  }

  if (activeSection === "prescriptions") {
    return (
      <div className="space-y-6">
        <PatientPrescriptionsView />
      </div>
    );
  }

  if (activeSection === "notes") {
    return (
      <div className="space-y-6">
        <PatientNotesView />
      </div>
    );
  }

  if (activeSection === "profile") {
    return (
      <div className="space-y-6">
        <SectionCard
          id="profile"
          title="My Profile"
          description="Your CareNest patient account details"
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
                Patient Name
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
          </dl>
        </SectionCard>
      </div>
    );
  }

  // Overview section (default)
  const nextApt = stats.nextConsultation;
  const nextInfo = nextApt ? getAppointmentPresentation(nextApt, nowMs) : null;
  const latestPayment = recentPayments[0] ?? null;
  const latestPaymentBadge = latestPayment
    ? getPaymentBadge(latestPayment)
    : null;
  const latestPaymentIsPaid = latestPayment?.status === "PAID";
  const nextSpecialtyLine = nextApt
    ? [nextApt.doctorDepartment, nextApt.doctorSpecialty]
        .filter(Boolean)
        .join(" · ")
    : "";

  const quickLinks = [
    {
      label: "My Appointments",
      href: "/dashboard/patient?section=appointments",
      icon: CalendarCheck,
    },
    {
      label: "Payment History & Receipts",
      href: "/dashboard/patient?section=payments",
      icon: ReceiptText,
    },
    {
      label: "Prescriptions",
      href: "/dashboard/patient?section=prescriptions",
      icon: FileText,
    },
    {
      label: "Consultation Notes",
      href: "/dashboard/patient?section=notes",
      icon: NotebookPen,
    },
    {
      label: "My Profile",
      href: "/dashboard/patient?section=profile",
      icon: UserRound,
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Welcome & primary actions */}
      <section className="dash-hero-soft border-border rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <span className="bg-card/80 text-primary border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
              <Stethoscope aria-hidden="true" className="size-3.5" />
              CareNest Patient Care
            </span>
            <h1 className="font-heading text-primary mt-3 text-2xl font-bold tracking-tight sm:text-[1.75rem]">
              Welcome back, {userName}
            </h1>
            <p className="text-muted-foreground mt-1.5 max-w-xl text-sm leading-relaxed">
              Book consultations, review your care records, and keep track of
              upcoming visits from one simple place.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:flex-col">
            <Link
              href="/doctors"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-11 gap-2 px-5 text-sm font-semibold shadow-xs",
              )}
            >
              <Search aria-hidden="true" className="size-4" />
              Find a Specialist
            </Link>
            <Link
              href="/dashboard/patient?section=appointments"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-border bg-card/80 text-primary hover:bg-card h-11 gap-2 px-5 text-sm font-semibold",
              )}
            >
              <CalendarCheck aria-hidden="true" className="size-4" />
              My Appointments
            </Link>
          </div>
        </div>

        <dl className="border-border bg-card/70 mt-5 grid grid-cols-3 divide-x divide-border rounded-xl border py-3 text-center">
          <div className="px-2">
            <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.08em] uppercase sm:text-[11px]">
              All appointments
            </dt>
            <dd className="text-primary mt-1 text-lg font-bold tabular-nums sm:text-xl">
              {isLoading ? "—" : stats.total}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.08em] uppercase sm:text-[11px]">
              Upcoming
            </dt>
            <dd className="text-primary mt-1 text-lg font-bold tabular-nums sm:text-xl">
              {isLoading ? "—" : stats.upcomingCount}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.08em] uppercase sm:text-[11px]">
              Completed
            </dt>
            <dd className="text-primary mt-1 text-lg font-bold tabular-nums sm:text-xl">
              {isLoading ? "—" : stats.completedCount}
            </dd>
          </div>
        </dl>
      </section>

      {loadError ? (
        <div
          role="alert"
          className="border-destructive/25 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
        >
          <div className="text-destructive flex items-start gap-2 text-xs sm:text-sm">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshData}
            disabled={isLoading}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          {/* Prominent upcoming appointment */}
          <section className="border-border bg-card rounded-2xl border p-4 shadow-xs sm:p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-accent text-[10px] font-semibold tracking-[0.14em] uppercase">
                  Next step in your care
                </p>
                <h2 className="font-heading text-primary mt-0.5 text-base font-bold tracking-tight sm:text-lg">
                  Upcoming appointment
                </h2>
              </div>
              {nextInfo ? (
                <StatusBadge label={nextInfo.label} tone={nextInfo.tone} />
              ) : null}
            </div>

            {isLoading ? (
              <div className="bg-muted h-40 animate-pulse rounded-xl motion-reduce:animate-none" />
            ) : loadError && appointments.length === 0 ? (
              <p className="text-muted-foreground border-border bg-muted/30 rounded-xl border border-dashed p-5 text-xs">
                Appointment details are unavailable until your data reloads.
              </p>
            ) : nextApt && nextInfo ? (
              <div className="border-border bg-secondary/40 rounded-xl border p-4 sm:p-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <AppointmentDoctorAvatar
                      name={nextApt.doctorName}
                      image={nextApt.doctorImage}
                    />
                    <div className="min-w-0">
                      <p className="text-primary text-base font-bold">
                        {nextApt.doctorName}
                      </p>
                      {nextSpecialtyLine ? (
                        <p className="text-accent mt-0.5 text-xs font-medium">
                          {nextSpecialtyLine}
                        </p>
                      ) : null}
                      <dl className="text-muted-foreground mt-3 space-y-1.5 text-xs sm:text-sm">
                        <div className="flex items-start gap-2">
                          <CalendarClock
                            aria-hidden="true"
                            className="text-accent mt-0.5 size-4 shrink-0"
                          />
                          <div>
                            <dt className="sr-only">Date and time</dt>
                            <dd className="text-primary font-medium">
                              {formatDate(nextApt.date)} · {nextApt.startTime} –{" "}
                              {nextApt.endTime}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          {nextApt.mode === "ONLINE" ? (
                            <Video
                              aria-hidden="true"
                              className="text-accent mt-0.5 size-4 shrink-0"
                            />
                          ) : (
                            <MapPin
                              aria-hidden="true"
                              className="text-accent mt-0.5 size-4 shrink-0"
                            />
                          )}
                          <div>
                            <dt className="sr-only">Consultation mode</dt>
                            <dd>
                              {nextApt.mode === "ONLINE"
                                ? "Online consultation"
                                : "In-person consultation"}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <CreditCard
                            aria-hidden="true"
                            className="text-accent mt-0.5 size-4 shrink-0"
                          />
                          <div>
                            <dt className="sr-only">Consultation fee</dt>
                            <dd>
                              Fee:{" "}
                              {nextApt.consultationFee.toLocaleString("en-US")}{" "}
                              BDT
                            </dd>
                          </div>
                        </div>
                      </dl>
                    </div>
                  </div>
                  <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:min-w-36">
                    {nextInfo.isActiveHold ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={payingAppointmentId !== null}
                        onClick={() => void handlePayNow(nextApt)}
                        className="w-full gap-1.5"
                      >
                        {payingAppointmentId === nextApt.id ? (
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-4 animate-spin motion-reduce:animate-none"
                          />
                        ) : (
                          <CreditCard
                            aria-hidden="true"
                            className="size-4"
                          />
                        )}
                        Pay Now
                      </Button>
                    ) : null}
                    <Link
                      href={`/dashboard/patient?section=appointments#appointment-${nextApt.id}`}
                      className={cn(
                        buttonVariants({
                          variant: nextInfo.isActiveHold
                            ? "outline"
                            : "default",
                          size: "sm",
                        }),
                        "w-full gap-1.5",
                      )}
                    >
                      View details
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </div>
                {nextInfo.isActiveHold ? (
                  <p className="text-muted-foreground mt-3 border-t border-border/70 pt-3 text-[11px]">
                    Reservation hold expires in{" "}
                    <span className="text-primary font-semibold tabular-nums">
                      {formatCountdown(nextInfo.remainingSeconds)}
                    </span>
                    . Complete payment to confirm your consultation.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-6 text-center">
                <CalendarClock
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-7"
                />
                <p className="text-primary mt-2 text-sm font-semibold">
                  No upcoming appointment
                </p>
                <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-xs leading-relaxed">
                  Find a verified specialist and book a consultation at a time
                  that works for you.
                </p>
                <Link
                  href="/doctors"
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "mt-4 gap-1.5",
                  )}
                >
                  <Search aria-hidden="true" className="size-3.5" />
                  Find a Specialist
                </Link>
              </div>
            )}
          </section>

          {/* Recent care records */}
          <div className="grid gap-5 md:grid-cols-2">
            <SectionCard
              title="Recent prescriptions"
              description="Latest prescriptions from your doctors"
              action={
                <Link
                  href="/dashboard/patient?section=prescriptions"
                  className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  View all
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              }
            >
              {isLoading ? (
                <div className="space-y-2.5">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="bg-muted h-20 animate-pulse rounded-xl motion-reduce:animate-none"
                    />
                  ))}
                </div>
              ) : recentPrescriptions.length === 0 ? (
                <div className="border-border bg-muted/30 rounded-xl border border-dashed p-4 text-center">
                  <FileText
                    aria-hidden="true"
                    className="text-muted-foreground mx-auto size-5"
                  />
                  <p className="text-primary mt-2 text-xs font-semibold">
                    No prescriptions yet
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                    Prescriptions issued after your consultations will appear
                    here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentPrescriptions.slice(0, 2).map((rx) => {
                    const summary =
                      rx.writtenText?.trim() ||
                      (rx.file
                        ? "Attached prescription document"
                        : rx.externalUrl
                          ? "External prescription link"
                          : "Prescription record");
                    return (
                      <div
                        key={rx.id}
                        className="border-border bg-muted/30 rounded-xl border p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-primary truncate text-sm font-semibold">
                              {rx.doctorName}
                            </p>
                            <p className="text-muted-foreground mt-0.5 text-[11px] sm:text-xs">
                              {formatDate(rx.appointmentDate)} ·{" "}
                              {rx.appointmentStartTime} – {rx.appointmentEndTime}
                            </p>
                          </div>
                          <StatusBadge
                            label={`v${rx.currentVersion}`}
                            tone="confirmed"
                          />
                        </div>
                        <p className="text-muted-foreground mt-2 line-clamp-2 text-xs leading-relaxed">
                          {summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Recent consultation notes"
              description="Latest notes from your visits"
              action={
                <Link
                  href="/dashboard/patient?section=notes"
                  className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  View all
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              }
            >
              {isLoading ? (
                <div className="space-y-2.5">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="bg-muted h-20 animate-pulse rounded-xl motion-reduce:animate-none"
                    />
                  ))}
                </div>
              ) : recentNotes.length === 0 ? (
                <div className="border-border bg-muted/30 rounded-xl border border-dashed p-4 text-center">
                  <NotebookPen
                    aria-hidden="true"
                    className="text-muted-foreground mx-auto size-5"
                  />
                  <p className="text-primary mt-2 text-xs font-semibold">
                    No consultation notes yet
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                    Notes recorded by your doctors during consultations will
                    appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentNotes.slice(0, 2).map((note) => {
                    const summary =
                      note.writtenText?.trim() ||
                      (note.file
                        ? "Attached consultation note"
                        : "Consultation note record");
                    return (
                      <div
                        key={note.id}
                        className="border-border bg-muted/30 rounded-xl border p-3.5"
                      >
                        <p className="text-primary truncate text-sm font-semibold">
                          {note.doctorName}
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-[11px] sm:text-xs">
                          {formatDate(note.appointmentDate)} ·{" "}
                          {note.appointmentStartTime} –{" "}
                          {note.appointmentEndTime}
                        </p>
                        <p className="text-muted-foreground mt-2 line-clamp-2 text-xs leading-relaxed">
                          {summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </div>
        </div>

        <div className="min-w-0 space-y-5">
          {/* Payment status */}
          <SectionCard
            title="Payments"
            description="Latest payment status and receipts"
            action={
              <Link
                href="/dashboard/patient?section=payments"
                className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              >
                History
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            }
          >
            {isLoading ? (
              <div className="bg-muted h-28 animate-pulse rounded-xl motion-reduce:animate-none" />
            ) : latestPayment && latestPaymentBadge ? (
              <div>
                <div className="border-border bg-muted/30 rounded-xl border p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-primary text-lg font-bold tabular-nums">
                        {latestPayment.amount.toLocaleString("en-US")}{" "}
                        {latestPayment.currency.toUpperCase()}
                      </p>
                      <p className="text-muted-foreground mt-0.5 truncate text-xs">
                        {latestPayment.doctorName ?? "Consultation payment"}
                      </p>
                    </div>
                    <StatusBadge
                      label={latestPaymentBadge.label}
                      tone={latestPaymentBadge.tone}
                    />
                  </div>
                  <p className="text-muted-foreground mt-2.5 text-[11px]">
                    {latestPaymentIsPaid ? "Paid" : "Recorded"}{" "}
                    {formatTransactionTimestamp(
                      latestPaymentIsPaid
                        ? (latestPayment.paidAt ?? latestPayment.createdAt)
                        : latestPayment.createdAt,
                    )}
                  </p>
                </div>
                {latestPaymentIsPaid ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadReceipt(latestPayment)}
                    className="mt-3 w-full gap-1.5"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    Download Receipt
                  </Button>
                ) : (
                  <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
                    Complete any pending payment from your appointments to
                    confirm the booking.
                  </p>
                )}
              </div>
            ) : (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-4 text-center">
                <ReceiptText
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-5"
                />
                <p className="text-primary mt-2 text-xs font-semibold">
                  No payments yet
                </p>
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  Your consultation payment status and receipts will appear
                  here.
                </p>
              </div>
            )}
          </SectionCard>

          {/* Helpful quick links */}
          <SectionCard
            title="Quick links"
            description="Jump to your care records"
          >
            <nav aria-label="Patient quick links">
              <ul className="divide-border divide-y">
                {quickLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="group text-primary hover:text-accent flex items-center gap-3 py-2.5 text-sm font-medium transition-colors first:pt-0 last:pb-0"
                      >
                        <span className="bg-secondary text-primary group-hover:bg-accent/10 flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {link.label}
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="text-muted-foreground group-hover:text-accent size-4 shrink-0 transition-colors"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
