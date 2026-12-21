"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle, Send } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { createSupportTicket } from "@/lib/api-client";
import { normalizeUserRole } from "@/lib/role-routes";

type ContactField = "name" | "email" | "subject" | "message";
type ContactValues = Record<ContactField, string>;
type ContactErrors = Partial<Record<ContactField, string>>;

const INITIAL_VALUES: ContactValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function createRequestId(): string {
  const randomUuid = globalThis.crypto?.randomUUID?.();
  if (randomUuid) {
    return randomUuid;
  }

  const bytes = new Uint8Array(16);
  globalThis.crypto?.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function validate(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Enter your full name.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (values.subject.trim().length < 3) {
    errors.subject = "Enter a subject with at least 3 characters.";
  }

  if (values.message.trim().length < 10) {
    errors.message = "Describe your request in at least 10 characters.";
  }

  return errors;
}

export function ContactForm() {
  const { data: session, isPending } = authClient.useSession();
  const [values, setValues] = useState<ContactValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "login-required" | "admin" | "success" | "error"
  >("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const submittingRef = useRef(false);
  const requestIdRef = useRef<string | null>(null);
  const submissionFingerprintRef = useRef<string | null>(null);

  function updateField(field: ContactField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus("idle");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    const nextErrors = validate(values);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus("idle");
      return;
    }

    if (!session?.user) {
      setStatus("login-required");
      return;
    }

    const role = normalizeUserRole(session.user.role);
    if (role === "ADMIN") {
      setStatus("admin");
      return;
    }

    const fingerprint = `${values.subject.trim()}\u0000${values.message.trim()}`;
    if (submissionFingerprintRef.current !== fingerprint) {
      submissionFingerprintRef.current = fingerprint;
      requestIdRef.current = createRequestId();
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setStatus("idle");

    try {
      await createSupportTicket({
        subject: values.subject,
        message: values.message,
        requestId: requestIdRef.current ?? "",
      });
      setValues(INITIAL_VALUES);
      setStatus("success");
      setStatusMessage(
        "Your support ticket was created successfully. You can follow it from My Support Tickets.",
      );
      requestIdRef.current = null;
      submissionFingerprintRef.current = null;
    } catch (error) {
      setStatus("error");
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "The support ticket could not be created. Please try again.",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border-border bg-card rounded-3xl border p-5 shadow-sm sm:p-7"
    >
      <div>
        <p className="text-primary text-xs font-semibold uppercase tracking-wider">
          Support ticket
        </p>
        <h2 className="text-primary mt-2 text-2xl font-bold">
          Tell us how we can help
        </h2>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          Submit a support request for your CareNest account. Patient and
          doctor accounts can follow the conversation from their dashboard.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-primary">
          Name
          <input
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            autoComplete="name"
            className="border-border bg-background mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          {errors.name ? (
            <span
              id="contact-name-error"
              className="mt-1.5 block text-xs text-destructive"
            >
              {errors.name}
            </span>
          ) : null}
        </label>

        <label className="block text-sm font-medium text-primary">
          Email
          <input
            value={values.email}
            onChange={(event) => updateField("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            type="email"
            autoComplete="email"
            className="border-border bg-background mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          {errors.email ? (
            <span
              id="contact-email-error"
              className="mt-1.5 block text-xs text-destructive"
            >
              {errors.email}
            </span>
          ) : null}
        </label>
      </div>

      <label className="mt-4 block text-sm font-medium text-primary">
        Subject
        <input
          value={values.subject}
          onChange={(event) => updateField("subject", event.target.value)}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={
            errors.subject ? "contact-subject-error" : undefined
          }
          className="border-border bg-background mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        {errors.subject ? (
          <span
            id="contact-subject-error"
            className="mt-1.5 block text-xs text-destructive"
          >
            {errors.subject}
          </span>
        ) : null}
      </label>

      <label className="mt-4 block text-sm font-medium text-primary">
        Message
        <textarea
          value={values.message}
          onChange={(event) => updateField("message", event.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message ? "contact-message-error" : undefined
          }
          rows={5}
          maxLength={1500}
          className="border-border bg-background mt-2 w-full resize-y rounded-xl border px-3 py-3 text-sm leading-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        {errors.message ? (
          <span
            id="contact-message-error"
            className="mt-1.5 block text-xs text-destructive"
          >
            {errors.message}
          </span>
        ) : null}
      </label>

      {status === "login-required" ? (
        <div
          role="alert"
          className="bg-secondary text-primary mt-4 rounded-xl p-3 text-sm"
        >
          Please log in as a patient or doctor to submit a support ticket.{" "}
          <Link href="/login" className="font-semibold underline">
            Login
          </Link>
        </div>
      ) : status === "admin" ? (
        <div
          role="alert"
          className="bg-secondary text-primary mt-4 rounded-xl p-3 text-sm"
        >
          Administrator accounts cannot submit normal user support tickets.
        </div>
      ) : status === "success" || status === "error" ? (
        <div
          role="alert"
          className={
            status === "success"
              ? "bg-secondary text-primary mt-4 flex gap-2 rounded-xl p-3 text-sm"
              : "bg-destructive/10 text-destructive mt-4 flex gap-2 rounded-xl p-3 text-sm"
          }
        >
          {status === "error" ? (
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : null}
          <p>{statusMessage}</p>
        </div>
      ) : null}

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting || isPending}
        className="mt-5 h-11 w-full sm:w-auto"
      >
        {isSubmitting ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <Send aria-hidden="true" />
        )}
        {isSubmitting ? "Submitting..." : "Submit support ticket"}
      </Button>
    </form>
  );
}
