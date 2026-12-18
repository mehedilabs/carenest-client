"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { SectionCard, StatusBadge } from "@/components/dashboard/dashboard-ui";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  getPrescriptionFileSignedUrl,
  listDoctorPrescriptions,
  type PrescriptionRecord,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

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
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(operatorVerified);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [viewingPrescription, setViewingPrescription] =
    useState<PrescriptionRecord | null>(null);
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
        const rxList = await listDoctorPrescriptions();
        if (!cancelled) {
          setPrescriptions(rxList);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load issued prescriptions right now.",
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

  async function handleOpenFile(
    rx: PrescriptionRecord,
    mode: "preview" | "download",
  ) {
    if (!rx.file) return;
    setLoadingFileId(rx.id);
    try {
      const result = await getPrescriptionFileSignedUrl(rx.id);
      if (mode === "preview" && rx.file.mimeType.startsWith("image/")) {
        setPreviewUrl({
          id: rx.id,
          url: result.signedUrl,
          name: rx.file.originalName,
        });
      } else {
        window.open(result.signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to open prescription attachment.",
      );
    } finally {
      setLoadingFileId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionCard
        id="prescriptions"
        title="Issued Prescriptions"
        description="Read-only record of prescriptions issued after completed appointments"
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
                Issued prescriptions unlock once an administrator approves your
                specialist profile.
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Loading issued prescriptions...
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
          >
            <div className="text-destructive flex items-start gap-2 text-xs sm:text-sm">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="border-border bg-muted/20 rounded-xl border border-dashed p-8 text-center">
            <FileText
              aria-hidden="true"
              className="text-muted-foreground mx-auto size-8"
            />
            <p className="text-primary mt-2 text-sm font-semibold">
              No prescriptions issued yet
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Complete a patient&apos;s appointment in Appointments or Patient
              Queue, then click Write Prescription.
            </p>
            <Link
              href="/dashboard/operator?section=appointments"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-4",
              )}
            >
              Open Appointments
            </Link>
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
                        Appointment Date: {rx.appointmentDate} ·{" "}
                        {rx.appointmentStartTime} – {rx.appointmentEndTime}
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-[11px]">
                        Prescription Date:{" "}
                        {new Date(rx.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setViewingPrescription(rx)}
                        className="gap-1.5"
                      >
                        <Eye aria-hidden="true" className="size-3.5" />
                        View Full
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

      {viewingPrescription ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="view-rx-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
        >
          <div className="border-border bg-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border p-4 shadow-xl sm:p-6">
            <div className="border-border flex items-start justify-between gap-3 border-b pb-4">
              <div className="min-w-0">
                <p className="text-accent text-xs font-semibold">
                  Issued Prescription (v{viewingPrescription.currentVersion})
                </p>
                <h2
                  id="view-rx-modal-title"
                  className="font-heading text-primary mt-0.5 truncate text-lg font-bold"
                >
                  {viewingPrescription.patientName}
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Appointment: {viewingPrescription.appointmentDate} ·{" "}
                  {viewingPrescription.appointmentStartTime} –{" "}
                  {viewingPrescription.appointmentEndTime}
                </p>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Issued:{" "}
                  {new Date(viewingPrescription.createdAt).toLocaleString()}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setViewingPrescription(null)}
                aria-label="Close prescription details"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="mt-4 space-y-4">
              {viewingPrescription.writtenText ? (
                <div className="border-border bg-muted/30 rounded-xl border p-4">
                  <p className="text-primary mb-1.5 text-xs font-semibold">
                    Prescription Details
                  </p>
                  <p className="text-foreground whitespace-pre-wrap text-xs leading-relaxed sm:text-sm">
                    {viewingPrescription.writtenText}
                  </p>
                </div>
              ) : null}

              {viewingPrescription.externalUrl &&
              isSafeHttpUrl(viewingPrescription.externalUrl) ? (
                <div className="border-border bg-muted/30 rounded-xl border p-3.5 text-xs">
                  <p className="text-primary font-semibold">External Link</p>
                  <a
                    href={viewingPrescription.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent mt-1 inline-flex items-center gap-1 underline break-all"
                  >
                    {viewingPrescription.externalUrl}
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                </div>
              ) : null}

              {viewingPrescription.file ? (
                <div className="border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-xs">
                  <span className="font-medium">
                    Attachment: {viewingPrescription.file.originalName}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={loadingFileId === viewingPrescription.id}
                    onClick={() =>
                      void handleOpenFile(viewingPrescription, "download")
                    }
                    className="gap-1.5"
                  >
                    <Download aria-hidden="true" className="size-3.5" />
                    Open / Download
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="border-border mt-5 flex justify-end border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setViewingPrescription(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
