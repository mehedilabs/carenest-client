"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  FileText,
  LoaderCircle,
  NotebookPen,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard } from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  getConsultationNoteFileSignedUrl,
  listPatientConsultationNotes,
  type ConsultationNoteRecord,
} from "@/lib/api-client";
import { downloadClinicalPdf } from "@/lib/clinical-pdf";
import { cn } from "@/lib/utils";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function PatientNotesView() {
  const [notes, setNotes] = useState<ConsultationNoteRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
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
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(null);
      try {
        const items = await listPatientConsultationNotes();
        if (!cancelled) setNotes(items);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load your consultation notes.",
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
  }, [refreshTick]);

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
      toast.error("Unable to open consultation note file", {
        description:
          err instanceof Error ? err.message : "Failed to load signed URL.",
      });
    } finally {
      setLoadingFileId(null);
    }
  }

  function handleDownloadWrittenPdf(note: ConsultationNoteRecord) {
    if (!note.writtenText) return;
    downloadClinicalPdf({
      title: "Consultation Notes",
      subtitle: `Recorded ${new Date(note.updatedAt).toLocaleDateString()}`,
      doctorName: note.doctorName,
      patientName: note.patientName,
      appointmentDate: note.appointmentDate,
      appointmentTime: `${note.appointmentStartTime} - ${note.appointmentEndTime}`,
      bodyText: note.writtenText,
      footerNote: "Generated from your CareNest consultation notes record.",
      filename: `carenest-consultation-notes-${note.appointmentDate}.pdf`,
    });
    toast.success("Consultation notes PDF downloaded");
  }

  return (
    <SectionCard
      id="notes"
      title="Consultation Notes"
      description="Read clinical consultation notes and download PDFs or attachments"
      action={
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
      }
    >
      {isLoading ? (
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
      ) : notes.length === 0 ? (
        <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
          <NotebookPen
            aria-hidden="true"
            className="text-muted-foreground mx-auto size-8"
          />
          <p className="text-primary mt-2 text-sm font-semibold">
            No consultation notes yet
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Consultation notes recorded by your doctors will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <div
              key={note.id}
              className="border-border bg-muted/40 space-y-3 rounded-xl border p-4"
            >
              <div>
                <p className="text-primary truncate text-sm font-bold">
                  {note.doctorName}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {note.appointmentDate} · {note.appointmentStartTime} –{" "}
                  {note.appointmentEndTime}
                </p>
              </div>

              {note.writtenText ? (
                <p className="border-border bg-background text-foreground whitespace-pre-wrap rounded-lg border p-3 text-xs leading-relaxed sm:text-sm">
                  {note.writtenText}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                {note.writtenText ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleDownloadWrittenPdf(note)}
                    className="w-full gap-1.5 sm:w-auto"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    Download Written PDF
                  </Button>
                ) : null}

                {note.file?.mimeType.startsWith("image/") ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={loadingFileId === note.id}
                    onClick={() => void handleOpenFile(note, "preview")}
                    className="w-full gap-1.5 sm:w-auto"
                  >
                    <FileText aria-hidden="true" className="size-3.5" />
                    Preview Image
                  </Button>
                ) : null}

                {note.file ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={loadingFileId === note.id}
                    onClick={() => void handleOpenFile(note, "download")}
                    className="w-full gap-1.5 sm:w-auto"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    {note.file.mimeType === "application/pdf"
                      ? "Open / Download Uploaded PDF"
                      : "Download Uploaded File"}
                  </Button>
                ) : null}
              </div>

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
  );
}
