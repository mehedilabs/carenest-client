"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle, Send } from "lucide-react";

import { Button } from "@/components/ui/button";

type ContactField = "name" | "email" | "subject" | "message";
type ContactValues = Record<ContactField, string>;
type ContactErrors = Partial<Record<ContactField, string>>;

const INITIAL_VALUES: ContactValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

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
  const [values, setValues] = useState<ContactValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "unavailable"
  >("idle");

  function updateField(field: ContactField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus("idle");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(values);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus("idle");
      return;
    }

    setIsSubmitting(true);
    setStatus("idle");

    queueMicrotask(() => {
      setIsSubmitting(false);
      setStatus("unavailable");
    });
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
          This form validates support requests locally. A CareNest backend
          integration is still required before a ticket can be submitted or
          stored.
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

      {status === "unavailable" ? (
        <div
          role="alert"
          className="bg-destructive/10 text-destructive mt-4 flex gap-2 rounded-xl p-3 text-sm"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            Your request was validated but was not submitted. CareNest support
            ticket integration is not available yet.
          </p>
        </div>
      ) : null}

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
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
        {isSubmitting ? "Validating..." : "Submit support ticket"}
      </Button>
    </form>
  );
}
