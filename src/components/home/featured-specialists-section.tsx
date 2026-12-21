"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  ChevronDown,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
  Stethoscope,
} from "lucide-react";

import { DoctorBookingModal } from "@/components/doctors/doctor-booking-modal";
import { Button, buttonVariants } from "@/components/ui/button";
import { listApprovedDoctors, type PublicDoctor } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const FETCH_LIMIT = 18;
const DESKTOP_STEP = 6;
const MOBILE_STEP = 3;
const DESKTOP_QUERY = "(min-width: 640px)";

function subscribeToDesktop(callback: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribeToDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
}

function getInitials(name: string): string {
  return (
    name
      .replace(/^Dr\.?\s+/i, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "DR"
  );
}

function SpecialistAvatar({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = image?.trim() ?? "";
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;

  return (
    <div className="bg-card text-primary ring-card relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-bold shadow-md ring-2 sm:size-16 sm:rounded-2xl sm:text-lg sm:ring-4">
      {showImage ? (
        <Image
          src={imageSrc}
          alt={`${name} profile photo`}
          width={128}
          height={128}
          unoptimized
          onError={() => setFailedSrc(imageSrc)}
          className="size-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="from-primary/15 to-accent/20 flex size-full items-center justify-center bg-gradient-to-br"
        >
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}

function SpecialistCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border-border bg-card flex h-full flex-col overflow-hidden rounded-2xl border shadow-xs sm:rounded-3xl"
    >
      <div className="bg-muted/60 h-14 animate-pulse motion-reduce:animate-none sm:h-24" />
      <div className="-mt-6 flex flex-1 flex-col justify-between p-4 pt-0 sm:-mt-8 sm:p-5 sm:pt-0">
        <div>
          <div className="bg-muted ring-card size-12 animate-pulse rounded-xl ring-2 motion-reduce:animate-none sm:size-16 sm:rounded-2xl sm:ring-4" />
          <div className="mt-2 space-y-2 sm:mt-4 sm:space-y-2.5">
            <div className="bg-muted h-4 w-3/4 animate-pulse rounded motion-reduce:animate-none" />
            <div className="bg-muted h-5 w-1/3 animate-pulse rounded-full motion-reduce:animate-none" />
            <div className="bg-muted h-3.5 w-full animate-pulse rounded motion-reduce:animate-none" />
            <div className="bg-muted h-3.5 w-2/3 animate-pulse rounded motion-reduce:animate-none" />
          </div>
        </div>
        <div className="mt-3 space-y-2 sm:mt-5 sm:space-y-3">
          <div className="bg-muted h-9 w-full animate-pulse rounded-xl motion-reduce:animate-none sm:h-12" />
          <div className="bg-muted h-9 w-full animate-pulse rounded-full motion-reduce:animate-none sm:h-10" />
        </div>
      </div>
    </div>
  );
}

function FeaturedSpecialistCard({
  doctor,
  index,
  reduceMotion,
  onBook,
}: {
  doctor: PublicDoctor;
  index: number;
  reduceMotion: boolean | null;
  onBook: (doctor: PublicDoctor) => void;
}) {
  const hasRating =
    doctor.reviewCount !== undefined &&
    doctor.reviewCount > 0 &&
    doctor.averageRating != null;

  const cardMotionProps = reduceMotion
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: {
          duration: 0.4,
          ease: "easeOut" as const,
          delay: (index % 3) * 0.07,
        },
        whileHover: { y: -5 },
      };

  return (
    <motion.article
      {...cardMotionProps}
      className="group border-border bg-card hover:border-accent/50 relative flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm transition-[border-color,box-shadow] duration-300 hover:shadow-xl sm:rounded-3xl"
    >
      {/* Banner */}
      <div className="from-primary/15 via-accent/10 to-secondary relative h-14 overflow-hidden bg-gradient-to-br sm:h-24">
        <div
          aria-hidden="true"
          className="bg-accent/25 absolute -top-10 -right-10 size-32 rounded-full blur-2xl transition-transform duration-500 group-hover:scale-125"
        />
        {doctor.verified ? (
          <span
            title="Verified Specialist"
            className="bg-card/90 text-primary absolute top-2 right-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-xs backdrop-blur sm:top-3 sm:right-3 sm:px-2.5 sm:py-1 sm:text-[11px]"
          >
            <BadgeCheck
              aria-hidden="true"
              className="text-accent size-3 sm:size-3.5"
            />
            Verified
          </span>
        ) : null}
      </div>

      {/* Body */}
      <div className="-mt-6 flex flex-1 flex-col justify-between px-4 pb-4 sm:-mt-8 sm:px-5 sm:pb-5">
        <div>
          <SpecialistAvatar name={doctor.name} image={doctor.image} />

          <div className="mt-2 min-w-0 sm:mt-4">
            <h3 className="font-heading text-primary truncate text-base font-bold sm:text-lg">
              {doctor.name}
            </h3>
            <span className="bg-accent/10 text-accent mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold sm:mt-1.5 sm:px-2.5 sm:text-xs">
              {doctor.department}
            </span>

            <div className="mt-2 flex items-start gap-2 text-xs leading-5 sm:mt-3 sm:text-sm sm:leading-6">
              <Stethoscope
                aria-hidden="true"
                className="text-muted-foreground mt-1 size-3.5 shrink-0"
              />
              <p className="text-muted-foreground line-clamp-1 min-w-0 sm:line-clamp-2">
                <span className="text-foreground font-medium">
                  Qualification:{" "}
                </span>
                {doctor.specialtyTitle}
              </p>
            </div>

            <div className="text-muted-foreground mt-1 flex items-start gap-2 text-xs sm:mt-1.5 sm:text-sm">
              <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <span className="sr-only">Location: </span>
              <span className="truncate">{doctor.city}</span>
            </div>

            <div className="mt-2 text-xs sm:mt-3 sm:text-sm">
              {hasRating ? (
                <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold sm:px-3 sm:py-1">
                  <Star
                    aria-hidden="true"
                    className="size-3.5 fill-amber-400 text-amber-500"
                  />
                  {doctor.averageRating!.toFixed(1)}
                  <span className="text-muted-foreground font-normal">
                    ({doctor.reviewCount}{" "}
                    {doctor.reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </span>
              ) : (
                <span className="text-muted-foreground inline-flex items-center gap-1">
                  <Star aria-hidden="true" className="size-3.5" />
                  No reviews yet
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3 space-y-2 sm:mt-5 sm:space-y-3">
          <div className="border-border bg-secondary/50 flex items-center justify-between gap-3 rounded-xl border border-dashed px-3 py-1.5 sm:px-4 sm:py-2.5">
            <span className="text-muted-foreground text-xs font-medium">
              Consultation Fee
            </span>
            <span className="font-heading text-primary text-sm font-bold sm:text-base">
              {doctor.consultationFee.toLocaleString("en-US")} BDT
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => onBook(doctor)}
            aria-label={`Book consultation with ${doctor.name}`}
            className="h-9 w-full gap-1.5 rounded-full shadow-sm transition-shadow duration-300 group-hover:shadow-md sm:h-10"
          >
            <CalendarClock aria-hidden="true" className="size-4" />
            Book Consultation
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
            />
          </Button>
        </div>
      </div>
    </motion.article>
  );
}

export function FeaturedSpecialistsSection() {
  const reduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();
  const step = isDesktop ? DESKTOP_STEP : MOBILE_STEP;

  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [extraSteps, setExtraSteps] = useState(0);
  const [selectedDoctor, setSelectedDoctor] = useState<PublicDoctor | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeaturedSpecialists() {
      setIsLoading(true);
      setErrorMessage(null);
      setExtraSteps(0);

      try {
        const result = await listApprovedDoctors({
          sortBy: "rating",
          sortOrder: "desc",
          page: 1,
          limit: FETCH_LIMIT,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setDoctors(
          result.doctors
            .filter(
              (doctor) =>
                doctor.verified &&
                doctor.reviewCount !== undefined &&
                doctor.reviewCount > 0 &&
                doctor.averageRating != null,
            )
            .slice(0, FETCH_LIMIT),
        );
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setDoctors([]);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load featured specialists right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadFeaturedSpecialists();

    return () => controller.abort();
  }, [refreshTick]);

  const visibleCount = step * (1 + extraSteps);
  const visibleDoctors = doctors.slice(0, visibleCount);
  const remaining = doctors.length - visibleDoctors.length;
  const hasMore = remaining > 0;

  const headerMotionProps = reduceMotion
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 12 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.4 },
        transition: { duration: 0.35, ease: "easeOut" as const },
      };

  return (
    <section
      aria-labelledby="featured-specialists-heading"
      className="bg-muted/40 border-border relative overflow-hidden border-t"
    >
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="bg-primary/10 pointer-events-none absolute -top-32 -left-32 size-96 rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-accent/10 pointer-events-none absolute -right-32 -bottom-32 size-96 rounded-full blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
        <motion.div
          {...headerMotionProps}
          className="mx-auto mb-5 max-w-2xl text-center sm:mx-0 sm:mb-10 sm:text-left"
        >
          <span className="bg-card/80 text-primary border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold shadow-xs backdrop-blur sm:text-xs">
            Top-Rated Verified Doctors
          </span>
          <h2
            id="featured-specialists-heading"
            className="font-heading text-primary mt-2 text-xl font-bold tracking-tight sm:mt-3 sm:text-4xl"
          >
            Featured{" "}
            <span className="from-primary to-accent bg-gradient-to-r bg-clip-text text-transparent">
              Medical Specialists
            </span>
          </h2>
          <p className="text-muted-foreground mt-1.5 text-xs leading-5 sm:mt-3 sm:text-base sm:leading-7">
            Discover some of CareNest&apos;s highest-rated, approved and
            <br className="hidden lg:block" />
            verified specialists based on real patient reviews.
          </p>
        </motion.div>

        {isLoading ? (
          <div
            role="status"
            aria-label="Loading featured specialists"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
          >
            {Array.from({ length: step }).map((_, index) => (
              <SpecialistCardSkeleton key={index} />
            ))}
            <span className="sr-only">Loading featured specialists...</span>
          </div>
        ) : errorMessage ? (
          <div
            role="alert"
            className="border-destructive/30 bg-card mx-auto flex max-w-xl flex-col items-center rounded-3xl border p-8 text-center shadow-sm"
          >
            <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
              <AlertCircle aria-hidden="true" className="size-6" />
            </div>
            <h3 className="font-heading text-primary mt-4 text-lg font-bold">
              Could not load featured specialists
            </h3>
            <p className="text-muted-foreground mt-1.5 text-sm">
              {errorMessage}
            </p>
            <Button
              type="button"
              onClick={() => setRefreshTick((tick) => tick + 1)}
              className="mt-5 gap-2 rounded-full"
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try Again
            </Button>
          </div>
        ) : doctors.length === 0 ? (
          <div className="border-border bg-card mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-dashed p-8 text-center shadow-xs sm:p-10">
            <div className="bg-secondary text-primary flex size-12 items-center justify-center rounded-full">
              <Stethoscope aria-hidden="true" className="size-6" />
            </div>
            <h3 className="font-heading text-primary mt-4 text-lg font-bold">
              No featured specialists yet
            </h3>
            <p className="text-muted-foreground mt-1.5 text-sm leading-6">
              Approved and verified specialists will appear here once their
              profiles are available in the directory.
            </p>
            <Link
              href="/doctors"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-5 gap-1.5 rounded-full",
              )}
            >
              View All Specialists
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {visibleDoctors.map((doctor, index) => (
                <FeaturedSpecialistCard
                  key={doctor.id}
                  doctor={doctor}
                  index={index}
                  reduceMotion={reduceMotion}
                  onBook={setSelectedDoctor}
                />
              ))}
            </div>

            <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:mt-12 sm:flex-row sm:gap-3">
              {hasMore ? (
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setExtraSteps((count) => count + 1)}
                  className="group h-10 w-full gap-2 rounded-full px-8 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:h-12 sm:w-auto"
                >
                  Show More Specialists
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 transition-transform duration-300 group-hover:translate-y-0.5"
                  />
                </Button>
              ) : null}

              <Link
                href="/doctors"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "group border-border bg-card text-primary hover:bg-secondary h-10 w-full gap-2 rounded-full px-8 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:h-12 sm:w-auto",
                )}
              >
                View All Specialists
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </div>
          </>
        )}
      </div>

      {selectedDoctor ? (
        <DoctorBookingModal
          doctor={selectedDoctor}
          onClose={() => setSelectedDoctor(null)}
        />
      ) : null}
    </section>
  );
}
