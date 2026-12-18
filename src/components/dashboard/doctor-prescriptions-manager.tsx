"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  History,
  LoaderCircle,
  Paperclip,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard, StatusBadge } from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  getPrescriptionFileSignedUrl,
  listDoctorAppointments,
  listDoctorPrescriptions,
  uploadPrescriptionFile,
  upsertPrescription,
  type DoctorPatientAppointment,
  type MedicalReportFile,
  type PrescriptionRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
const FILE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function DoctorPrescriptionsManager({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [appointments, setAppointments] = useState<DoctorPatientAppointment[]>(
    [],
  );
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedAppointmentId, setSelectedAppointmentId] = useState("");
  const [writtenText, setWrittenText] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [attachedFile, setAttachedFile] = useState<MedicalReportFile | null>(
    null,
  );
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null,
  );
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<{
    id: string;
    url: string;
    name: string;
  } | null>(null);

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!operatorVerified) {
      return;
    }

    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [aptRes, rxList] = await Promise.all([
          listDoctorAppointments({ page: 1, limit: 50 }),
          listDoctorPrescriptions(),
        ]);
        if (!cancelled) {
          setAppointments(aptRes.appointments);
          setPrescriptions(rxList);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load prescriptions right now.",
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
  }, [operatorVerified, refreshTick]);

  function handleSelectAppointment(appointmentId: string) {
    setSelectedAppointmentId(appointmentId);
    const existing = prescriptions.find(
      (rx) => rx.appointmentId === appointmentId,
    );
    setPendingFile(null);
    if (existing) {
      setWrittenText(existing.writtenText ?? "");
      setExternalUrl(existing.externalUrl ?? "");
      setAttachedFile(existing.file ?? null);
    } else {
      setWrittenText("");
      setExternalUrl("");
      setAttachedFile(null);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Unsupported file type", {
        description: "Only JPG, JPEG, PNG, WebP images and PDF files are allowed.",
      });
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      toast.error("File too large", {
        description: "Prescription file must not exceed 5 MB.",
      });
      return;
    }

    setPendingFile(file);
    setAttachedFile(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedAppointmentId || isSaving || isUploading) return;

    const trimmedText = writtenText.trim();
    const trimmedUrl = externalUrl.trim();
    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      toast.error("Invalid external link", {
        description: "Please enter a valid http:// or https:// URL.",
      });
      return;
    }
    if (!trimmedText && !trimmedUrl && !attachedFile && !pendingFile) {
      toast.error("Prescription cannot be empty", {
        description:
          "Provide written prescription text, an external link, or an uploaded file.",
      });
      return;
    }

    setIsSaving(true);
    try {
      let filePayload = attachedFile;
      if (pendingFile) {
        setIsUploading(true);
        try {
          filePayload = await uploadPrescriptionFile(pendingFile);
        } finally {
          setIsUploading(false);
        }
      }

      const saved = await upsertPrescription(selectedAppointmentId, {
        writtenText: trimmedText || null,
        externalUrl: trimmedUrl || null,
        file: filePayload,
      });
      setPendingFile(null);
      setAttachedFile(saved.file ?? null);
      toast.success(
        saved.currentVersion > 1
          ? `Prescription updated (v${saved.currentVersion})`
          : "Prescription created",
      );
      refresh();
    } catch (err) {
      toast.error("Save failed", {
        description:
          err instanceof Error ? err.message : "Unable to save prescription.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOpenFile(
    rx: PrescriptionRecord,
    action: "preview" | "download",
  ) {
    if (!rx.file || loadingFileId) return;
    setLoadingFileId(rx.id);
    try {
      const result = await getPrescriptionFileSignedUrl(rx.id);
      if (!isSafeHttpUrl(result.signedUrl)) {
        throw new Error("Invalid signed URL returned.");
      }
      if (action === "preview" && rx.file.mimeType.startsWith("image/")) {
        setPreviewUrl({
          id: rx.id,
          url: result.signedUrl,
          name: rx.file.originalName,
        });
      } else {
        window.open(result.signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      toast.error("Unable to open file", {
        description:
          err instanceof Error ? err.message : "Failed to load signed URL.",
      });
    } finally {
      setLoadingFileId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionCard
        id="prescriptions"
        title="Prescription Management"
        description="Issue or update patient prescriptions with version history"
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
                className={cn(
                  "size-3.5",
                  isLoading && "animate-spin motion-reduce:animate-none",
                )}
              />
              Refresh
            </Button>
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
                Prescription management unlocks once an administrator approves
                your specialist profile.
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Loading prescriptions...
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
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="rx-appointment-select"
                className="text-primary block text-xs font-semibold"
              >
                Select Assigned Appointment
              </label>
              <select
                id="rx-appointment-select"
                value={selectedAppointmentId}
                onChange={(e) => handleSelectAppointment(e.target.value)}
                disabled={isSaving}
                className="border-border bg-background text-foreground mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
              >
                <option value="">Choose a patient appointment...</option>
                {appointments.map((apt) => {
                  const hasRx = prescriptions.some(
                    (rx) => rx.appointmentId === apt.id,
                  );
                  return (
                    <option key={apt.id} value={apt.id}>
                      {apt.patientName} — {apt.date} {apt.startTime} ({apt.status}
                      ){hasRx ? " [Has Rx]" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedAppointmentId ? (
              <>
                <div>
                  <label
                    htmlFor="rx-written-text"
                    className="text-primary block text-xs font-semibold"
                  >
                    Written Prescription (Optional if attaching file or link)
                  </label>
                  <textarea
                    id="rx-written-text"
                    rows={5}
                    value={writtenText}
                    onChange={(e) => setWrittenText(e.target.value)}
                    placeholder="Rx: Medication name, dosage, frequency, duration, and instructions..."
                    maxLength={8000}
                    disabled={isSaving}
                    className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rx-external-url"
                      className="text-primary block text-xs font-semibold"
                    >
                      External Reference Link (Optional)
                    </label>
                    <input
                      id="rx-external-url"
                      type="url"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://..."
                      maxLength={500}
                      disabled={isSaving}
                      className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="text-primary block text-xs font-semibold">
                      Upload Prescription Image / PDF (Optional · Max 5 MB)
                    </span>
                    <div className="mt-1">
                      {pendingFile || attachedFile ? (
                        <div className="border-border bg-muted/40 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs">
                          <span className="text-primary flex min-w-0 items-center gap-1.5 truncate font-medium">
                            <Paperclip
                              aria-hidden="true"
                              className="text-accent size-3.5 shrink-0"
                            />
                            <span className="truncate">
                              {pendingFile
                                ? `${pendingFile.name} (ready to upload)`
                                : attachedFile?.originalName}
                            </span>
                          </span>
                          <button
                            type="button"
                            disabled={isSaving || isUploading}
                            onClick={() => {
                              setPendingFile(null);
                              setAttachedFile(null);
                            }}
                            aria-label="Remove prescription attachment"
                            className="text-destructive hover:bg-destructive/10 shrink-0 rounded p-1"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor="rx-file-input"
                          className={cn(
                            "border-border bg-background text-primary hover:bg-muted/50 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs font-medium",
                            (isSaving || isUploading) &&
                              "pointer-events-none opacity-60",
                          )}
                        >
                          {isUploading ? (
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
                            {isUploading
                              ? "Uploading..."
                              : "Attach JPG, PNG, WebP or PDF"}
                          </span>
                          <input
                            id="rx-file-input"
                            type="file"
                            accept={FILE_ACCEPT}
                            disabled={isSaving || isUploading}
                            onChange={handleFileChange}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={isSaving || isUploading}
                    className="w-full gap-1.5 sm:w-auto"
                  >
                    {isSaving ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <Save aria-hidden="true" className="size-4" />
                    )}
                    {prescriptions.some(
                      (rx) => rx.appointmentId === selectedAppointmentId,
                    )
                      ? "Update Prescription (New Version)"
                      : "Save Prescription"}
                  </Button>
                </div>
              </>
            ) : null}
          </form>
        )}
      </SectionCard>

      {operatorVerified && !isLoading && !loadError ? (
        <SectionCard
          title="Issued Prescriptions"
          description="View issued prescriptions and version history"
        >
          {prescriptions.length === 0 ? (
            <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
              <FileText
                aria-hidden="true"
                className="text-muted-foreground mx-auto size-8"
              />
              <p className="text-primary mt-2 text-sm font-semibold">
                No prescriptions issued yet
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Select an assigned appointment above to create a prescription.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {prescriptions.map((rx) => {
                const isHistoryOpen = expandedHistoryId === rx.id;
                return (
                  <div
                    key={rx.id}
                    className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-primary truncate text-sm font-bold">
                            {rx.patientName}
                          </p>
                          <StatusBadge
                            label={`v${rx.currentVersion}`}
                            tone="confirmed"
                          />
                        </div>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          {rx.appointmentDate} · {rx.appointmentStartTime} –{" "}
                          {rx.appointmentEndTime}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleSelectAppointment(rx.appointmentId)
                          }
                        >
                          Edit / Update
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setExpandedHistoryId(isHistoryOpen ? null : rx.id)
                          }
                          className="gap-1.5"
                        >
                          <History aria-hidden="true" className="size-3.5" />
                          History ({rx.versions.length})
                        </Button>
                      </div>
                    </div>

                    {rx.writtenText ? (
                      <p className="border-border bg-background text-foreground whitespace-pre-wrap rounded-lg border p-3 text-xs leading-relaxed">
                        {rx.writtenText}
                      </p>
                    ) : null}

                    {rx.externalUrl && isSafeHttpUrl(rx.externalUrl) ? (
                      <a
                        href={rx.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent inline-flex items-center gap-1 text-xs font-medium underline break-all"
                      >
                        {rx.externalUrl}
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    ) : null}

                    {rx.file ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {rx.file.mimeType.startsWith("image/") ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={loadingFileId === rx.id}
                            onClick={() => void handleOpenFile(rx, "preview")}
                            className="gap-1.5"
                          >
                            <FileText aria-hidden="true" className="size-3.5" />
                            Preview ({rx.file.originalName})
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loadingFileId === rx.id}
                          onClick={() => void handleOpenFile(rx, "download")}
                          className="gap-1.5"
                        >
                          <Download aria-hidden="true" className="size-3.5" />
                          Download File
                        </Button>
                      </div>
                    ) : null}

                    {previewUrl && previewUrl.id === rx.id ? (
                      <div className="border-border bg-background space-y-2 rounded-lg border p-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">
                            {previewUrl.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewUrl(null)}
                            className="text-muted-foreground underline"
                          >
                            Hide
                          </button>
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewUrl.url}
                          alt={previewUrl.name}
                          className="max-h-72 w-full rounded object-contain"
                        />
                      </div>
                    ) : null}

                    {isHistoryOpen ? (
                      <div className="border-border bg-background space-y-2 rounded-lg border p-3">
                        <p className="text-primary text-xs font-bold">
                          Version History
                        </p>
                        {[...rx.versions].reverse().map((v) => (
                          <div
                            key={v.version}
                            className="border-border border-t pt-2 text-xs first:border-t-0 first:pt-0"
                          >
                            <p className="text-primary font-semibold">
                              Version {v.version} ·{" "}
                              {new Date(v.updatedAt).toLocaleString()}
                            </p>
                            {v.writtenText ? (
                              <p className="text-muted-foreground mt-0.5 whitespace-pre-wrap">
                                {v.writtenText}
                              </p>
                            ) : null}
                            {v.file ? (
                              <p className="text-muted-foreground mt-0.5">
                                Attachment: {v.file.originalName}
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      ) : null}
    </div>
  );
}
