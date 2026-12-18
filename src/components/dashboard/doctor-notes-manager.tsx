"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  FileText,
  LoaderCircle,
  NotebookPen,
  Paperclip,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard } from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  getConsultationNoteFileSignedUrl,
  listDoctorAppointments,
  listDoctorConsultationNotes,
  uploadConsultationNoteFile,
  upsertConsultationNote,
  type ConsultationNoteRecord,
  type DoctorPatientAppointment,
  type MedicalReportFile,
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

export function DoctorNotesManager({
  operatorVerified,
}: {
  operatorVerified: boolean;
}) {
  const [appointments, setAppointments] = useState<DoctorPatientAppointment[]>(
    [],
  );
  const [notes, setNotes] = useState<ConsultationNoteRecord[]>([]);
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedAppointmentId, setSelectedAppointmentId] = useState("");
  const [writtenText, setWrittenText] = useState("");
  const [attachedFile, setAttachedFile] = useState<MedicalReportFile | null>(
    null,
  );
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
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
    if (!operatorVerified) return;

    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [aptRes, noteList] = await Promise.all([
          listDoctorAppointments({ page: 1, limit: 50 }),
          listDoctorConsultationNotes(),
        ]);
        if (!cancelled) {
          setAppointments(aptRes.appointments);
          setNotes(noteList);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load consultation notes right now.",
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
  }, [operatorVerified, refreshTick]);

  function handleSelectAppointment(appointmentId: string) {
    setSelectedAppointmentId(appointmentId);
    const existing = notes.find((n) => n.appointmentId === appointmentId);
    setPendingFile(null);
    if (existing) {
      setWrittenText(existing.writtenText ?? "");
      setAttachedFile(existing.file ?? null);
    } else {
      setWrittenText("");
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
        description: "Consultation note file must not exceed 5 MB.",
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
    if (!trimmedText && !attachedFile && !pendingFile) {
      toast.error("Consultation notes cannot be empty", {
        description: "Provide written notes or attach an image/PDF file.",
      });
      return;
    }

    setIsSaving(true);
    try {
      let filePayload = attachedFile;
      if (pendingFile) {
        setIsUploading(true);
        try {
          filePayload = await uploadConsultationNoteFile(pendingFile);
        } finally {
          setIsUploading(false);
        }
      }

      const saved = await upsertConsultationNote(selectedAppointmentId, {
        writtenText: trimmedText || null,
        file: filePayload,
      });
      setPendingFile(null);
      setAttachedFile(saved.file ?? null);
      toast.success("Consultation note saved");
      refresh();
    } catch (err) {
      toast.error("Save failed", {
        description:
          err instanceof Error
            ? err.message
            : "Unable to save consultation note.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOpenFile(
    note: ConsultationNoteRecord,
    action: "preview" | "download",
  ) {
    if (!note.file || loadingFileId) return;
    setLoadingFileId(note.id);
    try {
      const result = await getConsultationNoteFileSignedUrl(note.id);
      if (!isSafeHttpUrl(result.signedUrl)) {
        throw new Error("Invalid signed URL returned.");
      }
      if (action === "preview" && note.file.mimeType.startsWith("image/")) {
        setPreviewUrl({
          id: note.id,
          url: result.signedUrl,
          name: note.file.originalName,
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
        id="notes"
        title="Consultation Notes"
        description="Record and update clinical consultation notes separately from prescriptions"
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
                Consultation notes unlock once an administrator approves your
                specialist profile.
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Loading consultation notes...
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
                htmlFor="note-appointment-select"
                className="text-primary block text-xs font-semibold"
              >
                Select Assigned Appointment
              </label>
              <select
                id="note-appointment-select"
                value={selectedAppointmentId}
                onChange={(e) => handleSelectAppointment(e.target.value)}
                disabled={isSaving}
                className="border-border bg-background text-foreground mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
              >
                <option value="">Choose a patient appointment...</option>
                {appointments.map((apt) => {
                  const hasNote = notes.some((n) => n.appointmentId === apt.id);
                  return (
                    <option key={apt.id} value={apt.id}>
                      {apt.patientName} — {apt.date} {apt.startTime} ({apt.status}
                      ){hasNote ? " [Has Notes]" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedAppointmentId ? (
              <>
                <div>
                  <label
                    htmlFor="note-written-text"
                    className="text-primary block text-xs font-semibold"
                  >
                    Written Consultation Notes (Optional if attaching file)
                  </label>
                  <textarea
                    id="note-written-text"
                    rows={5}
                    value={writtenText}
                    onChange={(e) => setWrittenText(e.target.value)}
                    placeholder="Clinical observations, assessment, vitals, and follow-up plan..."
                    maxLength={8000}
                    disabled={isSaving}
                    className="border-border bg-background text-foreground focus:border-primary mt-1 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <span className="text-primary block text-xs font-semibold">
                    Upload Consultation Note Image / PDF (Optional · Max 5 MB)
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
                          aria-label="Remove consultation note attachment"
                          className="text-destructive hover:bg-destructive/10 shrink-0 rounded p-1"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="note-file-input"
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
                          id="note-file-input"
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
                    {notes.some((n) => n.appointmentId === selectedAppointmentId)
                      ? "Update Consultation Notes"
                      : "Save Consultation Notes"}
                  </Button>
                </div>
              </>
            ) : null}
          </form>
        )}
      </SectionCard>

      {operatorVerified && !isLoading && !loadError ? (
        <SectionCard
          title="Recorded Consultation Notes"
          description="Clinical notes recorded for your patients"
        >
          {notes.length === 0 ? (
            <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
              <NotebookPen
                aria-hidden="true"
                className="text-muted-foreground mx-auto size-8"
              />
              <p className="text-primary mt-2 text-sm font-semibold">
                No consultation notes recorded yet
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Select an assigned appointment above to add consultation notes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-primary truncate text-sm font-bold">
                        {note.patientName}
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {note.appointmentDate} · {note.appointmentStartTime} –{" "}
                        {note.appointmentEndTime}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSelectAppointment(note.appointmentId)}
                    >
                      Edit Notes
                    </Button>
                  </div>

                  {note.writtenText ? (
                    <p className="border-border bg-background text-foreground whitespace-pre-wrap rounded-lg border p-3 text-xs leading-relaxed">
                      {note.writtenText}
                    </p>
                  ) : null}

                  {note.file ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {note.file.mimeType.startsWith("image/") ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loadingFileId === note.id}
                          onClick={() => void handleOpenFile(note, "preview")}
                          className="gap-1.5"
                        >
                          <FileText aria-hidden="true" className="size-3.5" />
                          Preview ({note.file.originalName})
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loadingFileId === note.id}
                        onClick={() => void handleOpenFile(note, "download")}
                        className="gap-1.5"
                      >
                        <Download aria-hidden="true" className="size-3.5" />
                        Download File
                      </Button>
                    </div>
                  ) : null}

                  {previewUrl && previewUrl.id === note.id ? (
                    <div className="border-border bg-background space-y-2 rounded-lg border p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{previewUrl.name}</span>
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
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      ) : null}
    </div>
  );
}
