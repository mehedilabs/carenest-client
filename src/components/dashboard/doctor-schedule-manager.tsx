"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CalendarPlus,
  Clock,
  Edit3,
  LoaderCircle,
  Lock,
  MapPin,
  RefreshCw,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard, StatusBadge } from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  createDoctorSlot,
  deleteDoctorSlot,
  listMySlots,
  updateDoctorSlot,
  type DoctorSlot,
  type SlotMode,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface SlotFormValues {
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: string;
  mode: SlotMode;
}

type SlotFieldErrors = Partial<Record<keyof SlotFormValues, string>>;

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getInitialFormValues(slot?: DoctorSlot | null): SlotFormValues {
  if (slot) {
    return {
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      consultationFee: String(slot.consultationFee),
      mode: slot.mode,
    };
  }

  return {
    date: getTodayDateString(),
    startTime: "10:00",
    endTime: "10:30",
    consultationFee: "1000",
    mode: "ONLINE",
  };
}

function validateSlotForm(values: SlotFormValues): {
  fieldErrors: SlotFieldErrors;
  parsedFee: number;
} {
  const fieldErrors: SlotFieldErrors = {};
  const today = getTodayDateString();

  if (!values.date) {
    fieldErrors.date = "Select a consultation date.";
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) {
    fieldErrors.date = "Enter a valid date (YYYY-MM-DD).";
  } else if (values.date < today) {
    fieldErrors.date = "Slot date cannot be in the past.";
  }

  if (!values.startTime) {
    fieldErrors.startTime = "Select a start time.";
  }

  if (!values.endTime) {
    fieldErrors.endTime = "Select an end time.";
  } else if (values.startTime && values.endTime <= values.startTime) {
    fieldErrors.endTime = "End time must be later than start time.";
  }

  const parsedFee = Number(values.consultationFee);
  if (!values.consultationFee.trim()) {
    fieldErrors.consultationFee = "Enter a consultation fee.";
  } else if (!Number.isFinite(parsedFee) || parsedFee <= 0) {
    fieldErrors.consultationFee = "Consultation fee must be greater than 0.";
  } else if (parsedFee > 1_000_000) {
    fieldErrors.consultationFee = "Consultation fee exceeds maximum limit.";
  }

  if (values.mode !== "IN_PERSON" && values.mode !== "ONLINE") {
    fieldErrors.mode = "Select In-Person or Online.";
  }

  return { fieldErrors, parsedFee };
}

function formatReadableDate(dateStr: string): string {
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

function formatApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please log in again.";
    }
    if (error.status === 403) {
      return error.message || "Only approved, verified doctors can manage slots.";
    }
    return error.message;
  }

  return error instanceof Error ? error.message : fallback;
}

function SlotRow({
  slot,
  onEdit,
  onDelete,
}: {
  slot: DoctorSlot;
  onEdit: (slot: DoctorSlot) => void;
  onDelete: (slot: DoctorSlot) => void;
}) {
  return (
    <div className="border-border bg-muted/40 flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-primary text-sm font-bold">
            {formatReadableDate(slot.date)}
          </p>
          <StatusBadge
            label={slot.isBooked ? "Booked" : "Available"}
            tone={slot.isBooked ? "confirmed" : "completed"}
          />
          <span className="bg-secondary text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
            {slot.mode === "ONLINE" ? (
              <Video aria-hidden="true" className="text-accent size-3" />
            ) : (
              <MapPin aria-hidden="true" className="text-accent size-3" />
            )}
            {slot.mode === "ONLINE" ? "Online" : "In-Person"}
          </span>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1">
            <Clock aria-hidden="true" className="size-3.5" />
            {slot.startTime} – {slot.endTime}
          </span>
          <span className="text-primary font-semibold">
            {slot.consultationFee.toLocaleString("en-US")} BDT
          </span>
          {slot.clinicAffiliation ? (
            <span className="truncate">{slot.clinicAffiliation}</span>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={slot.isBooked}
          onClick={() => onEdit(slot)}
          title={
            slot.isBooked
              ? "Booked slots cannot be modified"
              : "Edit consultation slot"
          }
          className="flex-1 gap-1.5 sm:flex-initial"
        >
          <Edit3 aria-hidden="true" className="size-3.5" />
          Edit
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onDelete(slot)}
          className="border-destructive/30 text-destructive hover:bg-destructive/10 flex-1 gap-1.5 sm:flex-initial"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
          Delete
        </Button>
      </div>
    </div>
  );
}

export function DoctorScheduleManager({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<DoctorSlot | null>(null);
  const [formValues, setFormValues] = useState<SlotFormValues>(() =>
    getInitialFormValues(),
  );
  const [fieldErrors, setFieldErrors] = useState<SlotFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [slotToDelete, setSlotToDelete] = useState<DoctorSlot | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const refreshSlots = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!operatorVerified) {
      return;
    }

    let cancelled = false;

    async function fetchSlots() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const items = await listMySlots();
        if (!cancelled) {
          setSlots(items);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            formatApiErrorMessage(
              error,
              "Unable to load your consultation slots.",
            ),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchSlots();

    return () => {
      cancelled = true;
    };
  }, [operatorVerified, refreshTick]);

  const { upcomingSlots, pastSlots } = useMemo(() => {
    const today = getTodayDateString();
    const upcoming: DoctorSlot[] = [];
    const past: DoctorSlot[] = [];

    for (const slot of slots) {
      if (slot.date >= today) {
        upcoming.push(slot);
      } else {
        past.push(slot);
      }
    }

    return { upcomingSlots: upcoming, pastSlots: past };
  }, [slots]);

  function openCreateModal() {
    setEditingSlot(null);
    setFormValues(getInitialFormValues());
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditModal(slot: DoctorSlot) {
    setEditingSlot(slot);
    setFormValues(getInitialFormValues(slot));
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  }

  function closeFormModal() {
    if (isSubmitting) {
      return;
    }
    setIsFormOpen(false);
    setEditingSlot(null);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError(null);
    const { fieldErrors: validationErrors, parsedFee } =
      validateSlotForm(formValues);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    const payload = {
      date: formValues.date,
      startTime: formValues.startTime,
      endTime: formValues.endTime,
      consultationFee: parsedFee,
      mode: formValues.mode,
    };

    try {
      if (editingSlot) {
        await updateDoctorSlot(editingSlot.id, payload);
        toast.success("Consultation slot updated", {
          description: `${payload.date} · ${payload.startTime} – ${payload.endTime}`,
        });
      } else {
        await createDoctorSlot(payload);
        toast.success("Consultation slot created", {
          description: `${payload.date} · ${payload.startTime} – ${payload.endTime}`,
        });
      }

      setIsFormOpen(false);
      setEditingSlot(null);
      refreshSlots();
    } catch (error) {
      const message = formatApiErrorMessage(
        error,
        "Unable to save consultation slot.",
      );
      setFormError(message);
      toast.error(editingSlot ? "Update failed" : "Creation failed", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!slotToDelete || isDeleting) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteDoctorSlot(slotToDelete.id);
      toast.success("Consultation slot deleted", {
        description: `${slotToDelete.date} · ${slotToDelete.startTime} – ${slotToDelete.endTime}`,
      });
      setSlotToDelete(null);
      refreshSlots();
    } catch (error) {
      const message = formatApiErrorMessage(
        error,
        "Unable to delete consultation slot.",
      );
      toast.error("Deletion failed", { description: message });
      if (error instanceof ApiError && error.status === 409) {
        setSlotToDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  }

  if (!operatorVerified) {
    return (
      <SectionCard
        id="schedule"
        title="Schedule Management"
        description="Manage your consultation availability and slots"
      >
        <div className="border-amber-300 bg-amber-50/70 flex items-start gap-3 rounded-xl border p-4 text-amber-950">
          <Lock
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-amber-700"
          />
          <div>
            <p className="text-sm font-bold">
              Approval Required to Publish Consultation Slots
            </p>
            <p className="mt-1 text-xs leading-5 text-amber-900 sm:text-sm">
              Your doctor account is currently pending administrator
              verification. Once your credentials are approved, you will be able
              to create, edit, and manage consultation slots here.
            </p>
          </div>
        </div>
      </SectionCard>
    );
  }

  return (
    <>
      <SectionCard
        id="schedule"
        title="Schedule Management"
        description="Create and manage your consultation time slots"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refreshSlots}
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
            <Button
              type="button"
              size="sm"
              onClick={openCreateModal}
              className="gap-1.5"
            >
              <CalendarPlus aria-hidden="true" className="size-3.5" />
              Add Slot
            </Button>
          </div>
        }
      >
        {isLoading ? (
          <div
            role="status"
            aria-label="Loading consultation slots"
            className="space-y-3"
          >
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="border-border bg-muted/40 h-20 animate-pulse rounded-xl border"
              />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5 text-sm text-destructive">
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
              onClick={refreshSlots}
            >
              Retry
            </Button>
          </div>
        ) : slots.length === 0 ? (
          <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
            <CalendarClock
              aria-hidden="true"
              className="text-muted-foreground mx-auto size-8"
            />
            <p className="text-primary mt-2 text-sm font-semibold">
              No consultation slots yet
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Publish your first consultation slot so patients can see your
              availability.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={openCreateModal}
              className="mt-4 gap-1.5"
            >
              <CalendarPlus aria-hidden="true" className="size-3.5" />
              Create First Slot
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="text-primary mb-3 text-xs font-bold tracking-wider uppercase">
                Upcoming Slots ({upcomingSlots.length})
              </h3>
              {upcomingSlots.length === 0 ? (
                <p className="text-muted-foreground text-xs">
                  No upcoming consultation slots scheduled.
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingSlots.map((slot) => (
                    <SlotRow
                      key={slot.id}
                      slot={slot}
                      onEdit={openEditModal}
                      onDelete={setSlotToDelete}
                    />
                  ))}
                </div>
              )}
            </div>

            {pastSlots.length > 0 ? (
              <div>
                <h3 className="text-muted-foreground mb-3 text-xs font-bold tracking-wider uppercase">
                  Past Slots ({pastSlots.length})
                </h3>
                <div className="space-y-3 opacity-85">
                  {pastSlots.map((slot) => (
                    <SlotRow
                      key={slot.id}
                      slot={slot}
                      onEdit={openEditModal}
                      onDelete={setSlotToDelete}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </SectionCard>

      {/* Create / Edit Slot Modal */}
      {isFormOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="slot-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={closeFormModal}
            className="bg-primary/40 fixed inset-0 backdrop-blur-xs"
          />
          <div className="border-border bg-card relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-6">
            <div className="border-border flex items-start justify-between gap-3 border-b pb-3.5">
              <div>
                <h2
                  id="slot-modal-title"
                  className="font-heading text-primary text-lg font-bold"
                >
                  {editingSlot ? "Edit Consultation Slot" : "Create Consultation Slot"}
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Set the date, time window, fee, and consultation mode.
                </p>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                disabled={isSubmitting}
                aria-label="Close slot form"
                className="text-muted-foreground hover:bg-muted hover:text-primary rounded-lg p-1.5"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} noValidate className="mt-4 space-y-4">
              {formError ? (
                <div
                  role="alert"
                  className="border-destructive/30 bg-destructive/5 flex items-start gap-2 rounded-xl border p-3 text-xs text-destructive"
                >
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="slot-date"
                  className="text-primary mb-1.5 block text-xs font-semibold"
                >
                  Date
                </label>
                <input
                  id="slot-date"
                  type="date"
                  min={getTodayDateString()}
                  value={formValues.date}
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setFormValues((prev) => ({
                      ...prev,
                      date: event.target.value,
                    }));
                    setFieldErrors((prev) => ({ ...prev, date: undefined }));
                  }}
                  className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-10 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-2"
                />
                {fieldErrors.date ? (
                  <p className="mt-1 text-xs text-destructive">
                    {fieldErrors.date}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="slot-start-time"
                    className="text-primary mb-1.5 block text-xs font-semibold"
                  >
                    Start Time
                  </label>
                  <input
                    id="slot-start-time"
                    type="time"
                    value={formValues.startTime}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setFormValues((prev) => ({
                        ...prev,
                        startTime: event.target.value,
                      }));
                      setFieldErrors((prev) => ({
                        ...prev,
                        startTime: undefined,
                        endTime: undefined,
                      }));
                    }}
                    className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-10 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-2"
                  />
                  {fieldErrors.startTime ? (
                    <p className="mt-1 text-xs text-destructive">
                      {fieldErrors.startTime}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="slot-end-time"
                    className="text-primary mb-1.5 block text-xs font-semibold"
                  >
                    End Time
                  </label>
                  <input
                    id="slot-end-time"
                    type="time"
                    value={formValues.endTime}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setFormValues((prev) => ({
                        ...prev,
                        endTime: event.target.value,
                      }));
                      setFieldErrors((prev) => ({
                        ...prev,
                        endTime: undefined,
                      }));
                    }}
                    className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-10 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-2"
                  />
                  {fieldErrors.endTime ? (
                    <p className="mt-1 text-xs text-destructive">
                      {fieldErrors.endTime}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="slot-fee"
                    className="text-primary mb-1.5 block text-xs font-semibold"
                  >
                    Consultation Fee (BDT)
                  </label>
                  <input
                    id="slot-fee"
                    type="number"
                    min={1}
                    max={1000000}
                    step="1"
                    value={formValues.consultationFee}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setFormValues((prev) => ({
                        ...prev,
                        consultationFee: event.target.value,
                      }));
                      setFieldErrors((prev) => ({
                        ...prev,
                        consultationFee: undefined,
                      }));
                    }}
                    className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-10 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-2"
                  />
                  {fieldErrors.consultationFee ? (
                    <p className="mt-1 text-xs text-destructive">
                      {fieldErrors.consultationFee}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="slot-mode"
                    className="text-primary mb-1.5 block text-xs font-semibold"
                  >
                    Consultation Mode
                  </label>
                  <select
                    id="slot-mode"
                    value={formValues.mode}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setFormValues((prev) => ({
                        ...prev,
                        mode: event.target.value as SlotMode,
                      }));
                      setFieldErrors((prev) => ({ ...prev, mode: undefined }));
                    }}
                    className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-10 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-2"
                  >
                    <option value="ONLINE">Online</option>
                    <option value="IN_PERSON">In-Person</option>
                  </select>
                  {fieldErrors.mode ? (
                    <p className="mt-1 text-xs text-destructive">
                      {fieldErrors.mode}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="border-border flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeFormModal}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="gap-1.5">
                  {isSubmitting ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin motion-reduce:animate-none"
                    />
                  ) : null}
                  {isSubmitting
                    ? editingSlot
                      ? "Saving..."
                      : "Creating..."
                    : editingSlot
                      ? "Save Changes"
                      : "Create Slot"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Confirmation Modal */}
      {slotToDelete ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-slot-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => (!isDeleting ? setSlotToDelete(null) : undefined)}
            className="bg-primary/40 fixed inset-0 backdrop-blur-xs"
          />
          <div className="border-border bg-card relative z-10 w-full max-w-md rounded-2xl border p-5 shadow-2xl sm:p-6">
            <h2
              id="delete-slot-title"
              className="font-heading text-primary text-lg font-bold"
            >
              Delete Consultation Slot?
            </h2>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              Are you sure you want to delete the slot on{" "}
              <span className="text-primary font-semibold">
                {formatReadableDate(slotToDelete.date)}
              </span>{" "}
              from{" "}
              <span className="text-primary font-semibold">
                {slotToDelete.startTime} – {slotToDelete.endTime}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={() => setSlotToDelete(null)}
              >
                Keep Slot
              </Button>
              <Button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="bg-destructive text-white hover:bg-destructive/90 gap-1.5"
              >
                {isDeleting ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <Trash2 aria-hidden="true" className="size-4" />
                )}
                {isDeleting ? "Deleting..." : "Delete Slot"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
