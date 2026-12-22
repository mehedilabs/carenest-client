"use client";

import { useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PublicDoctor } from "@/lib/api-client";
import {
  paginateUpcomingAvailability,
  type UpcomingDoctorAvailability,
} from "@/lib/upcoming-availability";
import { cn } from "@/lib/utils";

const MAX_VISIBLE_DATES = 2;
const DOCTORS_PER_PAGE = 2;

function formatAvailabilityDate(
  dateValue: string,
  month: "short" | "long" = "short",
): string {
  const parsed = new Date(`${dateValue}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month,
    timeZone: "UTC",
  });
}

function UpcomingAvailabilitySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading upcoming availability"
      className="flex h-full flex-col"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="bg-muted h-3.5 w-32 animate-pulse rounded motion-reduce:animate-none" />
        <div className="bg-muted h-3 w-16 animate-pulse rounded motion-reduce:animate-none" />
      </div>
      <div className="grid auto-rows-fr grid-cols-2 gap-2 sm:gap-2.5">
        {Array.from({ length: DOCTORS_PER_PAGE }).map((_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="border-border bg-card flex min-h-[11.5rem] flex-col rounded-2xl border p-2.5 shadow-xs sm:min-h-[12rem] sm:p-3"
          >
            <div className="bg-muted h-4 w-4/5 animate-pulse rounded motion-reduce:animate-none" />
            <div className="bg-muted mt-1.5 h-3 w-1/2 animate-pulse rounded motion-reduce:animate-none" />
            <div className="bg-muted mt-1 h-3 w-2/5 animate-pulse rounded motion-reduce:animate-none" />
            <div className="bg-muted mt-3 h-7 w-full animate-pulse rounded-lg motion-reduce:animate-none" />
            <div className="bg-muted mt-1.5 h-7 w-full animate-pulse rounded-lg motion-reduce:animate-none" />
            <div className="bg-muted mt-auto h-8 w-full animate-pulse rounded-lg motion-reduce:animate-none" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading upcoming availability...</span>
    </div>
  );
}

export function UpcomingAvailabilityPanel({
  doctors,
  isLoading,
  errorMessage,
  onRetry,
  onBook,
}: {
  doctors: UpcomingDoctorAvailability[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onBook: (doctor: PublicDoctor, date?: string) => void;
}) {
  const [pageIndex, setPageIndex] = useState(0);

  if (isLoading) {
    return <UpcomingAvailabilitySkeleton />;
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="flex h-full min-h-[16rem] flex-col items-center justify-center px-2 text-center"
      >
        <span className="bg-destructive/10 text-destructive flex size-11 items-center justify-center rounded-full">
          <AlertCircle aria-hidden="true" className="size-5" />
        </span>
        <h3 className="font-heading text-primary mt-3 text-sm font-bold sm:text-base">
          Unable to load upcoming appointments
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

  if (doctors.length === 0) {
    return (
      <div className="flex h-full min-h-[16rem] flex-col items-center justify-center px-2 text-center">
        <span className="bg-secondary text-primary flex size-11 items-center justify-center rounded-full">
          <CalendarClock aria-hidden="true" className="size-5" />
        </span>
        <h3 className="font-heading text-primary mt-3 text-sm font-bold sm:text-base">
          No upcoming slots right now
        </h3>
        <p className="text-muted-foreground mt-1 max-w-xs text-xs leading-5">
          Approved specialists with open future appointment dates will appear
          here.
        </p>
      </div>
    );
  }

  const currentPage = paginateUpcomingAvailability(
    doctors,
    pageIndex,
    DOCTORS_PER_PAGE,
  );
  const firstVisibleIndex = currentPage.pageIndex * DOCTORS_PER_PAGE + 1;
  const lastVisibleIndex = Math.min(
    currentPage.pageIndex * DOCTORS_PER_PAGE + currentPage.items.length,
    doctors.length,
  );
  const hasPreviousPage = currentPage.pageIndex > 0;
  const hasNextPage = currentPage.pageIndex < currentPage.totalPages - 1;

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="text-primary text-xs font-semibold">
          Next available appointments
        </p>
        <span className="text-muted-foreground text-[11px]">
          Earliest first
        </span>
      </div>

      <p className="sr-only" aria-live="polite">
        Showing doctors {firstVisibleIndex} to {lastVisibleIndex} of{" "}
        {doctors.length}, page {currentPage.pageIndex + 1} of{" "}
        {currentPage.totalPages}
      </p>

      <div className="grid auto-rows-fr grid-cols-2 gap-2 sm:gap-2.5">
        {currentPage.items.map((availability) => {
          const { doctor, dates } = availability;
          const visibleDates = dates.slice(0, MAX_VISIBLE_DATES);
          const remainingDateCount = dates.length - visibleDates.length;
          const hasFee =
            typeof doctor.consultationFee === "number" &&
            Number.isFinite(doctor.consultationFee);

          return (
            <article
              key={doctor.id}
              className="border-border bg-card focus-within:border-accent/50 relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border p-2.5 shadow-xs transition-colors duration-200 motion-reduce:transition-none sm:p-3"
            >
              <button
                type="button"
                onClick={() => onBook(doctor)}
                aria-label={`View and book appointment with ${doctor.name}`}
                className="focus-visible:ring-ring/60 absolute inset-0 rounded-2xl focus-visible:ring-2 focus-visible:outline-none"
              />

              <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col">
                <div className="min-w-0">
                  <h3
                    title={doctor.name}
                    className="font-heading text-primary line-clamp-2 min-h-8 text-xs leading-4 font-bold tracking-tight break-words sm:min-h-10 sm:text-sm sm:leading-5"
                  >
                    {doctor.name}
                  </h3>
                  <p
                    title={doctor.department}
                    className="text-accent mt-1 h-4 truncate text-[10px] leading-4 font-semibold sm:text-[11px]"
                  >
                    {doctor.department}
                  </p>
                  <p className="text-muted-foreground mt-0.5 h-4 truncate text-[10px] leading-4 font-medium sm:text-[11px]">
                    {hasFee
                      ? `${doctor.consultationFee.toLocaleString("en-US")} BDT`
                      : "Fee not listed"}
                  </p>
                </div>

                <div className="pointer-events-auto mt-2 mb-2 flex flex-col gap-1">
                  {[0, 1].map((dateIndex) => {
                    const item = visibleDates[dateIndex];
                    if (!item) {
                      return (
                        <div
                          key={`empty-date-${dateIndex}`}
                          aria-hidden="true"
                          className="border-border invisible h-7 rounded-lg border px-1.5 sm:px-2"
                        />
                      );
                    }

                    return (
                      <button
                        key={item.date}
                        type="button"
                        onClick={() => onBook(doctor, item.date)}
                        aria-label={`View and book ${doctor.name} on ${formatAvailabilityDate(item.date, "long")} with ${item.slotCount} available ${item.slotCount === 1 ? "slot" : "slots"}`}
                        className="border-border bg-muted/50 hover:border-accent/60 hover:bg-secondary focus-visible:ring-ring/50 flex h-7 w-full min-w-0 items-center justify-between gap-1 rounded-lg border px-1.5 py-1 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none sm:px-2"
                      >
                        <span className="text-primary truncate text-[11px] font-bold">
                          {formatAvailabilityDate(item.date)}
                        </span>
                        <span className="bg-card text-accent border-border shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold sm:text-[11px]">
                          {item.slotCount}{" "}
                          {item.slotCount === 1 ? "slot" : "slots"}
                        </span>
                      </button>
                    );
                  })}

                  <p
                    aria-hidden={remainingDateCount === 0 ? "true" : undefined}
                    className={cn(
                      "flex h-4 items-center px-0.5 text-[10px] leading-4 font-medium sm:h-5 sm:text-[11px] sm:leading-5",
                      remainingDateCount > 0
                        ? "text-muted-foreground"
                        : "invisible",
                    )}
                  >
                    {remainingDateCount > 0
                      ? `+${remainingDateCount} more`
                      : null}
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={() => onBook(doctor)}
                  aria-label={`View available dates and book ${doctor.name}`}
                  className="pointer-events-auto mt-auto h-8 w-full gap-0.5 rounded-lg px-2 text-[11px] font-semibold shadow-sm sm:h-9 sm:gap-1 sm:text-xs"
                >
                  View &amp; Book
                  <ChevronRight aria-hidden="true" className="size-3.5" />
                </Button>
              </div>
            </article>
          );
        })}

      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setPageIndex(currentPage.pageIndex - 1)}
          disabled={!hasPreviousPage}
          aria-label="Previous doctors"
          className="border-border bg-card text-primary hover:border-accent/50 hover:bg-secondary focus-visible:ring-ring/50 inline-flex size-11 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>

        <span className="text-muted-foreground text-[11px] font-semibold tabular-nums">
          {currentPage.pageIndex + 1} / {currentPage.totalPages}
        </span>

        <button
          type="button"
          onClick={() => setPageIndex(currentPage.pageIndex + 1)}
          disabled={!hasNextPage}
          aria-label="Next doctors"
          className="border-border bg-card text-primary hover:border-accent/50 hover:bg-secondary focus-visible:ring-ring/50 inline-flex size-11 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  );
}
