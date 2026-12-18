"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  LoaderCircle,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import {
  SectionCard,
  StatusBadge,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { WritePrescriptionModal } from "@/components/dashboard/write-prescription-modal";
import { Button } from "@/components/ui/button";
import {
  listDoctorAppointments,
  listDoctorPrescriptions,
  markDoctorAppointmentAttendance,
  updateDoctorAppointmentStatus,
  type AppointmentStatus,
  type AttendanceStatus,
  type DoctorPatientAppointment,
  type PrescriptionRecord,
} from "@/lib/api-client";

const STATUS_BADGE: Record<
  AppointmentStatus,
  { label: string; tone: BadgeTone }
> = {
  PENDING_PAYMENT: { label: "Pending Payment", tone: "pending" },
  PENDING: { label: "Pending", tone: "pending" },
  CONFIRMED: { label: "Confirmed", tone: "confirmed" },
  IN_PROGRESS: { label: "In Progress", tone: "confirmed" },
  COMPLETED: { label: "Completed", tone: "completed" },
  CANCELLED: { label: "Cancelled", tone: "cancelled" },
  EXPIRED: { label: "Expired", tone: "cancelled" },
};

const ATTENDANCE_BADGE: Record<
  AttendanceStatus,
  { label: string; tone: BadgeTone }
> = {
  NOT_MARKED: { label: "Attendance Unmarked", tone: "pending" },
  PRESENT: { label: "Present", tone: "completed" },
  ABSENT: { label: "Absent", tone: "cancelled" },
};

const FILTER_OPTIONS: Array<{ value: AppointmentStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function DoctorAppointmentsManager({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [appointments, setAppointments] = useState<DoctorPatientAppointment[]>(
    [],
  );
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "ALL">(
    "ALL",
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [prescriptionsByAppointment, setPrescriptionsByAppointment] = useState<
    Record<string, PrescriptionRecord>
  >({});
  const [rxModalAppointment, setRxModalAppointment] =
    useState<DoctorPatientAppointment | null>(null);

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
        const [res, rxList] = await Promise.all([
          listDoctorAppointments({
            page,
            limit: 10,
            ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
          }),
          listDoctorPrescriptions().catch(() => [] as PrescriptionRecord[]),
        ]);
        if (!cancelled) {
          setAppointments(res.appointments);
          setTotal(res.pagination.total);
          setTotalPages(Math.max(1, res.pagination.totalPages));
          const rxMap: Record<string, PrescriptionRecord> = {};
          for (const rx of rxList) {
            rxMap[rx.appointmentId] = rx;
          }
          setPrescriptionsByAppointment(rxMap);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load appointments right now.",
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
  }, [operatorVerified, page, statusFilter, refreshTick]);

  async function handleAttendance(
    apt: DoctorPatientAppointment,
    attendanceStatus: "PRESENT" | "ABSENT",
  ) {
    if (busyId) return;
    setBusyId(apt.id);
    try {
      const updated = await markDoctorAppointmentAttendance(
        apt.id,
        attendanceStatus,
      );
      setAppointments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        `Marked ${updated.patientName} as ${attendanceStatus === "PRESENT" ? "Present" : "Absent"}`,
      );
    } catch (err) {
      toast.error("Failed to update attendance", {
        description:
          err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleProgress(
    apt: DoctorPatientAppointment,
    nextStatus: "IN_PROGRESS" | "COMPLETED",
  ) {
    if (busyId) return;
    setBusyId(apt.id);
    try {
      const updated = await updateDoctorAppointmentStatus(apt.id, nextStatus);
      setAppointments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        nextStatus === "IN_PROGRESS"
          ? "Consultation started (In Progress)"
          : "Consultation marked as Completed",
      );
    } catch (err) {
      toast.error("Failed to update status", {
        description:
          err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SectionCard
      id="appointments"
      title="Appointments"
      description="Manage scheduled consultations, patient attendance, and progress"
      action={
        operatorVerified ? (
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
              className={isLoading ? "size-3.5 animate-spin" : "size-3.5"}
            />
            Refresh
          </Button>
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
              Verification required to manage appointments
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Once your specialist profile is approved by an administrator, your
              scheduled patient consultations will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.value);
                  setPage(1);
                }}
                className={
                  statusFilter === opt.value
                    ? "bg-primary text-primary-foreground rounded-lg px-3 py-1.5 text-xs font-semibold"
                    : "border-border bg-background text-muted-foreground hover:text-primary rounded-lg border px-3 py-1.5 text-xs font-medium"
                }
              >
                {opt.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-3" aria-label="Loading appointments">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-muted h-24 animate-pulse rounded-xl"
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
                    Could not load appointments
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
          ) : appointments.length === 0 ? (
            <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
              <CalendarCheck
                aria-hidden="true"
                className="text-muted-foreground mx-auto size-8"
              />
              <p className="text-primary mt-2 text-sm font-semibold">
                No appointments found
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                {statusFilter === "ALL"
                  ? "Scheduled consultations will appear here once patients book your slots."
                  : "No appointments match the selected status filter."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((apt) => {
                const statusMeta = STATUS_BADGE[apt.status];
                const attendance = apt.attendanceStatus ?? "NOT_MARKED";
                const attendanceMeta = ATTENDANCE_BADGE[attendance];
                const canManageAttendance =
                  apt.status === "PENDING" ||
                  apt.status === "CONFIRMED" ||
                  apt.status === "IN_PROGRESS" ||
                  apt.status === "COMPLETED";
                const canStart =
                  apt.status === "PENDING" || apt.status === "CONFIRMED";
                const canComplete =
                  apt.status === "PENDING" ||
                  apt.status === "CONFIRMED" ||
                  apt.status === "IN_PROGRESS";
                const isBusy = busyId === apt.id;

                return (
                  <div
                    key={apt.id}
                    className="border-border bg-muted/25 rounded-xl border p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-primary text-sm font-bold">
                            {apt.patientName}
                          </p>
                          <StatusBadge
                            label={statusMeta.label}
                            tone={statusMeta.tone}
                          />
                          {canManageAttendance ? (
                            <StatusBadge
                              label={attendanceMeta.label}
                              tone={attendanceMeta.tone}
                            />
                          ) : null}
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {apt.date} · {apt.startTime} – {apt.endTime} ·{" "}
                          {apt.mode === "ONLINE" ? "Online" : "In-Person"} ·{" "}
                          {apt.consultationFee.toLocaleString()} BDT
                        </p>
                        {apt.medicalDetails?.reasonForVisit ? (
                          <p className="text-foreground text-xs">
                            <span className="font-semibold">Reason:</span>{" "}
                            {apt.medicalDetails.reasonForVisit}
                          </p>
                        ) : null}
                      </div>

                      {canManageAttendance || apt.status === "COMPLETED" ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canManageAttendance ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant={
                                  attendance === "PRESENT" ? "default" : "outline"
                                }
                                disabled={isBusy}
                                onClick={() => void handleAttendance(apt, "PRESENT")}
                                className="h-8 gap-1 px-2.5 text-xs"
                              >
                                {isBusy ? (
                                  <LoaderCircle className="size-3.5 animate-spin" />
                                ) : (
                                  <UserCheck className="size-3.5" />
                                )}
                                Present
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant={
                                  attendance === "ABSENT" ? "destructive" : "outline"
                                }
                                disabled={isBusy}
                                onClick={() => void handleAttendance(apt, "ABSENT")}
                                className="h-8 gap-1 px-2.5 text-xs"
                              >
                                <UserX className="size-3.5" />
                                Absent
                              </Button>
                              {canStart ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleProgress(apt, "IN_PROGRESS")
                                  }
                                  className="h-8 gap-1 px-2.5 text-xs"
                                >
                                  <PlayCircle className="size-3.5" />
                                  In-Progress
                                </Button>
                              ) : null}
                              {canComplete ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleProgress(apt, "COMPLETED")
                                  }
                                  className="h-8 gap-1 px-2.5 text-xs"
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  Complete
                                </Button>
                              ) : null}
                            </>
                          ) : null}
                          {apt.status === "COMPLETED" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={
                                prescriptionsByAppointment[apt.id]
                                  ? "outline"
                                  : "default"
                              }
                              onClick={() => setRxModalAppointment(apt)}
                              className="h-8 gap-1 px-2.5 text-xs"
                            >
                              <FileText className="size-3.5" />
                              {prescriptionsByAppointment[apt.id]
                                ? "Update Prescription"
                                : "Write Prescription"}
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                <span className="text-muted-foreground">
                  Showing {appointments.length} of {total} appointments
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <ChevronLeft className="size-3.5" />
                    Prev
                  </Button>
                  <span className="text-primary font-semibold">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    Next
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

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
