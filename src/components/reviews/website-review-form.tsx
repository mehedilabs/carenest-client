"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  MessageSquareHeart,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  ApiError,
  submitWebsiteReview,
  type SubmittedWebsiteReview,
} from "@/lib/api-client";
import type { UserRole } from "@/lib/role-routes";
import { cn } from "@/lib/utils";

const MIN_MESSAGE_LENGTH = 5;
const MAX_MESSAGE_LENGTH = 1000;

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

function ReviewerAvatar({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = image?.trim() ?? "";
  const showImage = Boolean(src) && failedSrc !== src;
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U";

  return (
    <span className="bg-secondary text-primary border-border relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-sm font-bold">
      {showImage ? (
        <Image
          src={src}
          alt={name}
          width={96}
          height={96}
          unoptimized
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}

export function WebsiteReviewForm({
  user,
}: {
  user: {
    name: string;
    image: string | null;
    role: UserRole;
  };
}) {
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] =
    useState<SubmittedWebsiteReview | null>(null);

  if (user.role === "ADMIN") {
    return (
      <div className="border-border bg-card rounded-3xl border p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="bg-amber-100 text-amber-800 flex size-11 shrink-0 items-center justify-center rounded-2xl">
            <ShieldAlert aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-accent text-xs font-semibold tracking-wider uppercase">
              Admin Account Notice
            </p>
            <h1
              id="website-review-heading"
              className="font-heading text-primary mt-1 text-xl font-bold tracking-tight sm:text-2xl"
            >
              Admin accounts cannot submit website reviews
            </h1>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
              CareNest website reviews are reserved for patients and doctors
              sharing their platform experience. As an administrator, you can
              review, approve, deactivate, or delete submissions from the Admin
              Dashboard.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard/admin/reviews"
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                Manage Website Reviews
              </Link>
              <Link
                href="/"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const roleLabel = user.role === "OPERATOR" ? "Doctor" : "Patient";
  const displayedRating = hoveredRating ?? rating;
  const trimmedLength = message.trim().length;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmed = message.trim();
    if (trimmed.length < MIN_MESSAGE_LENGTH) {
      setMessageError(
        `Please share at least ${MIN_MESSAGE_LENGTH} characters about your CareNest experience.`,
      );
      return;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setMessageError(
        `Review message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
      );
      return;
    }

    setMessageError(null);
    setIsSubmitting(true);

    try {
      const review = await submitWebsiteReview({
        rating,
        message: trimmed,
      });

      setLastSubmitted(review);
      setMessage("");
      setRating(5);
      toast.success("Review submitted!", {
        description:
          "Thank you for your feedback. It will appear publicly after Admin approval.",
      });
    } catch (error) {
      const msg =
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Unable to submit your review right now.";
      setMessageError(msg);
      toast.error("Submission failed", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 text-xs font-medium transition-colors sm:text-sm"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to CareNest Home
        </Link>
      </div>

      <div className="border-border bg-card overflow-hidden rounded-3xl border shadow-sm">
        <div className="dash-hero-soft border-border border-b px-6 py-6 sm:px-8">
          <span className="bg-card/80 text-primary border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
            <MessageSquareHeart
              aria-hidden="true"
              className="text-accent size-3.5"
            />
            CareNest Platform Feedback
          </span>
          <h1
            id="website-review-heading"
            className="font-heading text-primary mt-3 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            Share your CareNest experience
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Tell us what you think about the{" "}
            <strong className="text-primary font-semibold">
              CareNest platform
            </strong>{" "}
            — booking flow, consultation experience, and ease of use. This form
            is for platform feedback rather than an individual doctor review.
          </p>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-6 p-6 sm:p-8"
        >
          {/* Authenticated Reviewer Snapshot */}
          <div className="border-border bg-muted/30 flex items-center gap-3.5 rounded-2xl border p-4">
            <ReviewerAvatar name={user.name} image={user.image} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-primary truncate text-sm font-bold">
                  {user.name}
                </p>
                <span className="bg-secondary text-primary inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  {roleLabel}
                </span>
              </div>
              <p className="text-muted-foreground mt-0.5 text-xs">
                Posting as your verified CareNest {roleLabel.toLowerCase()}{" "}
                profile
              </p>
            </div>
          </div>

          {lastSubmitted ? (
            <div
              role="status"
              className="border-emerald-200 bg-emerald-50/70 flex items-start gap-3 rounded-2xl border p-4 text-xs text-emerald-950 sm:text-sm"
            >
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-emerald-700"
              />
              <div>
                <p className="font-semibold">
                  Thank you! Your review is pending Admin approval.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                  Once approved by an administrator, it will appear in the
                  CareNest homepage feedback section. You can also submit
                  another review anytime below.
                </p>
              </div>
            </div>
          ) : null}

          {/* Interactive Star Rating */}
          <div>
            <span
              id="website-rating-label"
              className="text-primary block text-sm font-semibold"
            >
              Overall Platform Rating
            </span>
            <div
              role="radiogroup"
              aria-labelledby="website-rating-label"
              className="mt-2.5 flex flex-wrap items-center gap-2"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const isSelected = star <= displayedRating;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`Rate ${star} out of 5 stars (${RATING_LABELS[star]})`}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(null)}
                    disabled={isSubmitting}
                    className={cn(
                      "focus-visible:ring-ring rounded-xl border p-2 transition-all focus-visible:ring-2 focus-visible:outline-none",
                      isSelected
                        ? "border-amber-300 bg-amber-50/80 text-amber-500"
                        : "border-border bg-background text-muted-foreground hover:border-amber-200",
                    )}
                  >
                    <Star
                      aria-hidden="true"
                      className={cn(
                        "size-6 transition-transform",
                        isSelected && "fill-amber-400 scale-105",
                      )}
                    />
                  </button>
                );
              })}
              <span className="bg-secondary text-primary ml-1 rounded-full px-3 py-1 text-xs font-semibold">
                {rating} / 5 · {RATING_LABELS[rating]}
              </span>
            </div>
          </div>

          {/* Review Message */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="website-review-message"
                className="text-primary block text-sm font-semibold"
              >
                Your Review
              </label>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  trimmedLength > MAX_MESSAGE_LENGTH
                    ? "text-destructive font-semibold"
                    : "text-muted-foreground",
                )}
              >
                {trimmedLength} / {MAX_MESSAGE_LENGTH}
              </span>
            </div>
            <textarea
              id="website-review-message"
              rows={5}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (messageError) setMessageError(null);
              }}
              placeholder="Share how CareNest helped you find specialists, book appointments, or manage your care..."
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={isSubmitting}
              aria-invalid={Boolean(messageError)}
              className="border-border bg-background text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-ring/20 mt-2 w-full rounded-2xl border p-4 text-sm leading-relaxed outline-none focus-visible:ring-3 disabled:opacity-60"
            />
            {messageError ? (
              <p
                role="alert"
                className="text-destructive mt-1.5 text-xs font-medium"
              >
                {messageError}
              </p>
            ) : (
              <p className="text-muted-foreground mt-1.5 flex items-center gap-1.5 text-xs">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-accent size-3.5 shrink-0"
                />
                Reviews appear publicly on CareNest only after Admin approval.
              </p>
            )}
          </div>

          <div className="border-border flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <Sparkles aria-hidden="true" className="text-accent size-3.5" />
              Minimum {MIN_MESSAGE_LENGTH} characters required
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="w-full gap-2 rounded-xl sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                  Submitting Review...
                </>
              ) : (
                <>
                  <MessageSquareHeart aria-hidden="true" className="size-4" />
                  Submit Review
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
