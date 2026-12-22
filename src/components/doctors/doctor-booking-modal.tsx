"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  LoaderCircle,
  LogIn,
  MapPin,
  Paperclip,
  RefreshCw,
  Star,
  Timer,
  Trash2,
  Upload,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  ApiError,
  bookAppointment,
  cancelAppointment,
  createPaymentCheckoutSession,
  dismissAppointment,
  listDoctorAvailableSlots,
  listMyAppointments,
  uploadMedicalReportFile,
  type MedicalReportFile,
  type PatientAppointment,
  type PublicDoctor,
  type PublicDoctorSlot,
} from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function formatSlotDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }

  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatExpiryTime(iso: string | null): string {
  if (!iso) {
    return "5 minutes";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "5 minutes";
  }
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function computeRemainingSeconds(expiresAt: string | null): number {
  if (!expiresAt) {
    return 0;
  }
  const expiryMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiryMs)) {
    return 0;
  }
  const diffMs = expiryMs - Date.now();
  return Math.max(0, Math.ceil(diffMs / 1000));
}

const REPORT_MAX_BYTES = 5 * 1024 * 1024;
const REPORT_ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
const REPORT_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function DoctorBookingModal({
  doctor,
  initialDate = null,
  onClose,
}: {
  doctor: PublicDoctor;
  initialDate?: string | null;
  onClose: () => void;
}) {
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const userRole = session?.user?.role ?? null;
  const isAuthenticatedPatient = Boolean(session?.user) && userRole === "USER";

  const [slots, setSlots] = useState<PublicDoctorSlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [slotsRefreshTick, setSlotsRefreshTick] = useState(0);

  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [reservedAppointment, setReservedAppointment] =
    useState<PatientAppointment | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [isCreatingCheckout, setIsCreatingCheckout] = useState(false);
  const [isCancellingReservation, setIsCancellingReservation] = useState(false);
  const [isDismissingExpired, setIsDismissingExpired] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Phase 1: Per-appointment medical details (never prefilled from previous appointments)
  const [patientPhone, setPatientPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const effectivePhone = phoneTouched
    ? patientPhone
    : (session?.user?.phone ?? "");
  const [reasonForVisit, setReasonForVisit] = useState("");
  const [symptomsDescription, setSymptomsDescription] = useState("");
  const [symptomDuration, setSymptomDuration] = useState("");
  const [medicalHistory, setMedicalHistory] = useState("");
  const [currentMedications, setCurrentMedications] = useState("");
  const [allergies, setAllergies] = useState("");
  const [reportNotes, setReportNotes] = useState("");
  const [reportUrl, setReportUrl] = useState("");
  const [uploadedReportFile, setUploadedReportFile] =
    useState<MedicalReportFile | null>(null);
  const [isUploadingReport, setIsUploadingReport] = useState(false);
  const [reportUploadError, setReportUploadError] = useState<string | null>(
    null,
  );
  const [formErrors, setFormErrors] = useState<{
    reasonForVisit?: string;
    symptomsDescription?: string;
    reportUrl?: string;
  }>({});

  const loadSlots = useCallback(() => {
    setIsLoadingSlots(true);
    setSlotsError(null);
    setSlotsRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (isSessionPending) {
      return;
    }

    let cancelled = false;

    async function fetchSlotsAndReservation() {
      try {
        const [items, myAppointments] = await Promise.all([
          listDoctorAvailableSlots(doctor.id),
          isAuthenticatedPatient ? listMyAppointments().catch(() => []) : Promise.resolve([]),
        ]);
        if (!cancelled) {
          setSlots(items);
          setSlotsError(null);
          setSelectedSlotId((prev) => {
            if (
              prev &&
              items.some((slot) => slot.id === prev && !slot.isBooked)
            ) {
              return prev;
            }
            if (initialDate) {
              const matchingSlot = items.find(
                (slot) => slot.date === initialDate && !slot.isBooked,
              );
              if (matchingSlot) {
                return matchingSlot.id;
              }
            }
            return null;
          });

          if (isAuthenticatedPatient) {
            const doctorAppointments = myAppointments.filter(
              (apt) => apt.doctorId === doctor.id,
            );
            const activeHold = doctorAppointments.find(
              (apt) =>
                apt.status === "PENDING_PAYMENT" &&
                computeRemainingSeconds(apt.expiresAt) > 0,
            );
            const latestExpired = !activeHold
              ? doctorAppointments.find((apt) => apt.status === "EXPIRED")
              : undefined;

            const restored = activeHold ?? latestExpired ?? null;
            if (restored) {
              setReservedAppointment(restored);
              setRemainingSeconds(
                restored.status === "PENDING_PAYMENT"
                  ? computeRemainingSeconds(restored.expiresAt)
                  : 0,
              );
            }
          }
        }
      } catch (error) {
        if (!cancelled) {
          setSlotsError(
            error instanceof Error
              ? error.message
              : "Unable to load available slots right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSlots(false);
        }
      }
    }

    void fetchSlotsAndReservation();

    return () => {
      cancelled = true;
    };
  }, [
    doctor.id,
    initialDate,
    isAuthenticatedPatient,
    isSessionPending,
    slotsRefreshTick,
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !isBooking &&
        !isCreatingCheckout &&
        !isCancellingReservation &&
        !isDismissingExpired
      ) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    isBooking,
    isCancellingReservation,
    isCreatingCheckout,
    isDismissingExpired,
    onClose,
  ]);

  useEffect(() => {
    if (
      !reservedAppointment?.expiresAt ||
      reservedAppointment.status !== "PENDING_PAYMENT"
    ) {
      return;
    }

    let syncedOnExpiry = false;
    const updateTimer = () => {
      const secs = computeRemainingSeconds(reservedAppointment.expiresAt);
      setRemainingSeconds(secs);
      if (secs <= 0 && !syncedOnExpiry) {
        syncedOnExpiry = true;
        void loadSlots();
      }
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [loadSlots, reservedAppointment]);

  const selectedSlot =
    slots.find((slot) => slot.id === selectedSlotId) ?? null;
  const isHoldExpired =
    reservedAppointment !== null &&
    (reservedAppointment.status === "EXPIRED" || remainingSeconds <= 0);
  const isSlotNoLongerAvailable =
    isHoldExpired && reservedAppointment?.slotAvailable === false;

  async function handleReportFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setReportUploadError(null);

    if (
      !(REPORT_ACCEPTED_TYPES as readonly string[]).includes(file.type)
    ) {
      const msg = "Only JPG, JPEG, PNG, WebP images and PDF files are allowed.";
      setReportUploadError(msg);
      toast.error("Unsupported file type", { description: msg });
      return;
    }

    if (file.size === 0 || file.size > REPORT_MAX_BYTES) {
      const msg = "Medical report file must be between 1 byte and 5 MB.";
      setReportUploadError(msg);
      toast.error("File too large", { description: msg });
      return;
    }

    setIsUploadingReport(true);
    try {
      const uploaded = await uploadMedicalReportFile(file);
      setUploadedReportFile(uploaded);
      toast.success("Medical report attached", {
        description: uploaded.originalName,
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Unable to upload medical report right now.";
      setReportUploadError(msg);
      toast.error("Upload failed", { description: msg });
    } finally {
      setIsUploadingReport(false);
    }
  }

  async function handleReserveSlot() {
    if (!selectedSlot || isBooking || isSessionPending || isUploadingReport) {
      return;
    }

    if (selectedSlot.isBooked) {
      setBookingError("This consultation slot has already been booked.");
      return;
    }

    if (!session?.user) {
      toast.error("Sign in required", {
        description: "Please log in as a patient to reserve a consultation slot.",
      });
      return;
    }

    if (userRole !== "USER") {
      toast.error("Patient account required", {
        description: "Only patient accounts can book consultation appointments.",
      });
      return;
    }

    const nextErrors: {
      reasonForVisit?: string;
      symptomsDescription?: string;
      reportUrl?: string;
    } = {};

    if (!reasonForVisit.trim()) {
      nextErrors.reasonForVisit = "Please enter the reason for your visit.";
    }
    if (!symptomsDescription.trim()) {
      nextErrors.symptomsDescription = "Please describe your symptoms.";
    }
    const trimmedReportUrl = reportUrl.trim();
    if (trimmedReportUrl && !isSafeHttpUrl(trimmedReportUrl)) {
      nextErrors.reportUrl = "Enter a valid http:// or https:// report link.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      setBookingError("Please complete the required medical details below.");
      return;
    }

    setFormErrors({});
    setBookingError(null);
    setCheckoutError(null);
    setIsBooking(true);

    try {
      const trimmedNotes = reportNotes.trim();
      const hasReports =
        Boolean(trimmedNotes) ||
        Boolean(trimmedReportUrl) ||
        Boolean(uploadedReportFile);

      const appointment = await bookAppointment(selectedSlot.id, {
        patientPhone: effectivePhone.trim() || null,
        reasonForVisit: reasonForVisit.trim(),
        symptomsDescription: symptomsDescription.trim(),
        symptomDuration: symptomDuration.trim() || null,
        medicalHistory: medicalHistory.trim() || null,
        currentMedications: currentMedications.trim() || null,
        allergies: allergies.trim() || null,
        medicalReports: hasReports
          ? {
              notes: trimmedNotes || null,
              reportUrl: trimmedReportUrl || null,
              files: uploadedReportFile ? [uploadedReportFile] : [],
            }
          : null,
      });
      setReservedAppointment(appointment);
      setRemainingSeconds(computeRemainingSeconds(appointment.expiresAt));
      toast.success("Slot held for 5 minutes", {
        description: "Proceed to payment when you are ready.",
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to reserve this slot right now.";
      setBookingError(message);
      toast.error("Could not reserve slot", { description: message });

      if (error instanceof ApiError && error.status === 409) {
        // Preserve entered medical details so the patient can select another slot without retyping
        setSelectedSlotId(null);
        void loadSlots();
      }
    } finally {
      setIsBooking(false);
    }
  }

  async function handleProceedToCheckout() {
    if (!reservedAppointment || isCreatingCheckout) {
      return;
    }

    setCheckoutError(null);
    setIsCreatingCheckout(true);

    try {
      const result = await createPaymentCheckoutSession(
        reservedAppointment.id,
      );
      if (result.appointment) {
        setReservedAppointment(result.appointment);
        setRemainingSeconds(
          computeRemainingSeconds(result.appointment.expiresAt),
        );
      }
      if (!isSafeHttpUrl(result.checkoutUrl)) {
        throw new Error("Invalid Stripe Checkout redirect URL.");
      }
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start Stripe Checkout right now.";
      setCheckoutError(message);
      toast.error("Checkout failed", { description: message });

      if (error instanceof ApiError && error.status === 409) {
        setRemainingSeconds(0);
        setReservedAppointment((prev) =>
          prev
            ? {
                ...prev,
                status: "EXPIRED",
                slotAvailable: false,
              }
            : null,
        );
        loadSlots();
      }
      setIsCreatingCheckout(false);
    }
  }

  async function handleCancelReservation() {
    if (!reservedAppointment || isCancellingReservation || isCreatingCheckout) {
      return;
    }

    setCheckoutError(null);
    setIsCancellingReservation(true);
    try {
      await cancelAppointment(reservedAppointment.id);
      toast.success("Reservation cancelled", {
        description: "The consultation slot has been released.",
      });
      setReservedAppointment(null);
      setRemainingSeconds(0);
      setSelectedSlotId(null);
      loadSlots();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to cancel this reservation.";
      setCheckoutError(message);
      toast.error("Cancellation failed", { description: message });
      loadSlots();
    } finally {
      setIsCancellingReservation(false);
    }
  }

  async function handleDismissExpired() {
    if (!reservedAppointment || isDismissingExpired) {
      return;
    }

    setIsDismissingExpired(true);
    try {
      await dismissAppointment(reservedAppointment.id);
      handleResetExpiredReservation();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to dismiss this expired reservation.";
      toast.error("Dismiss failed", { description: message });
    } finally {
      setIsDismissingExpired(false);
    }
  }

  function handleResetExpiredReservation() {
    setReservedAppointment(null);
    setRemainingSeconds(0);
    setBookingError(null);
    setCheckoutError(null);
    setSelectedSlotId(null);
    void loadSlots();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="doctor-slots-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
    >
      <div
        aria-hidden="true"
        onClick={() =>
          !isBooking && !isCreatingCheckout ? onClose() : undefined
        }
        className="bg-primary/40 fixed inset-0 backdrop-blur-xs"
      />

      <div className="border-border bg-card relative z-10 max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-2xl border p-4 shadow-2xl sm:p-6">
        {/* Modal Header */}
        <div className="border-border flex items-start justify-between gap-3 border-b pb-4">
          <div className="min-w-0">
            <p className="text-accent text-xs font-semibold tracking-[0.14em] uppercase">
              Doctor profile & consultation
            </p>
            <h2
              id="doctor-slots-modal-title"
              className="font-heading text-primary mt-1 text-lg font-bold sm:text-xl"
            >
              Book a Consultation Slot
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBooking || isCreatingCheckout}
            aria-label="Close available slots"
            className="text-muted-foreground hover:bg-muted hover:text-primary shrink-0 rounded-lg p-1.5"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <aside className="border-border bg-muted/20 h-fit rounded-2xl border p-3 sm:p-5 lg:sticky lg:top-0">
            <div className="flex items-start gap-3.5">
              <div className="bg-secondary text-primary border-border relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-base font-bold sm:size-16 sm:rounded-2xl sm:text-lg">
                {doctor.image ? (
                  <Image
                    src={doctor.image}
                    alt={doctor.name}
                    width={128}
                    height={128}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <span aria-hidden="true">
                    {doctor.name
                      .replace(/^Dr\.?\s+/i, "")
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part.charAt(0).toUpperCase())
                      .join("") || "DR"}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-heading text-primary text-sm font-bold sm:text-lg">
                    {doctor.name}
                  </h3>
                  {doctor.verified ? (
                    <span className="bg-secondary text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                      <BadgeCheck
                        aria-hidden="true"
                        className="text-accent size-3.5"
                      />
                      Verified
                    </span>
                  ) : null}
                </div>
                <p className="text-accent mt-0.5 text-[11px] font-semibold sm:text-xs">
                  {doctor.department}
                </p>
                <p className="text-muted-foreground mt-1 text-[11px] leading-4 sm:text-xs sm:leading-5">
                  {doctor.specialtyTitle}
                </p>
              </div>
            </div>

            <dl className="border-border mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-[10px] sm:mt-4 sm:grid-cols-2 sm:gap-3 sm:pt-4 sm:text-xs">
              <div>
                <dt className="text-muted-foreground">Clinic</dt>
                <dd className="text-primary mt-0.5 line-clamp-2 font-semibold">
                  {doctor.clinicAffiliation}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Location</dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {doctor.city}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Consultation Fee</dt>
                <dd className="font-heading text-primary mt-0.5 text-xs font-bold sm:text-base">
                  {doctor.consultationFee.toLocaleString("en-US")} BDT
                </dd>
              </div>
            </dl>

            <div className="border-border mt-3 border-t pt-3 sm:mt-4 sm:pt-4">
              <h3 className="text-primary text-xs font-bold sm:text-sm">
                Qualifications
              </h3>
              <p className="text-muted-foreground mt-1 line-clamp-2 text-[11px] leading-4 sm:line-clamp-none sm:text-xs sm:leading-5">
                {doctor.specialtyTitle}
              </p>
            </div>

            <div className="border-border mt-3 border-t pt-3 sm:mt-4 sm:pt-4">
              <h3 className="text-primary text-xs font-bold sm:text-sm">Biography</h3>
              <p className="text-muted-foreground mt-1 line-clamp-3 text-[11px] leading-4 sm:line-clamp-none sm:text-xs sm:leading-5">
                {doctor.bio?.trim() ||
                  "A detailed biography has not been added for this specialist yet."}
              </p>
            </div>

            <div className="border-border mt-3 border-t pt-3 sm:mt-4 sm:pt-4">
              <h3 className="text-primary text-xs font-bold sm:text-sm">
                Patient Reviews
              </h3>
              {doctor.reviewCount &&
              doctor.reviewCount > 0 &&
              doctor.averageRating != null ? (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-primary inline-flex items-center gap-1 text-sm font-bold sm:text-base">
                    <Star
                      aria-hidden="true"
                      className="size-4 fill-amber-400 text-amber-500"
                    />
                    {doctor.averageRating.toFixed(1)}
                  </span>
                  <span className="text-muted-foreground text-[11px] sm:text-xs">
                    from {doctor.reviewCount}{" "}
                    {doctor.reviewCount === 1 ? "patient" : "patients"}
                  </span>
                </div>
              ) : (
                <p className="text-muted-foreground mt-1 text-xs">
                  No patient reviews yet.
                </p>
              )}
            </div>
          </aside>

          <div className="border-border bg-card min-w-0 rounded-2xl border p-4 sm:p-5">
            {/* Step 2: Active 5-Minute Hold & Stripe Checkout */}
            {reservedAppointment ? (
          <div className="mt-5 space-y-4">
            <div
              className={cn(
                "relative rounded-2xl border p-4 sm:p-5",
                isHoldExpired
                  ? "border-destructive/30 bg-destructive/5"
                  : "border-accent/30 bg-secondary/50",
              )}
            >
              {isHoldExpired ? (
                <button
                  type="button"
                  onClick={() => void handleDismissExpired()}
                  disabled={isDismissingExpired || isCreatingCheckout}
                  aria-label="Dismiss expired reservation"
                  className="text-muted-foreground hover:bg-muted hover:text-primary absolute top-3 right-3 rounded-lg p-1"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}

              <div className="flex flex-col gap-3 pr-7 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  {isHoldExpired ? (
                    <AlertCircle
                      aria-hidden="true"
                      className="text-destructive mt-0.5 size-5 shrink-0"
                    />
                  ) : (
                    <CheckCircle2
                      aria-hidden="true"
                      className="text-accent mt-0.5 size-5 shrink-0"
                    />
                  )}
                  <div>
                    <p className="text-primary text-sm font-bold sm:text-base">
                      {isSlotNoLongerAvailable
                        ? "Slot No Longer Available"
                        : isHoldExpired
                          ? "Reservation Expired"
                          : "Slot Held — Payment Pending"}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      Appointment ID:{" "}
                      <span className="text-primary font-mono font-semibold">
                        {reservedAppointment.id}
                      </span>
                    </p>
                  </div>
                </div>

                <div
                  aria-live="polite"
                  className={cn(
                    "inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-bold sm:self-auto",
                    isHoldExpired
                      ? "bg-destructive/15 text-destructive"
                      : "bg-primary text-primary-foreground",
                  )}
                >
                  <Timer aria-hidden="true" className="size-3.5" />
                  {isSlotNoLongerAvailable
                    ? "Booked by Another Patient"
                    : isHoldExpired
                      ? "Expired (00:00)"
                      : `Held for ${formatCountdown(remainingSeconds)}`}
                </div>
              </div>

              <dl className="border-border mt-4 grid grid-cols-1 gap-2.5 border-t pt-3.5 text-xs sm:grid-cols-2 sm:text-sm">
                <div>
                  <dt className="text-muted-foreground text-xs">Date &amp; Time</dt>
                  <dd className="text-primary mt-0.5 font-semibold">
                    {formatSlotDate(reservedAppointment.date)} ·{" "}
                    {reservedAppointment.startTime} – {reservedAppointment.endTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Mode &amp; Fee</dt>
                  <dd className="text-primary mt-0.5 font-semibold">
                    {reservedAppointment.mode === "ONLINE"
                      ? "Online"
                      : "In-Person"}{" "}
                    ·{" "}
                    {reservedAppointment.consultationFee.toLocaleString("en-US")}{" "}
                    BDT
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground text-xs">Status Details</dt>
                  <dd className="text-foreground mt-0.5 text-xs leading-relaxed">
                    {isSlotNoLongerAvailable
                      ? "Your reservation expired because payment was not completed in time. Another patient has now booked this slot, so you can no longer pay for this appointment. Please choose another available appointment slot."
                      : isHoldExpired
                        ? "Your payment was not completed within the 5-minute reservation period. Your reservation has expired, but this slot is still available. Another patient may book it at any time."
                        : `Your slot is safely held until ${formatExpiryTime(reservedAppointment.expiresAt)}. Continue to payment when you are ready.`}
                  </dd>
                </div>
              </dl>
            </div>

            {checkoutError ? (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/5 flex items-start gap-2 rounded-xl border p-3 text-xs text-destructive"
              >
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{checkoutError}</span>
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {isSlotNoLongerAvailable ? (
                <Button
                  type="button"
                  variant="default"
                  onClick={handleResetExpiredReservation}
                >
                  <RefreshCw aria-hidden="true" className="size-4" />
                  Choose Another Slot
                </Button>
              ) : isHoldExpired ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isCreatingCheckout}
                    onClick={handleResetExpiredReservation}
                  >
                    <RefreshCw aria-hidden="true" className="size-4" />
                    Select Another Slot
                  </Button>
                  <Button
                    type="button"
                    disabled={isCreatingCheckout}
                    onClick={() => void handleProceedToCheckout()}
                    className="gap-2"
                  >
                    {isCreatingCheckout ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <CreditCard aria-hidden="true" className="size-4" />
                    )}
                    {isCreatingCheckout
                      ? "Checking Availability..."
                      : "Pay Now — Check Availability"}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isCreatingCheckout || isCancellingReservation}
                    onClick={() => void handleCancelReservation()}
                    className="border-destructive/30 text-destructive hover:bg-destructive/10 gap-1.5"
                  >
                    {isCancellingReservation ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <XCircle aria-hidden="true" className="size-4" />
                    )}
                    Cancel Reservation
                  </Button>
                  <Button
                    type="button"
                    disabled={isCreatingCheckout || isCancellingReservation}
                    onClick={() => void handleProceedToCheckout()}
                    className="gap-2"
                  >
                    {isCreatingCheckout ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <CreditCard aria-hidden="true" className="size-4" />
                    )}
                    {isCreatingCheckout
                      ? "Redirecting to Stripe..."
                      : "Proceed to Payment"}
                  </Button>
                </>
              )}
            </div>
          </div>
        ) : (
          /* Step 1: Slot Selection */
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-primary text-sm font-semibold">
                Book Consultation Slot
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadSlots()}
                disabled={isLoadingSlots || isBooking}
                className="gap-1.5"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn(
                    "size-3.5",
                    isLoadingSlots && "animate-spin motion-reduce:animate-none",
                  )}
                />
                Refresh
              </Button>
            </div>

            {isLoadingSlots ? (
              <div
                role="status"
                aria-label="Loading available slots"
                className="space-y-2.5"
              >
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border-border bg-muted/40 h-20 animate-pulse rounded-xl border"
                  />
                ))}
              </div>
            ) : slotsError ? (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-2 text-xs text-destructive sm:text-sm">
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{slotsError}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadSlots()}
                >
                  Retry
                </Button>
              </div>
            ) : slots.length === 0 ? (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-6 text-center">
                <CalendarClock
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-8"
                />
                <p className="text-primary mt-2 text-sm font-semibold">
                  No available slots right now
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  This specialist has no open future consultation slots at the
                  moment. Please check back later.
                </p>
              </div>
            ) : (
              <div
                role="radiogroup"
                aria-label="Select a consultation slot"
                className="space-y-2.5"
              >
                {slots.map((slot) => {
                  const selected = selectedSlotId === slot.id;
                  const isBooked = slot.isBooked;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-disabled={isBooked}
                      disabled={isBooking || isBooked}
                      onClick={() => {
                        if (isBooked) {
                          return;
                        }
                        setSelectedSlotId(slot.id);
                        setBookingError(null);
                      }}
                      className={cn(
                        "flex w-full flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors sm:flex-row sm:items-center sm:justify-between",
                        isBooked
                          ? "cursor-not-allowed border-border bg-muted/60 opacity-75"
                          : selected
                          ? "border-primary bg-secondary/70 ring-ring/30 ring-2"
                          : "border-border bg-background hover:border-accent/50 hover:bg-muted/40",
                      )}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-primary text-sm font-bold">
                            {formatSlotDate(slot.date)}
                          </span>
                          <span className="bg-secondary text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                            {slot.mode === "ONLINE" ? (
                              <Video
                                aria-hidden="true"
                                className="text-accent size-3"
                              />
                            ) : (
                              <MapPin
                                aria-hidden="true"
                                className="text-accent size-3"
                              />
                            )}
                            {slot.mode === "ONLINE" ? "Online" : "In-Person"}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                              isBooked
                                ? "bg-muted text-muted-foreground"
                                : "bg-emerald-50 text-emerald-700",
                            )}
                          >
                            {isBooked ? (
                              <XCircle
                                aria-hidden="true"
                                className="size-3"
                              />
                            ) : (
                              <CheckCircle2
                                aria-hidden="true"
                                className="size-3"
                              />
                            )}
                            {isBooked ? "Booked" : "Available"}
                          </span>
                        </div>
                        <p className="text-muted-foreground flex items-center gap-1.5 text-xs sm:text-sm">
                          <Clock aria-hidden="true" className="size-3.5" />
                          {slot.startTime} – {slot.endTime} ·{" "}
                          {slot.clinicAffiliation}
                        </p>
                      </div>

                      <span className="font-heading text-primary shrink-0 text-sm font-bold sm:text-base">
                        {slot.consultationFee.toLocaleString("en-US")} BDT
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {isAuthenticatedPatient &&
            (selectedSlot ||
              reasonForVisit.trim().length > 0 ||
              symptomsDescription.trim().length > 0 ||
              uploadedReportFile !== null) ? (
              <div className="border-border bg-muted/20 space-y-4 rounded-2xl border p-4">
                <div>
                  <h3 className="text-primary flex items-center gap-1.5 text-sm font-bold">
                    <FileText aria-hidden="true" className="text-accent size-4" />
                    Appointment Medical Details
                  </h3>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    Entered specifically for this consultation. Your 5-minute
                    slot hold starts only after you submit.
                  </p>
                </div>

                {/* Autofilled Patient Profile Info */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="intake-patient-name"
                      className="text-primary block text-xs font-medium"
                    >
                      Patient Name
                    </label>
                    <input
                      id="intake-patient-name"
                      type="text"
                      readOnly
                      value={session?.user?.name ?? ""}
                      className="border-border bg-muted text-muted-foreground mt-1 w-full rounded-lg border px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="intake-patient-email"
                      className="text-primary block text-xs font-medium"
                    >
                      Email
                    </label>
                    <input
                      id="intake-patient-email"
                      type="email"
                      readOnly
                      value={session?.user?.email ?? ""}
                      className="border-border bg-muted text-muted-foreground mt-1 w-full rounded-lg border px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="intake-patient-phone"
                      className="text-primary block text-xs font-medium"
                    >
                      Phone Number
                    </label>
                    <input
                      id="intake-patient-phone"
                      type="tel"
                      value={effectivePhone}
                      onChange={(e) => {
                        setPhoneTouched(true);
                        setPatientPhone(e.target.value);
                      }}
                      placeholder="+8801XXXXXXXXX"
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-2.5 py-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Required Clinical Intake */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="intake-reason"
                      className="text-primary block text-xs font-medium"
                    >
                      Reason for Visit{" "}
                      <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="intake-reason"
                      type="text"
                      value={reasonForVisit}
                      onChange={(e) => {
                        setReasonForVisit(e.target.value);
                        if (formErrors.reasonForVisit) {
                          setFormErrors((prev) => ({
                            ...prev,
                            reasonForVisit: undefined,
                          }));
                        }
                      }}
                      placeholder="e.g., Persistent chest tightness, follow-up review"
                      maxLength={200}
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
                    />
                    {formErrors.reasonForVisit ? (
                      <p className="text-destructive mt-1 text-[11px]">
                        {formErrors.reasonForVisit}
                      </p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="intake-symptoms"
                      className="text-primary block text-xs font-medium"
                    >
                      Describe Symptoms{" "}
                      <span className="text-destructive">*</span>
                    </label>
                    <textarea
                      id="intake-symptoms"
                      rows={3}
                      value={symptomsDescription}
                      onChange={(e) => {
                        setSymptomsDescription(e.target.value);
                        if (formErrors.symptomsDescription) {
                          setFormErrors((prev) => ({
                            ...prev,
                            symptomsDescription: undefined,
                          }));
                        }
                      }}
                      placeholder="Describe what you are experiencing, severity, and triggers..."
                      maxLength={2000}
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
                    />
                    {formErrors.symptomsDescription ? (
                      <p className="text-destructive mt-1 text-[11px]">
                        {formErrors.symptomsDescription}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="intake-duration"
                      className="text-primary block text-xs font-medium"
                    >
                      Symptom Duration (Optional)
                    </label>
                    <input
                      id="intake-duration"
                      type="text"
                      value={symptomDuration}
                      onChange={(e) => setSymptomDuration(e.target.value)}
                      placeholder="e.g., 3 days, 2 weeks"
                      maxLength={120}
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="intake-allergies"
                      className="text-primary block text-xs font-medium"
                    >
                      Allergies (Optional)
                    </label>
                    <input
                      id="intake-allergies"
                      type="text"
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                      placeholder="e.g., Penicillin, dust, none"
                      maxLength={1000}
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="intake-history"
                      className="text-primary block text-xs font-medium"
                    >
                      Medical History (Optional)
                    </label>
                    <textarea
                      id="intake-history"
                      rows={2}
                      value={medicalHistory}
                      onChange={(e) => setMedicalHistory(e.target.value)}
                      placeholder="Relevant past conditions or surgeries"
                      maxLength={2000}
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="intake-medications"
                      className="text-primary block text-xs font-medium"
                    >
                      Current Medications (Optional)
                    </label>
                    <textarea
                      id="intake-medications"
                      rows={2}
                      value={currentMedications}
                      onChange={(e) => setCurrentMedications(e.target.value)}
                      placeholder="List current medicines or dosages"
                      maxLength={2000}
                      disabled={isBooking}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Optional Medical Reports */}
                <div className="border-border space-y-3 border-t pt-3">
                  <p className="text-primary text-xs font-semibold">
                    Medical Reports (Optional)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="intake-report-notes"
                        className="text-primary block text-xs font-medium"
                      >
                        Written Report Details
                      </label>
                      <textarea
                        id="intake-report-notes"
                        rows={2}
                        value={reportNotes}
                        onChange={(e) => setReportNotes(e.target.value)}
                        placeholder="Summarize lab results, vitals, or imaging findings"
                        maxLength={2000}
                        disabled={isBooking}
                        className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="intake-report-url"
                        className="text-primary block text-xs font-medium"
                      >
                        External Report Link
                      </label>
                      <input
                        id="intake-report-url"
                        type="url"
                        value={reportUrl}
                        onChange={(e) => {
                          setReportUrl(e.target.value);
                          if (formErrors.reportUrl) {
                            setFormErrors((prev) => ({
                              ...prev,
                              reportUrl: undefined,
                            }));
                          }
                        }}
                        placeholder="https://..."
                        maxLength={500}
                        disabled={isBooking}
                        className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                      />
                      {formErrors.reportUrl ? (
                        <p className="text-destructive mt-1 text-[11px]">
                          {formErrors.reportUrl}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <span className="text-primary block text-xs font-medium">
                        Upload Report File (Max 1 file · 5 MB)
                      </span>
                      <div className="mt-1">
                        {uploadedReportFile ? (
                          <div className="border-border bg-background flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
                            <span className="text-primary flex min-w-0 items-center gap-1.5 truncate font-medium">
                              <Paperclip
                                aria-hidden="true"
                                className="text-accent size-3.5 shrink-0"
                              />
                              <span className="truncate">
                                {uploadedReportFile.originalName}
                              </span>
                            </span>
                            <button
                              type="button"
                              disabled={isBooking || isUploadingReport}
                              onClick={() => setUploadedReportFile(null)}
                              aria-label="Remove uploaded report file"
                              className="text-destructive hover:bg-destructive/10 shrink-0 rounded p-1"
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="intake-report-file"
                            className={cn(
                              "border-border bg-background text-primary hover:bg-muted/50 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs font-medium transition-colors",
                              (isBooking || isUploadingReport) &&
                                "pointer-events-none opacity-60",
                            )}
                          >
                            {isUploadingReport ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin motion-reduce:animate-none"
                              />
                            ) : (
                              <Upload
                                aria-hidden="true"
                                className="text-accent size-3.5"
                              />
                            )}
                            <span>
                              {isUploadingReport
                                ? "Uploading..."
                                : "Attach JPG, PNG, WebP or PDF"}
                            </span>
                            <input
                              id="intake-report-file"
                              type="file"
                              accept={REPORT_ACCEPT}
                              disabled={isBooking || isUploadingReport}
                              onChange={(e) => void handleReportFileChange(e)}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>
                      {reportUploadError ? (
                        <p className="text-destructive mt-1 text-[11px]">
                          {reportUploadError}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {bookingError ? (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/5 flex items-start gap-2 rounded-xl border p-3 text-xs text-destructive"
              >
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{bookingError}</span>
              </div>
            ) : null}

            {!isSessionPending && !session?.user ? (
              <div className="border-border bg-secondary/50 flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-primary text-xs sm:text-sm">
                  Sign in with a patient account to reserve a slot and proceed
                  to payment.
                </p>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "shrink-0 gap-1.5",
                  )}
                >
                  <LogIn aria-hidden="true" className="size-3.5" />
                  Log In
                </Link>
              </div>
            ) : !isSessionPending && session?.user && userRole !== "USER" ? (
              <div className="border-amber-200 bg-amber-50 rounded-xl border p-3 text-xs text-amber-900">
                You are signed in as{" "}
                <span className="font-semibold">{userRole}</span>. Only patient
                accounts (<span className="font-semibold">USER</span>) can book
                consultation slots.
              </div>
            ) : null}

            <div className="border-border flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={isBooking}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  !selectedSlot ||
                  isBooking ||
                  isUploadingReport ||
                  isLoadingSlots ||
                  !isAuthenticatedPatient
                }
                onClick={() => void handleReserveSlot()}
                className="gap-1.5"
              >
                {isBooking ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <CreditCard aria-hidden="true" className="size-4" />
                )}
                {isBooking
                  ? "Confirming & Opening Stripe..."
                  : "Confirm & Pay"}
              </Button>
            </div>
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}
