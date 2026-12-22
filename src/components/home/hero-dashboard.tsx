"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Headset,
  HeartPulse,
  LockKeyhole,
  MapPin,
  RefreshCw,
  Star,
  Stethoscope,
} from "lucide-react";

import { UpcomingAvailabilityPanel } from "@/components/home/upcoming-availability-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  listApprovedDoctors,
  listDoctorAvailableSlots,
  type PublicDoctor,
} from "@/lib/api-client";
import { sortDoctorsForHero } from "@/lib/hero-doctors";
import {
  groupUpcomingAvailability,
  type UpcomingDoctorAvailability,
} from "@/lib/upcoming-availability";
import { cn } from "@/lib/utils";

const DOCTOR_FETCH_LIMIT = 50;
const MAX_CAROUSEL_DOCTORS = 10;

type DashboardTabId = "doctors" | "upcoming" | "promise";

interface DashboardTab {
  id: DashboardTabId;
  label: string;
  panelId: string;
  tabId: string;
}

const DASHBOARD_TABS: DashboardTab[] = [
  {
    id: "doctors",
    label: "Live Doctors",
    tabId: "hero-tab-live-doctors",
    panelId: "hero-panel-live-doctors",
  },
  {
    id: "upcoming",
    label: "Upcoming Availability",
    tabId: "hero-tab-upcoming-availability",
    panelId: "hero-panel-upcoming-availability",
  },
  {
    id: "promise",
    label: "Our Promise",
    tabId: "hero-tab-our-promise",
    panelId: "hero-panel-our-promise",
  },
];

const PROMISES: {
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    title: "Verified Specialists",
    description:
      "Doctor profiles are reviewed and approved by CareNest administrators.",
    icon: BadgeCheck,
  },
  {
    title: "Easy Appointment Booking",
    description:
      "Reserve a real available slot for an online or in-person visit.",
    icon: CalendarClock,
  },
  {
    title: "Secure Payments",
    description:
      "Pay securely through Stripe Checkout with your slot held for five minutes.",
    icon: LockKeyhole,
  },
  {
    title: "Patient Support",
    description:
      "Reach the CareNest team through support tickets whenever you need help.",
    icon: Headset,
  },
];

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

function DoctorAvatar({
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
    <div className="bg-secondary text-primary border-border relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-base font-bold shadow-sm sm:size-20 sm:text-lg lg:size-16 lg:text-base">
      {showImage ? (
        <Image
          src={imageSrc}
          alt={`${name} profile photo`}
          width={160}
          height={160}
          unoptimized
          onError={() => setFailedSrc(imageSrc)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}

function DoctorSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border-border bg-card rounded-2xl border p-4 shadow-xs sm:p-5 lg:p-4"
    >
      <div className="flex items-start gap-3.5 lg:gap-3">
        <div className="bg-muted size-16 shrink-0 animate-pulse rounded-2xl motion-reduce:animate-none sm:size-20 lg:size-16" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="bg-muted h-4 w-3/4 animate-pulse rounded motion-reduce:animate-none" />
          <div className="bg-muted h-5 w-20 animate-pulse rounded-full motion-reduce:animate-none" />
          <div className="bg-muted h-3 w-full animate-pulse rounded motion-reduce:animate-none" />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:mt-3">
        <div className="bg-muted h-12 animate-pulse rounded-xl motion-reduce:animate-none lg:h-10" />
        <div className="bg-muted h-12 animate-pulse rounded-xl motion-reduce:animate-none lg:h-10" />
      </div>
      <div className="bg-muted mt-3 h-6 w-32 animate-pulse rounded-full motion-reduce:animate-none lg:mt-2.5" />
      <div className="bg-muted mt-3 h-11 w-full animate-pulse rounded-xl motion-reduce:animate-none lg:mt-2.5 lg:h-10" />
    </div>
  );
}

function DoctorCard({
  doctor,
  onBook,
}: {
  doctor: PublicDoctor;
  onBook: (doctor: PublicDoctor) => void;
}) {
  const hasRating =
    typeof doctor.reviewCount === "number" &&
    doctor.reviewCount > 0 &&
    typeof doctor.averageRating === "number" &&
    Number.isFinite(doctor.averageRating);
  const city = doctor.city?.trim();
  const hasFee =
    typeof doctor.consultationFee === "number" &&
    Number.isFinite(doctor.consultationFee);

  return (
    <article className="border-border bg-card relative overflow-hidden rounded-2xl border p-4 shadow-sm sm:p-5 lg:p-3.5">
      <span
        aria-hidden="true"
        className="from-accent via-accent/60 absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r to-transparent sm:h-1 lg:h-0.5"
      />

      <div className="flex items-start gap-3.5 lg:gap-3">
        <DoctorAvatar name={doctor.name} image={doctor.image} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <h3 className="font-heading text-primary truncate text-base font-bold tracking-tight sm:text-lg lg:text-base lg:leading-5">
              {doctor.name}
            </h3>
            {doctor.verified ? (
              <span
                title="Verified specialist"
                className="text-accent mt-1 inline-flex shrink-0"
              >
                <BadgeCheck aria-hidden="true" className="size-4" />
                <span className="sr-only">Verified specialist</span>
              </span>
            ) : null}
          </div>

          <span className="bg-secondary text-primary mt-1.5 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold lg:mt-1 lg:px-2">
            {doctor.department}
          </span>

          <p
            className="text-muted-foreground mt-1.5 line-clamp-1 text-xs lg:mt-1"
            title={doctor.specialtyTitle}
          >
            {doctor.specialtyTitle}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs lg:mt-2.5">
        <div className="border-border bg-muted/50 min-w-0 rounded-xl border px-3 py-2 lg:px-2.5 lg:py-1">
          <dt className="text-muted-foreground flex items-center gap-1 text-[10px] font-medium">
            <MapPin aria-hidden="true" className="size-3 shrink-0" />
            Location
          </dt>
          <dd className="text-foreground mt-0.5 truncate font-semibold">
            {city || "Not listed"}
          </dd>
        </div>
        <div className="border-border bg-muted/50 min-w-0 rounded-xl border px-3 py-2 lg:px-2.5 lg:py-1">
          <dt className="text-muted-foreground text-[10px] font-medium">
            Consultation Fee
          </dt>
          <dd className="font-heading text-primary mt-0.5 truncate text-sm font-bold">
            {hasFee
              ? `${doctor.consultationFee.toLocaleString("en-US")} BDT`
              : "Not listed"}
          </dd>
        </div>
      </dl>

      <div className="border-border mt-3 flex min-h-7 items-center border-t pt-3 lg:mt-2 lg:min-h-6 lg:pt-2">
        {hasRating ? (
          <div
            className="flex flex-wrap items-center gap-2"
            aria-label={`Rated ${doctor.averageRating!.toFixed(1)} out of 5 from ${doctor.reviewCount} ${doctor.reviewCount === 1 ? "review" : "reviews"}`}
          >
            <span className="bg-secondary text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold lg:px-2">
              <Star
                aria-hidden="true"
                className="fill-accent text-accent size-3.5"
              />
              {doctor.averageRating!.toFixed(1)}
            </span>
            <span className="text-muted-foreground text-xs">
              {doctor.reviewCount}{" "}
              {doctor.reviewCount === 1 ? "review" : "reviews"}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
            <Star aria-hidden="true" className="size-3.5" />
            No reviews yet
          </span>
        )}
      </div>

      <Button
        type="button"
        onClick={() => onBook(doctor)}
        aria-label={`Book appointment with ${doctor.name}`}
        className="mt-3 h-11 w-full gap-2 rounded-xl text-sm font-semibold shadow-sm transition-shadow duration-300 hover:shadow-md lg:mt-2 lg:h-10 lg:text-[13px]"
      >
        <CalendarClock aria-hidden="true" className="size-4" />
        Book Appointment
        <ArrowRight
          aria-hidden="true"
          className="size-3.5 transition-transform duration-300 group-hover/button:translate-x-0.5 motion-reduce:transition-none"
        />
      </Button>
    </article>
  );
}

function LiveDoctorsPanel({
  doctors,
  isLoading,
  errorMessage,
  onRetry,
  onBook,
}: {
  doctors: PublicDoctor[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onBook: (doctor: PublicDoctor) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const safeActiveIndex =
    doctors.length === 0 ? 0 : activeIndex % doctors.length;
  const activeDoctor = doctors[safeActiveIndex] ?? null;

  const showPrevious = () => {
    if (doctors.length <= 1) return;
    setDirection(-1);
    setActiveIndex(
      (current) => (current - 1 + doctors.length) % doctors.length,
    );
  };

  const showNext = () => {
    if (doctors.length <= 1) return;
    setDirection(1);
    setActiveIndex((current) => (current + 1) % doctors.length);
  };

  const showDoctorAt = (index: number) => {
    if (index === safeActiveIndex) return;
    setDirection(index > safeActiveIndex ? 1 : -1);
    setActiveIndex(index);
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Loading live doctors"
        className="flex h-full flex-col"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="bg-muted h-3.5 w-32 animate-pulse rounded motion-reduce:animate-none" />
          <div className="bg-muted h-3 w-24 animate-pulse rounded motion-reduce:animate-none" />
        </div>
        <DoctorSkeleton />
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="bg-muted size-11 animate-pulse rounded-full motion-reduce:animate-none" />
          <div className="bg-muted h-2 w-28 animate-pulse rounded-full motion-reduce:animate-none" />
          <div className="bg-muted size-11 animate-pulse rounded-full motion-reduce:animate-none" />
        </div>
        <span className="sr-only">Loading live doctors...</span>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="flex h-full min-h-[18rem] flex-col items-center justify-center px-2 text-center"
      >
        <span className="bg-destructive/10 text-destructive flex size-11 items-center justify-center rounded-full">
          <AlertCircle aria-hidden="true" className="size-5" />
        </span>
        <h3 className="font-heading text-primary mt-3 text-sm font-bold sm:text-base">
          Unable to load doctors right now
        </h3>
        <p className="text-muted-foreground mt-1 max-w-xs text-xs leading-5">
          {errorMessage}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="mt-4 h-10 gap-2 rounded-full px-4 text-xs font-semibold"
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Try Again
        </Button>
      </div>
    );
  }

  if (!activeDoctor) {
    return (
      <div className="flex h-full min-h-[18rem] flex-col items-center justify-center px-2 text-center">
        <span className="bg-secondary text-primary flex size-11 items-center justify-center rounded-full">
          <Stethoscope aria-hidden="true" className="size-5" />
        </span>
        <h3 className="font-heading text-primary mt-3 text-sm font-bold sm:text-base">
          No specialists available yet
        </h3>
        <p className="text-muted-foreground mt-1 max-w-xs text-xs leading-5">
          Approved CareNest specialists will appear here once their profiles
          are verified.
        </p>
        <Link
          href="/doctors"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "mt-4 h-10 rounded-full px-4 text-xs font-semibold",
          )}
        >
          Browse Specialists
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    );
  }

  const hasMultipleDoctors = doctors.length > 1;

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2 lg:mb-2">
        <p className="text-primary text-xs font-semibold">
          Top-rated specialists
        </p>
        <span className="text-muted-foreground text-[11px]">
          Real patient ratings
        </span>
      </div>

      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Live doctors"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeDoctor.id}
            initial={
              reduceMotion
                ? false
                : { opacity: 0, x: direction >= 0 ? 24 : -24 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, x: direction >= 0 ? -24 : 24 }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: "easeOut" }
            }
          >
            <DoctorCard doctor={activeDoctor} onBook={onBook} />
          </motion.div>
        </AnimatePresence>

        <p className="sr-only" aria-live="polite">
          Showing {activeDoctor.name}, doctor {safeActiveIndex + 1} of{" "}
          {doctors.length}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={showPrevious}
            disabled={!hasMultipleDoctors}
            aria-label="Previous doctor"
            className="border-border bg-card text-primary hover:border-accent/50 hover:bg-secondary focus-visible:ring-ring/50 inline-flex size-11 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>

          <div
            role="group"
            aria-label="Choose a doctor to display"
            className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-0 max-sm:max-w-[9rem]"
          >
            {doctors.map((doctor, index) => {
              const isActive = index === safeActiveIndex;
              return (
                <button
                  key={doctor.id}
                  type="button"
                  onClick={() => showDoctorAt(index)}
                  aria-label={`Show ${doctor.name}, doctor ${index + 1} of ${doctors.length}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group flex size-6 items-center justify-center rounded-full focus-visible:ring-ring/60 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none",
                      isActive
                        ? "bg-accent w-5"
                        : "bg-border group-hover:bg-accent/50 w-1.5",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={showNext}
            disabled={!hasMultipleDoctors}
            aria-label="Next doctor"
            className="border-border bg-card text-primary hover:border-accent/50 hover:bg-secondary focus-visible:ring-ring/50 inline-flex size-11 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

async function loadUpcomingAvailability(
  signal: AbortSignal,
): Promise<UpcomingDoctorAvailability[]> {
  const doctorsById = new Map<string, PublicDoctor>();
  let page = 1;

  while (true) {
    const result = await listApprovedDoctors({
      sortBy: "newest",
      sortOrder: "desc",
      page,
      limit: DOCTOR_FETCH_LIMIT,
      signal,
    });

    for (const doctor of result.doctors) {
      doctorsById.set(doctor.id, doctor);
    }

    if (result.doctors.length === 0 || page >= result.pagination.totalPages) {
      break;
    }
    page += 1;
  }

  const approvedDoctors = [...doctorsById.values()];
  if (approvedDoctors.length === 0) {
    return [];
  }

  const slotEntries = await Promise.all(
    approvedDoctors.map(async (doctor) => {
      const slots = await listDoctorAvailableSlots(doctor.id, signal);
      return [doctor.id, slots] as const;
    }),
  );

  return groupUpcomingAvailability(approvedDoctors, new Map(slotEntries));
}

function OurPromisePanel() {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-primary text-xs font-semibold">Built around you</p>
        <span className="text-muted-foreground text-[11px]">
          The CareNest standard
        </span>
      </div>

      <ul className="space-y-1 sm:space-y-1.5">
        {PROMISES.map((promise) => {
          const Icon = promise.icon;
          return (
            <li
              key={promise.title}
              className="border-border bg-card flex items-start gap-2 rounded-2xl border p-2 shadow-xs"
            >
              <span className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-lg shadow-sm">
                <Icon aria-hidden="true" className="size-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-heading text-primary text-xs leading-4 font-bold tracking-tight">
                  {promise.title}
                </h3>
                <p className="text-muted-foreground mt-0.5 text-[11px] leading-4">
                  {promise.description}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function HeroDashboard({
  onBook,
}: {
  onBook: (doctor: PublicDoctor, date?: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DashboardTabId>("doctors");
  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [upcomingDoctors, setUpcomingDoctors] = useState<
    UpcomingDoctorAvailability[]
  >([]);
  const [isUpcomingLoading, setIsUpcomingLoading] = useState(false);
  const [upcomingError, setUpcomingError] = useState<string | null>(null);
  const [upcomingLoaded, setUpcomingLoaded] = useState(false);
  const [upcomingRefreshTick, setUpcomingRefreshTick] = useState(0);

  const tabRefs = useRef<Record<DashboardTabId, HTMLButtonElement | null>>({
    doctors: null,
    upcoming: null,
    promise: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadDoctors() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const result = await listApprovedDoctors({
          sortBy: "rating",
          sortOrder: "desc",
          page: 1,
          limit: DOCTOR_FETCH_LIMIT,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const rankedDoctors = sortDoctorsForHero(result.doctors).slice(
          0,
          MAX_CAROUSEL_DOCTORS,
        );
        setDoctors(rankedDoctors);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setDoctors([]);
        setErrorMessage(
          error instanceof Error && error.message
            ? error.message
            : "We could not load live doctor availability right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDoctors();

    return () => controller.abort();
  }, [refreshTick]);

  const handleRetry = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (activeTab !== "upcoming" || upcomingLoaded) {
      return;
    }

    const controller = new AbortController();

    async function loadUpcoming() {
      setIsUpcomingLoading(true);
      setUpcomingError(null);

      try {
        const results = await loadUpcomingAvailability(controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        setUpcomingDoctors(results);
        setUpcomingLoaded(true);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setUpcomingDoctors([]);
        setUpcomingError(
          error instanceof Error && error.message
            ? error.message
            : "We could not load upcoming appointments right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsUpcomingLoading(false);
        }
      }
    }

    void loadUpcoming();

    return () => controller.abort();
  }, [activeTab, upcomingLoaded, upcomingRefreshTick]);

  const handleUpcomingRetry = useCallback(() => {
    setUpcomingLoaded(false);
    setUpcomingRefreshTick((tick) => tick + 1);
  }, []);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % DASHBOARD_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + DASHBOARD_TABS.length) % DASHBOARD_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = DASHBOARD_TABS.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    const nextTab = DASHBOARD_TABS[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  };

  const panelMotionProps = reduceMotion
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.22, ease: "easeOut" as const },
      };

  const panelContent: Record<DashboardTabId, ReactNode> = {
    doctors: (
      <LiveDoctorsPanel
        doctors={doctors}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={handleRetry}
        onBook={onBook}
      />
    ),
    upcoming: (
      <div className="h-full [&>div>div:last-child>span]:min-w-0 [&>div>div:last-child>span]:flex-1 [&>div>div:last-child>span]:text-center">
        <UpcomingAvailabilityPanel
          doctors={upcomingDoctors}
          isLoading={isUpcomingLoading}
          errorMessage={upcomingError}
          onRetry={handleUpcomingRetry}
          onBook={onBook}
        />
      </div>
    ),
    promise: <OurPromisePanel />,
  };

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-[30rem] lg:mx-auto lg:w-[88%] lg:max-w-[24rem] xl:max-w-[26rem]">
      <div
        aria-hidden="true"
        className="bg-accent/20 pointer-events-none absolute -inset-3 rounded-[2.25rem] blur-2xl sm:-inset-4 sm:rounded-[2.75rem]"
      />

      <div className="border-border bg-card shadow-primary/10 relative overflow-hidden rounded-[1.75rem] border shadow-2xl sm:rounded-[2rem]">
        <div className="from-primary via-primary to-primary/90 text-primary-foreground relative overflow-hidden bg-gradient-to-br px-4 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5 lg:px-4 lg:pt-4 lg:pb-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <div className="text-primary-foreground/[0.07] absolute inset-0 [background-image:linear-gradient(currentColor_1px,transparent_1px),linear-gradient(90deg,currentColor_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(135deg,black,transparent_75%)]" />
            <div className="bg-accent/30 absolute -top-20 -right-16 size-48 rounded-full blur-3xl" />
            <div className="bg-accent/15 absolute -bottom-24 -left-12 size-40 rounded-full blur-2xl" />
          </div>

          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="border-primary-foreground/15 bg-primary-foreground/10 text-primary-foreground/90 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase">
                  <span
                    aria-hidden="true"
                    className="bg-accent size-1.5 rounded-full"
                  />
                  Connected care
                </span>
                <h2
                  id="telehealth-dashboard-heading"
                  className="font-heading text-primary-foreground mt-2 text-lg font-bold tracking-tight sm:text-xl lg:mt-1.5 lg:text-lg"
                >
                  Live Telehealth Ecosystem
                </h2>
                <p className="text-primary-foreground/75 mt-1 text-xs leading-5 sm:text-sm lg:mt-0.5 lg:text-xs lg:leading-4">
                  Care That Connects You to the Right Specialist
                </p>
              </div>

              <span
                aria-hidden="true"
                className="border-primary-foreground/15 bg-primary-foreground/10 text-primary-foreground hidden size-10 shrink-0 items-center justify-center rounded-xl border sm:flex lg:size-9"
              >
                <HeartPulse className="size-5 lg:size-4.5" />
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Live Telehealth Ecosystem views"
              className="bg-primary-foreground/10 mt-4 grid grid-cols-3 gap-1 rounded-xl p-1 lg:mt-3 lg:rounded-lg lg:p-0.5"
            >
              {DASHBOARD_TABS.map((tab, index) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(node) => {
                      tabRefs.current[tab.id] = node;
                    }}
                    id={tab.tabId}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={tab.panelId}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={cn(
                      "focus-visible:ring-accent inline-flex h-11 min-w-0 items-center justify-center rounded-lg px-1.5 text-center text-[11px] leading-tight font-semibold transition-all duration-200 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none sm:px-2 sm:text-xs lg:h-9 lg:text-[11px]",
                      isActive
                        ? "bg-card text-primary shadow-sm"
                        : "text-primary-foreground/75 hover:bg-primary-foreground/10 hover:text-primary-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="from-card to-secondary/30 relative bg-gradient-to-b p-3.5 sm:p-5 lg:p-4">
          <div className="h-[24rem] sm:h-[25rem] lg:h-[20rem]">
            {DASHBOARD_TABS.map((tab) => (
              <div
                key={tab.id}
                id={tab.panelId}
                role="tabpanel"
                aria-labelledby={tab.tabId}
                hidden={activeTab !== tab.id}
                className="h-full"
              >
                {activeTab === tab.id ? (
                  <motion.div
                    key={tab.id}
                    {...panelMotionProps}
                    className="h-full"
                  >
                    {panelContent[tab.id]}
                  </motion.div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
