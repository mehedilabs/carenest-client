"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard, StatusBadge, type BadgeTone } from "@/components/dashboard/dashboard-ui";
import { WritePrescriptionModal } from "@/components/dashboard/write-prescription-modal";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  getAppointmentReportSignedUrl,
  listDoctorAppointments,
  listDoctorPrescriptions,
  type AppointmentStatus,
  type DoctorPatientAppointment,
  type DoctorsPaginationMeta,
  type MedicalReportFile,
  type PrescriptionRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 8;

const DEFAULT_PAGINATION: DoctorsPaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
};

function formatDate(dateStr: string): string {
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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusBadge(status: AppointmentStatus): {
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
    case "PENDING_PAYMENT":
    case "PENDING":
    default:
      return { label: "Pending Payment", tone: "pending" };
  }
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function DoctorPatientRecords({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [appointments, setAppointments] = useState<DoctorPatientAppointment[]>(
    [],
  );
  const [pagination, setPagination] =
    useState<DoctorsPaginationMeta>(DEFAULT_PAGINATION);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedAppointment, setSelectedAppointment] =
    useState<DoctorPatientAppointment | null>(null);
  const [prescriptionsByAppointment, setPrescriptionsByAppointment] = useState<
    Record<string, PrescriptionRecord>
  >({});
  const [rxModalAppointment, setRxModalAppointment] =
    useState<DoctorPatientAppointment | null>(null);
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<{
    fileId: string;
    url: string;
    mimeType: string;
    name: string;
  } | null>(null);

  const refreshRecords = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!operatorVerified) {
      return;
    }

    let cancelled = false;

    async function fetchAssignedAppointments() {
      setIsLoading(true);
      setLoadError(null);
      setIsUnauthorized(false);

      try {
        const [result, rxList] = await Promise.all([
          listDoctorAppointments({
            page,
            limit: PAGE_LIMIT,
            ...(statusFilter
              ? { status: statusFilter as AppointmentStatus }
              : {}),
          }),
          listDoctorPrescriptions().catch(() => [] as PrescriptionRecord[]),
        ]);
        if (!cancelled) {
          setAppointments(result.appointments);
          setPagination(result.pagination);
          const rxMap: Record<string, PrescriptionRecord> = {};
          for (const rx of rxList) {
            rxMap[rx.appointmentId] = rx;
          }
          setPrescriptionsByAppointment(rxMap);
        }
      } catch (error) {
        if (!cancelled) {
          if (
            error instanceof ApiError &&
            (error.status === 401 || error.status === 403)
          ) {
            setIsUnauthorized(true);
          }
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load patient medical records right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchAssignedAppointments();

    return () => {
      cancelled = true;
    };
  }, [operatorVerified, page, refreshTick, statusFilter]);

  useEffect(() => {
    if (!selectedAppointment) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedAppointment(null);
        setPreviewUrl(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedAppointment]);

  async function handleOpenReport(
    appointmentId: string,
    file: MedicalReportFile,
    action: "preview" | "download",
  ) {
    if (loadingFileId) {
      return;
    }

    setLoadingFileId(file.fileId);
    try {
      const result = await getAppointmentReportSignedUrl(
        appointmentId,
        file.fileId,
      );
      if (!isSafeHttpUrl(result.signedUrl)) {
        throw new Error("Invalid signed URL returned by the server.");
      }

      if (action === "preview" && file.mimeType.startsWith("image/")) {
        setPreviewUrl({
          fileId: file.fileId,
          url: result.signedUrl,
          mimeType: file.mimeType,
          name: file.originalName,
        });
      } else {
        window.open(result.signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to access this medical report.";
      toast.error("Report access failed", { description: message });
    } finally {
      setLoadingFileId(null);
    }
  }

  return (
    <SectionCard
      id="patients"
      title="My Patients & Medical Records"
      description="Review intake details and uploaded medical reports for appointments assigned to you"
      action={
        operatorVerified ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter appointments by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border-border bg-background text-foreground rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="PENDING_PAYMENT">Pending Payment</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="EXPIRED">Expired</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refreshRecords}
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
            <div>
              <p className="font-semibold">
                Patient medical records are locked until verification
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                Once an administrator approves your specialist profile,
                appointments booked with you and their patient-submitted medical
                records will appear here.
              </p>
            </div>
          </div>
        </div>
      ) : isLoading ? (
        <div
          role="status"
          aria-label="Loading assigned patient records"
          className="space-y-3"
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="border-border bg-muted/40 h-24 animate-pulse rounded-xl border"
            />
          ))}
        </div>
      ) : isUnauthorized ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex items-start gap-2.5 rounded-xl border p-4 text-xs text-destructive sm:text-sm"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            {loadError ||
              "You are not authorized to view these patient medical records."}
          </span>
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2 text-xs text-destructive sm:text-sm">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshRecords}
          >
            Retry
          </Button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
          <ClipboardList
            aria-hidden="true"
            className="text-muted-foreground mx-auto size-8"
          />
          <p className="text-primary mt-2 text-sm font-semibold">
            No assigned patient appointments yet
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            When patients book your consultation slots, their appointment and
            submitted medical details will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {appointments.map((apt) => {
              const badge = getStatusBadge(apt.status);
              const reportCount =
                apt.medicalDetails?.medicalReports?.files?.length ?? 0;
              const hasReports =
                Boolean(apt.medicalDetails?.medicalReports?.notes) ||
                Boolean(apt.medicalDetails?.medicalReports?.reportUrl) ||
                reportCount > 0;

              return (
                <div
                  key={apt.id}
                  className="border-border bg-muted/40 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-primary flex items-center gap-1.5 text-sm font-bold sm:text-base">
                        <UserRound
                          aria-hidden="true"
                          className="text-accent size-4 shrink-0"
                        />
                        <span className="truncate">{apt.patientName}</span>
                      </p>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                      {hasReports ? (
                        <span className="bg-secondary text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                          <Paperclip aria-hidden="true" className="size-3" />
                          Report Attached
                        </span>
                      ) : null}
                    </div>

                    <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock
                          aria-hidden="true"
                          className="text-accent size-3.5"
                        />
                        {formatDate(apt.date)} · {apt.startTime} – {apt.endTime}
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
                    </div>

                    {apt.medicalDetails?.reasonForVisit ? (
                      <p className="text-foreground truncate text-xs">
                        <span className="font-semibold">Reason:</span>{" "}
                        {apt.medicalDetails.reasonForVisit}
                      </p>
                    ) : (
                      <p className="text-muted-foreground text-xs italic">
                        No medical intake details recorded for this booking.
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setPreviewUrl(null);
                      setSelectedAppointment(apt);
                    }}
                    className="w-full shrink-0 gap-1.5 sm:w-auto"
                  >
                    <FileText aria-hidden="true" className="size-3.5" />
                    View Medical Details
                  </Button>
                </div>
              );
            })}
          </div>

          {pagination.totalPages > 1 ? (
            <div className="border-border flex flex-col items-center justify-between gap-2 border-t pt-3 sm:flex-row">
              <p className="text-muted-foreground text-xs">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1 || isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="gap-1"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    pagination.page >= pagination.totalPages || isLoading
                  }
                  onClick={() => setPage((p) => p + 1)}
                  className="gap-1"
                >
                  Next
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Medical Details Inspection Modal */}
      {selectedAppointment ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doctor-patient-record-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => {
              setSelectedAppointment(null);
              setPreviewUrl(null);
            }}
            className="bg-primary/40 fixed inset-0 backdrop-blur-xs"
          />

          <div className="border-border bg-card relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-4 shadow-2xl sm:p-6">
            <div className="border-border flex items-start justify-between gap-3 border-b pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="doctor-patient-record-title"
                    className="font-heading text-primary truncate text-lg font-bold"
                  >
                    {selectedAppointment.patientName}
                  </h2>
                  <StatusBadge
                    label={getStatusBadge(selectedAppointment.status).label}
                    tone={getStatusBadge(selectedAppointment.status).tone}
                  />
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  {formatDate(selectedAppointment.date)} ·{" "}
                  {selectedAppointment.startTime} –{" "}
                  {selectedAppointment.endTime} ·{" "}
                  {selectedAppointment.mode === "ONLINE"
                    ? "Online"
                    : "In-Person"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedAppointment(null);
                  setPreviewUrl(null);
                }}
                aria-label="Close patient medical details"
                className="text-muted-foreground hover:bg-muted hover:text-primary shrink-0 rounded-lg p-1.5"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Patient Contact Snapshot */}
              <div className="border-border bg-secondary/40 grid grid-cols-1 gap-2.5 rounded-xl border p-3.5 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Mail
                    aria-hidden="true"
                    className="text-accent size-4 shrink-0"
                  />
                  <span className="text-foreground truncate">
                    {selectedAppointment.patientEmail || "Email unavailable"}
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <Phone
                    aria-hidden="true"
                    className="text-accent size-4 shrink-0"
                  />
                  <span className="text-foreground truncate">
                    {selectedAppointment.medicalDetails?.patientPhone ||
                      "No phone provided"}
                  </span>
                </div>
              </div>

              {selectedAppointment.medicalDetails ? (
                <>
                  <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
                    <div className="border-border bg-muted/30 rounded-xl border p-3 sm:col-span-2">
                      <dt className="text-muted-foreground text-xs font-medium">
                        Reason for Visit
                      </dt>
                      <dd className="text-primary mt-1 font-semibold">
                        {selectedAppointment.medicalDetails.reasonForVisit}
                      </dd>
                    </div>

                    <div className="border-border bg-muted/30 rounded-xl border p-3 sm:col-span-2">
                      <dt className="text-muted-foreground text-xs font-medium">
                        Symptoms Description
                      </dt>
                      <dd className="text-foreground mt-1 whitespace-pre-wrap leading-relaxed">
                        {selectedAppointment.medicalDetails.symptomsDescription}
                      </dd>
                    </div>

                    <div className="border-border bg-muted/30 rounded-xl border p-3">
                      <dt className="text-muted-foreground text-xs font-medium">
                        Symptom Duration
                      </dt>
                      <dd className="text-foreground mt-1">
                        {selectedAppointment.medicalDetails.symptomDuration ||
                          "Not specified"}
                      </dd>
                    </div>

                    <div className="border-border bg-muted/30 rounded-xl border p-3">
                      <dt className="text-muted-foreground text-xs font-medium">
                        Allergies
                      </dt>
                      <dd className="text-foreground mt-1">
                        {selectedAppointment.medicalDetails.allergies ||
                          "None reported"}
                      </dd>
                    </div>

                    <div className="border-border bg-muted/30 rounded-xl border p-3">
                      <dt className="text-muted-foreground text-xs font-medium">
                        Medical History
                      </dt>
                      <dd className="text-foreground mt-1 whitespace-pre-wrap">
                        {selectedAppointment.medicalDetails.medicalHistory ||
                          "None reported"}
                      </dd>
                    </div>

                    <div className="border-border bg-muted/30 rounded-xl border p-3">
                      <dt className="text-muted-foreground text-xs font-medium">
                        Current Medications
                      </dt>
                      <dd className="text-foreground mt-1 whitespace-pre-wrap">
                        {selectedAppointment.medicalDetails
                          .currentMedications || "None reported"}
                      </dd>
                    </div>
                  </dl>

                  {/* Medical Reports */}
                  <div className="border-border space-y-3 rounded-xl border p-3.5">
                    <h3 className="text-primary flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                      <Paperclip
                        aria-hidden="true"
                        className="text-accent size-4"
                      />
                      Submitted Medical Reports
                    </h3>

                    {selectedAppointment.medicalDetails.medicalReports ? (
                      <div className="space-y-3 text-xs">
                        {selectedAppointment.medicalDetails.medicalReports
                          .notes ? (
                          <div>
                            <p className="text-muted-foreground font-medium">
                              Written Report Details
                            </p>
                            <p className="text-foreground mt-1 whitespace-pre-wrap">
                              {
                                selectedAppointment.medicalDetails
                                  .medicalReports.notes
                              }
                            </p>
                          </div>
                        ) : null}

                        {selectedAppointment.medicalDetails.medicalReports
                          .reportUrl &&
                        isSafeHttpUrl(
                          selectedAppointment.medicalDetails.medicalReports
                            .reportUrl,
                        ) ? (
                          <div>
                            <p className="text-muted-foreground font-medium">
                              External Report Link
                            </p>
                            <a
                              href={
                                selectedAppointment.medicalDetails
                                  .medicalReports.reportUrl
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-accent mt-1 inline-flex items-center gap-1 font-medium underline break-all"
                            >
                              {
                                selectedAppointment.medicalDetails
                                  .medicalReports.reportUrl
                              }
                              <ExternalLink
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                              />
                            </a>
                          </div>
                        ) : null}

                        {selectedAppointment.medicalDetails.medicalReports.files
                          .length > 0 ? (
                          <div className="space-y-2">
                            <p className="text-muted-foreground font-medium">
                              Uploaded File
                            </p>
                            {selectedAppointment.medicalDetails.medicalReports.files.map(
                              (file) => (
                                <div
                                  key={file.fileId}
                                  className="border-border bg-muted/40 flex flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="min-w-0">
                                    <p className="text-primary truncate font-semibold">
                                      {file.originalName}
                                    </p>
                                    <p className="text-muted-foreground mt-0.5 text-[11px]">
                                      {file.mimeType} ·{" "}
                                      {formatFileSize(file.sizeBytes)}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    {file.mimeType.startsWith("image/") ? (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={loadingFileId === file.fileId}
                                        onClick={() =>
                                          void handleOpenReport(
                                            selectedAppointment.id,
                                            file,
                                            "preview",
                                          )
                                        }
                                        className="gap-1.5"
                                      >
                                        {loadingFileId === file.fileId ? (
                                          <LoaderCircle
                                            aria-hidden="true"
                                            className="size-3.5 animate-spin motion-reduce:animate-none"
                                          />
                                        ) : (
                                          <FileText
                                            aria-hidden="true"
                                            className="size-3.5"
                                          />
                                        )}
                                        Preview
                                      </Button>
                                    ) : null}
                                    <Button
                                      type="button"
                                      size="sm"
                                      disabled={loadingFileId === file.fileId}
                                      onClick={() =>
                                        void handleOpenReport(
                                          selectedAppointment.id,
                                          file,
                                          "download",
                                        )
                                      }
                                      className="gap-1.5"
                                    >
                                      {loadingFileId === file.fileId ? (
                                        <LoaderCircle
                                          aria-hidden="true"
                                          className="size-3.5 animate-spin motion-reduce:animate-none"
                                        />
                                      ) : (
                                        <Download
                                          aria-hidden="true"
                                          className="size-3.5"
                                        />
                                      )}
                                      {file.mimeType === "application/pdf"
                                        ? "Open / Download PDF"
                                        : "Download"}
                                    </Button>
                                  </div>
                                </div>
                              ),
                            )}
                          </div>
                        ) : null}

                        {previewUrl ? (
                          <div className="border-border bg-muted/20 space-y-2 rounded-xl border p-3">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-primary truncate text-xs font-semibold">
                                Preview: {previewUrl.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => setPreviewUrl(null)}
                                className="text-muted-foreground hover:text-primary text-xs underline"
                              >
                                Hide
                              </button>
                            </div>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewUrl.url}
                              alt={previewUrl.name}
                              className="max-h-80 w-full rounded-lg object-contain"
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-xs">
                        No medical reports or files were attached for this
                        appointment.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground rounded-xl border border-dashed p-4 text-center text-xs">
                  No medical intake details were submitted for this appointment.
                </p>
              )}
            </div>

            <div className="border-border mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              {selectedAppointment.status === "COMPLETED" ? (
                <Button
                  type="button"
                  onClick={() => setRxModalAppointment(selectedAppointment)}
                  className="gap-1.5"
                >
                  <FileText aria-hidden="true" className="size-4" />
                  {prescriptionsByAppointment[selectedAppointment.id]
                    ? "Update Prescription"
                    : "Write Prescription"}
                </Button>
              ) : selectedAppointment.status === "CONFIRMED" ||
                selectedAppointment.status === "IN_PROGRESS" ||
                selectedAppointment.status === "PENDING" ? (
                <p className="text-muted-foreground text-xs">
                  Complete this appointment in Appointments to write a prescription.
                </p>
              ) : (
                <span />
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSelectedAppointment(null);
                  setPreviewUrl(null);
                }}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {rxModalAppointment ? (
        <WritePrescriptionModal
          appointmentId={rxModalAppointment.id}
          patientName={rxModalAppointment.patientName}
          appointmentDate={rxModalAppointment.date}
          appointmentStartTime={rxModalAppointment.startTime}
          appointmentEndTime={rxModalAppointment.endTime}
          existingPrescription={
            prescriptionsByAppointment[rxModalAppointment.id] ?? null
          }
          onClose={() => setRxModalAppointment(null)}
          onSaved={(savedRx) => {
            setPrescriptionsByAppointment((prev) => ({
              ...prev,
              [savedRx.appointmentId]: savedRx,
            }));
            setRxModalAppointment(null);
          }}
        />
      ) : null}
    </SectionCard>
  );
}
