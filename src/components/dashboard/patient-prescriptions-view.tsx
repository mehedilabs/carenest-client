"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  History,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard, StatusBadge } from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  getPrescriptionFileSignedUrl,
  listPatientPrescriptions,
  type PrescriptionRecord,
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

export function PatientPrescriptionsView() {
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null,
  );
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
        const items = await listPatientPrescriptions();
        if (!cancelled) setPrescriptions(items);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load your prescriptions.",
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
      toast.error("Unable to open prescription file", {
        description:
          err instanceof Error ? err.message : "Failed to load signed URL.",
      });
    } finally {
      setLoadingFileId(null);
    }
  }

  function handleDownloadWrittenPdf(rx: PrescriptionRecord) {
    if (!rx.writtenText) return;
    downloadClinicalPdf({
      title: `Prescription (Version ${rx.currentVersion})`,
      subtitle: `Issued ${new Date(rx.updatedAt).toLocaleDateString()}`,
      doctorName: rx.doctorName,
      patientName: rx.patientName,
      appointmentDate: rx.appointmentDate,
      appointmentTime: `${rx.appointmentStartTime} - ${rx.appointmentEndTime}`,
      bodyText: rx.writtenText,
      footerNote:
        "Generated from your CareNest digital prescription record.",
      filename: `carenest-prescription-${rx.appointmentDate}-v${rx.currentVersion}.pdf`,
    });
    toast.success("Prescription PDF downloaded");
  }

  return (
    <SectionCard
      id="prescriptions"
      title="Prescriptions"
      description="View written prescriptions and download original or generated PDFs"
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
      ) : prescriptions.length === 0 ? (
        <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
          <FileText
            aria-hidden="true"
            className="text-muted-foreground mx-auto size-8"
          />
          <p className="text-primary mt-2 text-sm font-semibold">
            No prescriptions yet
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Prescriptions issued by your doctors after consultations will appear
            here.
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
                        {rx.doctorName}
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
                  {rx.versions.length > 1 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setExpandedHistoryId(isHistoryOpen ? null : rx.id)
                      }
                      className="w-full gap-1.5 sm:w-auto"
                    >
                      <History aria-hidden="true" className="size-3.5" />
                      History ({rx.versions.length})
                    </Button>
                  ) : null}
                </div>

                {rx.writtenText ? (
                  <p className="border-border bg-background text-foreground whitespace-pre-wrap rounded-lg border p-3 text-xs leading-relaxed sm:text-sm">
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

                <div className="flex flex-wrap items-center gap-2">
                  {rx.writtenText ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleDownloadWrittenPdf(rx)}
                      className="w-full gap-1.5 sm:w-auto"
                    >
                      <Download aria-hidden="true" className="size-3.5" />
                      Download Written PDF
                    </Button>
                  ) : null}

                  {rx.file?.mimeType.startsWith("image/") ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={loadingFileId === rx.id}
                      onClick={() => void handleOpenFile(rx, "preview")}
                      className="w-full gap-1.5 sm:w-auto"
                    >
                      <FileText aria-hidden="true" className="size-3.5" />
                      Preview Image
                    </Button>
                  ) : null}

                  {rx.file ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={loadingFileId === rx.id}
                      onClick={() => void handleOpenFile(rx, "download")}
                      className="w-full gap-1.5 sm:w-auto"
                    >
                      <Download aria-hidden="true" className="size-3.5" />
                      {rx.file.mimeType === "application/pdf"
                        ? "Open / Download Uploaded PDF"
                        : "Download Uploaded File"}
                    </Button>
                  ) : null}
                </div>

                {previewUrl && previewUrl.id === rx.id ? (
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

                {isHistoryOpen ? (
                  <div className="border-border bg-background space-y-2 rounded-lg border p-3">
                    <p className="text-primary text-xs font-bold">
                      Prescription Version History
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
  );
}
