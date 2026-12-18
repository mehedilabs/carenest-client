"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { listApprovedDoctors, type PublicDoctor } from "@/lib/api-client";
import { cn } from "@/lib/utils";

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
  const initials = name
    .replace(/^Dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "DR";

  return (
    <div className="bg-secondary text-primary border-border relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-base font-bold">
      {showImage ? (
        <Image
          src={imageSrc}
          alt={name}
          width={112}
          height={112}
          unoptimized
          onError={() => setFailedSrc(imageSrc)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  );
}

function DoctorCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border-border bg-card flex flex-col justify-between rounded-2xl border p-5 shadow-xs"
    >
      <div>
        <div className="flex items-start gap-3.5">
          <div className="bg-muted size-14 shrink-0 animate-pulse rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="bg-muted h-4 w-3/4 animate-pulse rounded" />
            <div className="bg-muted h-3 w-1/2 animate-pulse rounded" />
            <div className="bg-muted h-5 w-24 animate-pulse rounded-full" />
          </div>
        </div>
        <div className="mt-4 space-y-2.5">
          <div className="bg-muted h-3.5 w-full animate-pulse rounded" />
          <div className="bg-muted h-3.5 w-2/3 animate-pulse rounded" />
        </div>
      </div>
      <div className="border-border mt-5 flex items-center justify-between border-t pt-4">
        <div className="bg-muted h-3 w-24 animate-pulse rounded" />
        <div className="bg-muted h-5 w-20 animate-pulse rounded" />
      </div>
    </div>
  );
}

function DoctorCard({ doctor }: { doctor: PublicDoctor }) {
  return (
    <article className="border-border bg-card hover:border-accent/40 flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition-colors">
      <div>
        <div className="flex items-start gap-3.5">
          <DoctorAvatar name={doctor.name} image={doctor.image} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-heading text-primary truncate text-base font-bold">
                {doctor.name}
              </h2>
              {doctor.verified ? (
                <span
                  title="Verified Specialist"
                  className="bg-secondary text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                >
                  <BadgeCheck
                    aria-hidden="true"
                    className="text-accent size-3.5"
                  />
                  Verified
                </span>
              ) : null}
            </div>
            <p className="text-accent mt-0.5 text-xs font-semibold">
              {doctor.department}
            </p>
            <p className="text-muted-foreground mt-1 line-clamp-2 text-xs leading-5 sm:text-sm">
              {doctor.specialtyTitle}
            </p>
          </div>
        </div>

        <dl className="mt-4 space-y-2 text-xs sm:text-sm">
          <div className="text-foreground flex items-start gap-2">
            <Building2
              aria-hidden="true"
              className="text-muted-foreground mt-0.5 size-4 shrink-0"
            />
            <div className="min-w-0">
              <dt className="sr-only">Clinic affiliation</dt>
              <dd className="truncate">{doctor.clinicAffiliation}</dd>
            </div>
          </div>
          <div className="text-muted-foreground flex items-start gap-2">
            <MapPin
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <div className="min-w-0">
              <dt className="sr-only">City</dt>
              <dd className="truncate">{doctor.city}</dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="border-border mt-5 flex items-center justify-between gap-3 border-t pt-4">
        <span className="text-muted-foreground text-xs font-medium">
          Consultation Fee
        </span>
        <span className="font-heading text-primary text-base font-bold">
          {doctor.consultationFee.toLocaleString("en-US")} BDT
        </span>
      </div>
    </article>
  );
}

export function DoctorDirectory() {
  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDoctors = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await listApprovedDoctors();
      setDoctors(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load specialists right now.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const data = await listApprovedDoctors();
        if (!cancelled) {
          setDoctors(data);
          setErrorMessage(null);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load specialists right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-labelledby="doctors-directory-heading"
      className="bg-muted/40 min-h-[calc(100vh-4rem)]"
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Header */}
        <div className="border-border bg-card mb-8 flex flex-col gap-4 rounded-2xl border p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <ShieldCheck aria-hidden="true" className="text-accent size-3.5" />
              Verified Specialist Directory
            </span>
            <h1
              id="doctors-directory-heading"
              className="font-heading text-primary mt-3 text-2xl font-bold tracking-tight sm:text-3xl"
            >
              Find Specialists
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-6">
              Browse CareNest-approved doctors whose credentials and medical
              licenses have been verified by our clinical administration team.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {!isLoading && !errorMessage ? (
              <span className="bg-secondary text-primary rounded-full px-3 py-1.5 text-xs font-semibold">
                {doctors.length}{" "}
                {doctors.length === 1 ? "Specialist" : "Specialists"}
              </span>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadDoctors()}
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
          </div>
        </div>

        {/* Content States */}
        {isLoading ? (
          <div role="status" aria-label="Loading approved specialists">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <DoctorCardSkeleton key={index} />
              ))}
            </div>
          </div>
        ) : errorMessage ? (
          <div
            role="alert"
            className="border-destructive/30 bg-card mx-auto flex max-w-xl flex-col items-center rounded-2xl border p-8 text-center shadow-xs"
          >
            <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
              <AlertCircle aria-hidden="true" className="size-6" />
            </div>
            <h2 className="font-heading text-primary mt-4 text-lg font-bold">
              Could not load specialists
            </h2>
            <p className="text-muted-foreground mt-1.5 text-sm">
              {errorMessage}
            </p>
            <Button
              type="button"
              onClick={() => void loadDoctors()}
              className="mt-5 gap-2"
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try Again
            </Button>
          </div>
        ) : doctors.length === 0 ? (
          <div className="border-border bg-card mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-dashed p-8 text-center shadow-xs sm:p-10">
            <div className="bg-secondary text-primary flex size-12 items-center justify-center rounded-full">
              <Stethoscope aria-hidden="true" className="size-6" />
            </div>
            <h2 className="font-heading text-primary mt-4 text-lg font-bold">
              No verified specialists available yet
            </h2>
            <p className="text-muted-foreground mt-1.5 text-sm leading-6">
              Approved doctors will appear here as soon as their applications
              are verified by a CareNest administrator.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
