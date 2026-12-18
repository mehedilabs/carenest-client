"use client";

import { useState } from "react";
import {
  FileText,
  LoaderCircle,
  Paperclip,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  uploadPrescriptionFile,
  upsertPrescription,
  type MedicalReportFile,
  type PrescriptionRecord,
} from "@/lib/api-client";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
const FILE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";

interface MedicineItem {
  name: string;
  dosage: string;
  duration: string;
  instructions: string;
}

const EMPTY_MEDICINE: MedicineItem = {
  name: "",
  dosage: "",
  duration: "",
  instructions: "",
};

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function parseExistingPrescriptionText(rawText: string | null | undefined): {
  medicines: MedicineItem[];
  notes: string;
} {
  if (!rawText || !rawText.trim()) {
    return { medicines: [{ ...EMPTY_MEDICINE }], notes: "" };
  }

  const lines = rawText.split("\n");
  const medicines: MedicineItem[] = [];
  const noteLines: string[] = [];
  let inNotes = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "Additional Instructions:") {
      inNotes = true;
      continue;
    }
    if (!inNotes && /^\d+\.\s+/.test(trimmed)) {
      const withoutNum = trimmed.replace(/^\d+\.\s+/, "");
      const parts = withoutNum.split(" | ").map((p) => p.trim());
      medicines.push({
        name: parts[0] ?? "",
        dosage: (parts[1] ?? "").replace(/^Dosage:\s*/i, ""),
        duration: (parts[2] ?? "").replace(/^Duration:\s*/i, ""),
        instructions: (parts[3] ?? "").replace(/^Instructions:\s*/i, ""),
      });
    } else if (trimmed !== "Medicines:" && trimmed.length > 0) {
      noteLines.push(line);
    }
  }

  if (medicines.length === 0) {
    return { medicines: [{ ...EMPTY_MEDICINE }], notes: rawText };
  }

  return {
    medicines,
    notes: noteLines.join("\n").trim(),
  };
}

function formatPrescriptionText(
  medicines: MedicineItem[],
  notes: string,
): string {
  const validMeds = medicines.filter((m) => m.name.trim().length > 0);
  const sections: string[] = [];

  if (validMeds.length > 0) {
    const medLines = validMeds.map((med, idx) => {
      const parts = [med.name.trim()];
      if (med.dosage.trim()) parts.push(`Dosage: ${med.dosage.trim()}`);
      if (med.duration.trim()) parts.push(`Duration: ${med.duration.trim()}`);
      if (med.instructions.trim()) {
        parts.push(`Instructions: ${med.instructions.trim()}`);
      }
      return `${idx + 1}. ${parts.join(" | ")}`;
    });
    sections.push(`Medicines:\n${medLines.join("\n")}`);
  }

  const trimmedNotes = notes.trim();
  if (trimmedNotes) {
    sections.push(
      validMeds.length > 0
        ? `Additional Instructions:\n${trimmedNotes}`
        : trimmedNotes,
    );
  }

  return sections.join("\n\n");
}

export function WritePrescriptionModal({
  appointmentId,
  patientName,
  appointmentDate,
  appointmentStartTime,
  appointmentEndTime,
  existingPrescription = null,
  onClose,
  onSaved,
}: {
  appointmentId: string;
  patientName: string;
  appointmentDate: string;
  appointmentStartTime: string;
  appointmentEndTime: string;
  existingPrescription?: PrescriptionRecord | null;
  onClose: () => void;
  onSaved: (rx: PrescriptionRecord) => void;
}) {
  const initialParsed = parseExistingPrescriptionText(
    existingPrescription?.writtenText,
  );
  const [medicines, setMedicines] = useState<MedicineItem[]>(
    initialParsed.medicines,
  );
  const [notes, setNotes] = useState(initialParsed.notes);
  const [externalUrl, setExternalUrl] = useState(
    existingPrescription?.externalUrl ?? "",
  );
  const [attachedFile, setAttachedFile] = useState<MedicalReportFile | null>(
    existingPrescription?.file ?? null,
  );
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  function updateMedicine(
    index: number,
    field: keyof MedicineItem,
    value: string,
  ) {
    setMedicines((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function addMedicineRow() {
    setMedicines((prev) => [...prev, { ...EMPTY_MEDICINE }]);
  }

  function removeMedicineRow(index: number) {
    setMedicines((prev) =>
      prev.length <= 1
        ? [{ ...EMPTY_MEDICINE }]
        : prev.filter((_, idx) => idx !== index),
    );
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Only JPG, JPEG, PNG, WebP, or PDF files are allowed.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error("Prescription file must not exceed 5 MB.");
      return;
    }

    setPendingFile(file);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;

    const incompleteMed = medicines.find(
      (m) =>
        !m.name.trim() &&
        (m.dosage.trim() || m.duration.trim() || m.instructions.trim()),
    );
    if (incompleteMed) {
      toast.error("Please enter the medicine name for all filled medicine rows.");
      return;
    }

    const formattedText = formatPrescriptionText(medicines, notes);
    const trimmedUrl = externalUrl.trim();

    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      toast.error("External link must be a valid http:// or https:// URL.");
      return;
    }

    if (!formattedText && !trimmedUrl && !attachedFile && !pendingFile) {
      toast.error(
        "Add at least one medicine, prescription instructions, a link, or an attachment.",
      );
      return;
    }

    setIsSaving(true);
    try {
      let finalFile = attachedFile;
      if (pendingFile) {
        setIsUploading(true);
        finalFile = await uploadPrescriptionFile(pendingFile);
        setAttachedFile(finalFile);
        setPendingFile(null);
        setIsUploading(false);
      }

      const saved = await upsertPrescription(appointmentId, {
        writtenText: formattedText || null,
        externalUrl: trimmedUrl || null,
        file: finalFile ?? null,
      });

      toast.success(
        existingPrescription
          ? `Prescription updated (v${saved.currentVersion}).`
          : `Prescription issued for ${patientName}.`,
      );
      onSaved(saved);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save prescription.",
      );
    } finally {
      setIsUploading(false);
      setIsSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="write-rx-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
    >
      <div className="border-border bg-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-4 shadow-xl sm:p-6">
        <div className="border-border flex items-start justify-between gap-3 border-b pb-4">
          <div className="min-w-0">
            <p className="text-accent text-xs font-semibold">
              {existingPrescription
                ? `Update Prescription (v${existingPrescription.currentVersion})`
                : "Write Prescription"}
            </p>
            <h2
              id="write-rx-modal-title"
              className="font-heading text-primary mt-0.5 truncate text-lg font-bold"
            >
              {patientName}
            </h2>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {appointmentDate} · {appointmentStartTime} – {appointmentEndTime}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close prescription form"
          >
            <X className="size-4" />
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {/* Medicines Builder */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-primary text-xs font-semibold">
                Medicines (Name, Dosage, Duration &amp; Instructions)
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addMedicineRow}
                disabled={isSaving}
                className="h-8 gap-1 text-xs"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Add Medicine
              </Button>
            </div>

            <div className="space-y-2.5">
              {medicines.map((med, idx) => (
                <div
                  key={idx}
                  className="border-border bg-muted/25 space-y-2.5 rounded-xl border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground text-[11px] font-semibold uppercase">
                      Medicine #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMedicineRow(idx)}
                      disabled={isSaving}
                      className="text-destructive inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    >
                      <Trash2 aria-hidden="true" className="size-3" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      aria-label={`Medicine ${idx + 1} name`}
                      value={med.name}
                      onChange={(e) =>
                        updateMedicine(idx, "name", e.target.value)
                      }
                      placeholder="Medicine name (e.g. Napa 500mg)"
                      disabled={isSaving}
                      className="border-border bg-background text-foreground rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <input
                      type="text"
                      aria-label={`Medicine ${idx + 1} dosage`}
                      value={med.dosage}
                      onChange={(e) =>
                        updateMedicine(idx, "dosage", e.target.value)
                      }
                      placeholder="Dosage (e.g. 1+0+1)"
                      disabled={isSaving}
                      className="border-border bg-background text-foreground rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <input
                      type="text"
                      aria-label={`Medicine ${idx + 1} duration`}
                      value={med.duration}
                      onChange={(e) =>
                        updateMedicine(idx, "duration", e.target.value)
                      }
                      placeholder="Duration (e.g. 7 days)"
                      disabled={isSaving}
                      className="border-border bg-background text-foreground rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    aria-label={`Medicine ${idx + 1} instructions`}
                    value={med.instructions}
                    onChange={(e) =>
                      updateMedicine(idx, "instructions", e.target.value)
                    }
                    placeholder="Instructions (e.g. After meal)"
                    disabled={isSaving}
                    className="border-border bg-background text-foreground w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-rx-written-text"
              className="text-primary block text-xs font-semibold"
            >
              General Advice / Clinical Instructions (Optional)
            </label>
            <textarea
              id="modal-rx-written-text"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Follow-up advice, lifestyle instructions, or diagnostic recommendations..."
              maxLength={4000}
              disabled={isSaving}
              className="border-border bg-background text-foreground mt-1.5 w-full rounded-lg border px-3 py-2 text-xs leading-relaxed focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="modal-rx-external-url"
              className="text-primary block text-xs font-semibold"
            >
              External Prescription / Document Link (Optional)
            </label>
            <input
              id="modal-rx-external-url"
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              maxLength={500}
              disabled={isSaving}
              className="border-border bg-background text-foreground mt-1.5 w-full rounded-lg border px-3 py-2 text-xs focus:outline-none sm:text-sm"
            />
          </div>

          <div className="border-border bg-muted/30 space-y-2.5 rounded-xl border p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-primary flex items-center gap-1.5 text-xs font-semibold">
                <Paperclip aria-hidden="true" className="text-accent size-4" />
                Attach Prescription PDF or Image (Optional, max 5 MB)
              </span>
              <label className="border-border bg-background text-primary hover:bg-muted inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold">
                <Upload aria-hidden="true" className="size-3.5" />
                Choose File
                <input
                  type="file"
                  accept={FILE_ACCEPT}
                  onChange={handleFileChange}
                  disabled={isSaving}
                  className="sr-only"
                />
              </label>
            </div>

            {pendingFile ? (
              <div className="border-border bg-background flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs">
                <span className="truncate font-medium">
                  New file: {pendingFile.name} (
                  {(pendingFile.size / 1024).toFixed(1)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => setPendingFile(null)}
                  disabled={isSaving}
                  className="text-destructive shrink-0 font-semibold hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : attachedFile ? (
              <div className="border-border bg-background flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs">
                <span className="flex items-center gap-1.5 truncate font-medium">
                  <FileText
                    aria-hidden="true"
                    className="text-accent size-3.5 shrink-0"
                  />
                  {attachedFile.originalName}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  disabled={isSaving}
                  className="text-destructive inline-flex shrink-0 items-center gap-1 font-semibold hover:underline"
                >
                  <Trash2 aria-hidden="true" className="size-3" />
                  Clear
                </button>
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                Accepted formats: JPG, JPEG, PNG, WebP, PDF.
              </p>
            )}
          </div>

          <div className="border-border flex flex-wrap items-center justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} className="gap-1.5">
              {isSaving ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  {isUploading ? "Uploading..." : "Saving..."}
                </>
              ) : (
                <>
                  <Save aria-hidden="true" className="size-4" />
                  {existingPrescription
                    ? "Update Prescription"
                    : "Issue Prescription"}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
