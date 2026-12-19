"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MessageSquareHeart,
  MessageSquareQuote,
  Quote,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Stethoscope,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  listApprovedDoctors,
  listPublicWebsiteReviews,
  type PublicWebsiteReview,
} from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { normalizeUserRole } from "@/lib/role-routes";
import { cn } from "@/lib/utils";

const RATING_HEADLINES: Record<number, string> = {
  5: "Excellent!",
  4: "Very Good!",
  3: "Good Experience",
  2: "Fair Experience",
  1: "Needs Improvement",
};

function FeedbackAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image: string | null;
  className?: string;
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
    <span
      className={cn(
        "bg-secondary text-primary relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold shadow-sm",
        className,
      )}
    >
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

function StarRow({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "sm" | "md";
}) {
  const sizeClass = size === "md" ? "size-4.5" : "size-3.5";
  return (
    <div
      aria-label={`${rating} out of 5 stars`}
      className="inline-flex items-center gap-0.5"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={cn(
            sizeClass,
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "text-white/25",
          )}
        />
      ))}
    </div>
  );
}

function TestimonialCard({
  review,
  variantIndex,
}: {
  review: PublicWebsiteReview;
  variantIndex: number;
}) {
  const roleLabel = review.reviewerRole === "OPERATOR" ? "Doctor" : "Patient";
  const formattedDate = new Date(review.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const variant = variantIndex % 3;

  // Variant 0: Overlapping Top-Center Avatar + Centered Headline & Stars
  if (variant === 0) {
    return (
      <article className="relative flex flex-col justify-between pt-7">
        <div className="bg-primary text-primary-foreground relative flex flex-1 flex-col justify-between rounded-3xl px-6 pt-11 pb-6 text-center shadow-lg">
          <div className="absolute -top-7 left-1/2 -translate-x-1/2">
            <FeedbackAvatar
              name={review.reviewerName}
              image={review.reviewerImage}
              className="ring-accent/80 size-15 ring-4"
            />
          </div>

          <div>
            <h3 className="font-heading text-lg font-bold tracking-tight text-white">
              {RATING_HEADLINES[review.rating] ?? "Verified Feedback"}
            </h3>
            <div className="mt-1.5 flex justify-center">
              <StarRow rating={review.rating} size="md" />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/90">
              &ldquo;{review.message}&rdquo;
            </p>
          </div>

          <div className="mt-6 border-t border-white/15 pt-4">
            <p className="truncate text-sm font-bold text-white">
              {review.reviewerName}
            </p>
            <p className="text-secondary mt-0.5 text-xs font-medium">
              {roleLabel} · {formattedDate}
            </p>
          </div>
        </div>
      </article>
    );
  }

  // Variant 1: Verified Ribbon + Speech-Bubble Mint Footer Pill
  if (variant === 1) {
    return (
      <article className="relative flex flex-col justify-between pt-7">
        <div className="bg-primary text-primary-foreground relative flex flex-1 flex-col justify-between rounded-3xl p-6 shadow-lg">
          <span
            aria-hidden="true"
            className="bg-accent absolute -top-3 right-6 flex size-8 items-center justify-center rounded-b-xl text-white shadow-md"
          >
            <BadgeCheck className="size-4" />
          </span>

          <div>
            <div className="flex items-center justify-between gap-2">
              <StarRow rating={review.rating} />
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/90">
                {review.rating}.0 ★
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/90">
              &ldquo;{review.message}&rdquo;
            </p>
          </div>

          <div className="bg-secondary text-primary mt-6 flex items-center gap-3 rounded-2xl p-3 shadow-sm">
            <FeedbackAvatar
              name={review.reviewerName}
              image={review.reviewerImage}
              className="ring-primary/15 size-11 ring-2"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{review.reviewerName}</p>
              <p className="text-primary/75 text-xs font-medium">
                {roleLabel} · {formattedDate}
              </p>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Variant 2: Oversized Mint Quotation Mark + Bottom Reviewer Strip
  return (
    <article className="relative flex flex-col justify-between pt-7">
      <div className="bg-primary text-primary-foreground relative flex flex-1 flex-col justify-between rounded-3xl p-6 pt-8 shadow-lg">
        <span
          aria-hidden="true"
          className="bg-secondary text-primary absolute -top-4 left-6 flex size-10 items-center justify-center rounded-2xl shadow-md"
        >
          <Quote className="size-5 fill-current" />
        </span>

        <div>
          <p className="text-sm leading-relaxed text-white/90">
            &ldquo;{review.message}&rdquo;
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <FeedbackAvatar
              name={review.reviewerName}
              image={review.reviewerImage}
              className="ring-accent/60 size-11 ring-2"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">
                {review.reviewerName}
              </p>
              <p className="text-secondary text-xs font-medium">
                {roleLabel} · {formattedDate}
              </p>
            </div>
          </div>
          <StarRow rating={review.rating} />
        </div>
      </div>
    </article>
  );
}

export function TrustFeedbackSection() {
  const prefersReducedMotion = useReducedMotion();
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();

  const [reviews, setReviews] = useState<PublicWebsiteReview[]>([]);
  const [totalReviews, setTotalReviews] = useState<number | null>(null);
  const [verifiedDoctorsCount, setVerifiedDoctorsCount] = useState<
    number | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const retry = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const [reviewsRes, doctorsRes] = await Promise.all([
          listPublicWebsiteReviews({
            page: 1,
            limit: 12,
            sortBy: "newest",
            signal: controller.signal,
          }),
          listApprovedDoctors({
            page: 1,
            limit: 1,
            signal: controller.signal,
          }).catch(() => null),
        ]);

        setReviews(reviewsRes.reviews);
        setTotalReviews(reviewsRes.pagination.total);
        if (doctorsRes) {
          setVerifiedDoctorsCount(doctorsRes.pagination.total);
        }
        setActiveIndex(0);
      } catch (err) {
        if (controller.signal.aborted) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load patient feedback right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [refreshTick]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    if (reviews.length <= 3) return reviews;
    const items: PublicWebsiteReview[] = [];
    for (let offset = 0; offset < 3; offset += 1) {
      items.push(reviews[(activeIndex + offset) % reviews.length]!);
    }
    return items;
  }, [reviews, activeIndex]);

  function handlePrev() {
    if (reviews.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + reviews.length) % reviews.length);
  }

  function handleNext() {
    if (reviews.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % reviews.length);
  }

  const user = session?.user;
  const userRole = user ? normalizeUserRole(user.role) : null;
  const isAdmin = userRole === "ADMIN";

  return (
    <section
      aria-labelledby="trust-feedback-heading"
      className="bg-muted/50 border-border relative overflow-hidden border-t"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        {/* Section Header + Write a Review CTA */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold">
              <ShieldCheck aria-hidden="true" className="text-accent size-3.5" />
              Trust Metrics &amp; Patient Feedback
            </span>
            <h2
              id="trust-feedback-heading"
              className="font-heading text-primary mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
            >
              Voices from the CareNest community
            </h2>
            <p className="text-muted-foreground mt-3 text-sm leading-7 sm:text-base">
              Real platform reviews from patients and doctors, verified and
              published after Admin moderation.
            </p>
          </div>

          <div className="shrink-0">
            {isSessionPending ? (
              <div className="bg-muted h-11 w-40 animate-pulse rounded-full" />
            ) : isAdmin ? (
              <div className="border-border bg-card flex flex-col gap-1.5 rounded-2xl border p-3.5 text-xs shadow-xs sm:max-w-xs">
                <p className="text-primary flex items-center gap-1.5 font-semibold">
                  <ShieldAlert
                    aria-hidden="true"
                    className="size-4 shrink-0 text-amber-600"
                  />
                  Admin accounts cannot submit reviews
                </p>
                <Link
                  href="/dashboard/admin/reviews"
                  className="text-accent font-semibold hover:underline"
                >
                  Open Website Reviews Moderation →
                </Link>
              </div>
            ) : (
              <Link
                href={user ? "/reviews" : "/login?redirect=/reviews"}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "gap-2 rounded-full px-6 shadow-md transition-transform hover:-translate-y-0.5",
                )}
              >
                <MessageSquareHeart aria-hidden="true" className="size-4" />
                Write a Review
              </Link>
            )}
          </div>
        </div>

        {/* Genuine Database-Backed Trust Metrics */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="border-border bg-card rounded-2xl border p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs font-medium">
                Approved Platform Reviews
              </p>
              <MessageSquareQuote
                aria-hidden="true"
                className="text-accent size-4"
              />
            </div>
            <p className="font-heading text-primary mt-2 text-2xl font-bold tabular-nums sm:text-3xl">
              {isLoading && totalReviews === null
                ? "—"
                : String(totalReviews ?? 0)}
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Published after Admin review
            </p>
          </div>

          <div className="border-border bg-card rounded-2xl border p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs font-medium">
                Platform Rating
              </p>
              <Star
                aria-hidden="true"
                className="size-4 fill-amber-400 text-amber-500"
              />
            </div>
            <p className="font-heading text-primary mt-2 text-2xl font-bold tabular-nums sm:text-3xl">
              {isLoading
                ? "—"
                : averageRating !== null
                  ? `${averageRating.toFixed(1)} / 5`
                  : "No ratings yet"}
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              {averageRating !== null
                ? `Calculated from ${reviews.length} approved ${reviews.length === 1 ? "review" : "reviews"}`
                : "Awaiting first approved review"}
            </p>
          </div>

          <div className="border-border bg-card rounded-2xl border p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs font-medium">
                Verified Specialists
              </p>
              <Stethoscope aria-hidden="true" className="text-accent size-4" />
            </div>
            <p className="font-heading text-primary mt-2 text-2xl font-bold tabular-nums sm:text-3xl">
              {isLoading && verifiedDoctorsCount === null
                ? "—"
                : verifiedDoctorsCount !== null
                  ? String(verifiedDoctorsCount)
                  : "Verified"}
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Admin-approved doctors in CareNest directory
            </p>
          </div>
        </div>

        {/* Reference-Inspired Testimonial Showcase Slider */}
        <div className="mt-10">
          {isLoading ? (
            <div
              aria-label="Loading patient feedback"
              className="grid grid-cols-1 gap-6 md:grid-cols-3"
            >
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-primary/15 h-60 animate-pulse rounded-3xl"
                />
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="border-destructive/30 bg-card flex flex-col items-start justify-between gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center"
            >
              <div className="text-destructive flex items-start gap-2.5 text-sm">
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
                onClick={retry}
                className="gap-1.5"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" />
                Try Again
              </Button>
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-primary text-primary-foreground rounded-3xl p-8 text-center shadow-lg sm:p-10">
              <MessageSquareQuote
                aria-hidden="true"
                className="text-secondary mx-auto size-9"
              />
              <h3 className="font-heading mt-3 text-xl font-bold text-white">
                Be the first to share your CareNest experience
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-white/80 sm:text-sm">
                No approved platform reviews are published yet. Verified
                patients and doctors can submit feedback anytime.
              </p>
              {!isAdmin ? (
                <Link
                  href={user ? "/reviews" : "/login?redirect=/reviews"}
                  className={cn(
                    buttonVariants({ variant: "secondary", size: "sm" }),
                    "mt-5 gap-1.5 rounded-full font-semibold",
                  )}
                >
                  <MessageSquareHeart aria-hidden="true" className="size-4" />
                  Write a Review
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="space-y-6">
              <motion.div
                key={activeIndex}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.28 }}
                className={cn(
                  "grid grid-cols-1 gap-6",
                  visibleReviews.length === 2
                    ? "md:grid-cols-2"
                    : visibleReviews.length >= 3
                      ? "md:grid-cols-3"
                      : "mx-auto max-w-lg md:grid-cols-1",
                )}
              >
                {visibleReviews.map((review, idx) => (
                  <TestimonialCard
                    key={review.id}
                    review={review}
                    variantIndex={activeIndex + idx}
                  />
                ))}
              </motion.div>

              {reviews.length > 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div
                    role="tablist"
                    aria-label="Testimonial slides"
                    className="flex items-center gap-1.5"
                  >
                    {reviews.map((review, idx) => (
                      <button
                        key={review.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeIndex}
                        aria-label={`Show feedback starting from ${review.reviewerName}`}
                        onClick={() => setActiveIndex(idx)}
                        className={cn(
                          "h-2.5 rounded-full transition-all",
                          idx === activeIndex
                            ? "bg-primary w-7"
                            : "bg-border hover:bg-muted-foreground/40 w-2.5",
                        )}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handlePrev}
                      aria-label="Previous feedback"
                      className="border-primary/20 bg-card text-primary hover:bg-secondary size-9 rounded-full"
                    >
                      <ChevronLeft aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleNext}
                      aria-label="Next feedback"
                      className="border-primary/20 bg-card text-primary hover:bg-secondary size-9 rounded-full"
                    >
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
