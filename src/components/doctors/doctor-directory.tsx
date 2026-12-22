"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  X,
} from "lucide-react";

import { DoctorBookingModal } from "@/components/doctors/doctor-booking-modal";
import { Button } from "@/components/ui/button";
import {
  listApprovedDoctors,
  type DoctorSortBy,
  type DoctorSortOrder,
  type DoctorsPaginationMeta,
  type PublicDoctor,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 12;
const SEARCH_DEBOUNCE_MS = 350;

const DEFAULT_SORT_BY: DoctorSortBy = "newest";
const DEFAULT_SORT_ORDER: DoctorSortOrder = "desc";

const SORT_OPTIONS = [
  { value: "newest:desc", label: "Newest first" },
  { value: "newest:asc", label: "Oldest first" },
  { value: "rating:desc", label: "Rating: High to Low" },
  { value: "rating:asc", label: "Rating: Low to High" },
  { value: "fee:asc", label: "Consultation fee: Low to High" },
  { value: "fee:desc", label: "Consultation fee: High to Low" },
] as const;

const DEFAULT_PAGINATION: DoctorsPaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
};

function parsePositivePage(rawPage: string | null): number {
  if (!rawPage || !/^\d+$/.test(rawPage)) {
    return 1;
  }

  const parsed = Number(rawPage);
  return parsed >= 1 ? parsed : 1;
}

function parseFeeInput(rawFee: string): number | null {
  const trimmed = rawFee.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return Number.NaN;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Number.NaN;
}

function normalizeFeeQueryValue(rawFee: string): string {
  const parsed = parseFeeInput(rawFee);
  if (parsed === null) {
    return "";
  }
  if (Number.isNaN(parsed)) {
    return "";
  }
  return String(parsed);
}

function resolveDoctorSort(
  rawSortBy: string | null,
  rawSortOrder: string | null,
): { sortBy: DoctorSortBy; sortOrder: DoctorSortOrder; value: string } {
  const sortBy: DoctorSortBy =
    rawSortBy === "fee" || rawSortBy === "rating" || rawSortBy === "newest"
      ? rawSortBy
      : DEFAULT_SORT_BY;
  const fallbackOrder: DoctorSortOrder =
    sortBy === "fee" ? "asc" : DEFAULT_SORT_ORDER;
  const sortOrder: DoctorSortOrder =
    rawSortOrder === "asc" || rawSortOrder === "desc"
      ? rawSortOrder
      : fallbackOrder;

  return { sortBy, sortOrder, value: `${sortBy}:${sortOrder}` };
}

function DoctorAvatar({ name, image }: { name: string; image: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = image?.trim() ?? "";
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;
  const initials =
    name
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

function DoctorCard({
  doctor,
  onViewSlots,
}: {
  doctor: PublicDoctor;
  onViewSlots: (doctor: PublicDoctor) => void;
}) {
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
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              {doctor.reviewCount &&
              doctor.reviewCount > 0 &&
              doctor.averageRating != null ? (
                <span className="text-primary inline-flex items-center gap-1 font-semibold">
                  <Star
                    aria-hidden="true"
                    className="size-3.5 fill-amber-400 text-amber-500"
                  />
                  {doctor.averageRating.toFixed(1)}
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
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <dt className="sr-only">City</dt>
              <dd className="truncate">{doctor.city}</dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="border-border mt-5 space-y-3 border-t pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground text-xs font-medium">
            Consultation Fee
          </span>
          <span className="font-heading text-primary text-base font-bold">
            {doctor.consultationFee.toLocaleString("en-US")} BDT
          </span>
        </div>
        <Button
          type="button"
          onClick={() => onViewSlots(doctor)}
          className="w-full gap-1.5"
        >
          <CalendarClock aria-hidden="true" className="size-4" />
          View Available Slots
        </Button>
      </div>
    </article>
  );
}

export function DoctorDirectory({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get("search")?.trim() ?? "";
  const urlDepartment = searchParams.get("department")?.trim() ?? "";
  const urlCity = searchParams.get("city")?.trim() ?? "";
  const urlPage = parsePositivePage(searchParams.get("page"));
  const rawUrlMinFee = searchParams.get("minFee")?.trim() ?? "";
  const rawUrlMaxFee = searchParams.get("maxFee")?.trim() ?? "";
  const parsedRawUrlMinFee = parseFeeInput(rawUrlMinFee);
  const parsedRawUrlMaxFee = parseFeeInput(rawUrlMaxFee);
  const urlMinFee =
    parsedRawUrlMinFee !== null && !Number.isNaN(parsedRawUrlMinFee)
      ? parsedRawUrlMinFee
      : null;
  const urlMaxFee =
    parsedRawUrlMaxFee !== null && !Number.isNaN(parsedRawUrlMaxFee)
      ? parsedRawUrlMaxFee
      : null;
  const urlSort = resolveDoctorSort(
    searchParams.get("sortBy"),
    searchParams.get("sortOrder"),
  );

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [minFeeInput, setMinFeeInput] = useState(() =>
    normalizeFeeQueryValue(rawUrlMinFee),
  );
  const [maxFeeInput, setMaxFeeInput] = useState(() =>
    normalizeFeeQueryValue(rawUrlMaxFee),
  );
  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [pagination, setPagination] =
    useState<DoctorsPaginationMeta>(DEFAULT_PAGINATION);
  const [knownDepartments, setKnownDepartments] = useState<string[]>([]);
  const [knownCities, setKnownCities] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedDoctor, setSelectedDoctor] = useState<PublicDoctor | null>(
    null,
  );

  const updateQueryParams = useCallback(
    (updates: {
      search?: string;
      department?: string;
      city?: string;
      minFee?: string;
      maxFee?: string;
      sortBy?: DoctorSortBy;
      sortOrder?: DoctorSortOrder;
      page?: number;
    }) => {
      const next = new URLSearchParams(searchParams.toString());

      if (updates.search !== undefined) {
        const trimmed = updates.search.trim();
        if (trimmed) {
          next.set("search", trimmed);
        } else {
          next.delete("search");
        }
      }

      if (updates.department !== undefined) {
        const trimmed = updates.department.trim();
        if (trimmed) {
          next.set("department", trimmed);
        } else {
          next.delete("department");
        }
      }

      if (updates.city !== undefined) {
        const trimmed = updates.city.trim();
        if (trimmed) {
          next.set("city", trimmed);
        } else {
          next.delete("city");
        }
      }

      if (updates.minFee !== undefined) {
        const normalized = normalizeFeeQueryValue(updates.minFee);
        if (normalized) {
          next.set("minFee", normalized);
        } else {
          next.delete("minFee");
        }
      }

      if (updates.maxFee !== undefined) {
        const normalized = normalizeFeeQueryValue(updates.maxFee);
        if (normalized) {
          next.set("maxFee", normalized);
        } else {
          next.delete("maxFee");
        }
      }

      if (updates.sortBy !== undefined || updates.sortOrder !== undefined) {
        const currentSort = resolveDoctorSort(
          searchParams.get("sortBy"),
          searchParams.get("sortOrder"),
        );
        const nextSortBy = updates.sortBy ?? currentSort.sortBy;
        const nextSortOrder = updates.sortOrder ?? currentSort.sortOrder;

        if (
          nextSortBy === DEFAULT_SORT_BY &&
          nextSortOrder === DEFAULT_SORT_ORDER
        ) {
          next.delete("sortBy");
          next.delete("sortOrder");
        } else {
          next.set("sortBy", nextSortBy);
          next.set("sortOrder", nextSortOrder);
        }
      }

      if (updates.page !== undefined) {
        if (updates.page > 1) {
          next.set("page", String(updates.page));
        } else {
          next.delete("page");
        }
      }

      const queryString = next.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  // Debounce search input updates to URL query parameters (and reset to page 1)
  useEffect(() => {
    const trimmedInput = searchInput.trim();
    if (trimmedInput === urlSearch) {
      return;
    }

    const timer = window.setTimeout(() => {
      updateQueryParams({ search: trimmedInput, page: 1 });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput, updateQueryParams, urlSearch]);

  // Debounce consultation fee range updates to URL query parameters
  useEffect(() => {
    const parsedMin = parseFeeInput(minFeeInput);
    const parsedMax = parseFeeInput(maxFeeInput);

    if (
      Number.isNaN(parsedMin) ||
      Number.isNaN(parsedMax) ||
      (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax)
    ) {
      return;
    }

    const normalizedMin = parsedMin === null ? "" : String(parsedMin);
    const normalizedMax = parsedMax === null ? "" : String(parsedMax);
    const currentMin = normalizeFeeQueryValue(rawUrlMinFee);
    const currentMax = normalizeFeeQueryValue(rawUrlMaxFee);

    if (normalizedMin === currentMin && normalizedMax === currentMax) {
      return;
    }

    const timer = window.setTimeout(() => {
      updateQueryParams({
        minFee: normalizedMin,
        maxFee: normalizedMax,
        page: 1,
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [minFeeInput, maxFeeInput, rawUrlMinFee, rawUrlMaxFee, updateQueryParams]);

  // Fetch doctors whenever URL query parameters or manual refresh change
  useEffect(() => {
    const controller = new AbortController();

    async function fetchDoctors() {
      setIsLoading(true);
      setErrorMessage(null);

      if (urlMinFee !== null && urlMaxFee !== null && urlMinFee > urlMaxFee) {
        if (controller.signal.aborted) {
          return;
        }
        setDoctors([]);
        setPagination(DEFAULT_PAGINATION);
        setErrorMessage(
          "Minimum consultation fee cannot be greater than maximum consultation fee.",
        );
        setIsLoading(false);
        return;
      }

      try {
        const result = await listApprovedDoctors({
          search: urlSearch || undefined,
          department: urlDepartment || undefined,
          city: urlCity || undefined,
          ...(urlMinFee !== null ? { minFee: urlMinFee } : {}),
          ...(urlMaxFee !== null ? { maxFee: urlMaxFee } : {}),
          sortBy: urlSort.sortBy,
          sortOrder: urlSort.sortOrder,
          page: urlPage,
          limit: PAGE_LIMIT,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setDoctors(result.doctors);
        setPagination(result.pagination);

        const nextDepts = result.doctors
          .map((d) => d.department.trim())
          .filter(Boolean);
        const nextCities = result.doctors
          .map((d) => d.city.trim())
          .filter(Boolean);

        if (nextDepts.length > 0) {
          setKnownDepartments((prev) =>
            Array.from(new Set([...prev, ...nextDepts])).sort((a, b) =>
              a.localeCompare(b),
            ),
          );
        }

        if (nextCities.length > 0) {
          setKnownCities((prev) =>
            Array.from(new Set([...prev, ...nextCities])).sort((a, b) =>
              a.localeCompare(b),
            ),
          );
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load specialists right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchDoctors();

    return () => controller.abort();
  }, [
    urlSearch,
    urlDepartment,
    urlCity,
    urlMinFee,
    urlMaxFee,
    urlSort.sortBy,
    urlSort.sortOrder,
    urlPage,
    refreshTick,
  ]);

  const departmentOptions = useMemo(() => {
    const set = new Set(knownDepartments);
    if (urlDepartment) {
      set.add(urlDepartment);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [knownDepartments, urlDepartment]);

  const cityOptions = useMemo(() => {
    const set = new Set(knownCities);
    if (urlCity) {
      set.add(urlCity);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [knownCities, urlCity]);

  const parsedInputMinFee = parseFeeInput(minFeeInput);
  const parsedInputMaxFee = parseFeeInput(maxFeeInput);
  let feeInputError: string | null = null;

  if (Number.isNaN(parsedInputMinFee) || Number.isNaN(parsedInputMaxFee)) {
    feeInputError = "Enter a valid fee amount (0 or greater).";
  } else if (
    parsedInputMinFee !== null &&
    parsedInputMaxFee !== null &&
    parsedInputMinFee > parsedInputMaxFee
  ) {
    feeInputError = "Minimum fee cannot be greater than maximum fee.";
  }

  const hasActiveFilters = Boolean(
    urlSearch ||
    urlDepartment ||
    urlCity ||
    urlMinFee !== null ||
    urlMaxFee !== null ||
    urlSort.sortBy !== DEFAULT_SORT_BY ||
    urlSort.sortOrder !== DEFAULT_SORT_ORDER,
  );

  function handleClearFilters() {
    setSearchInput("");
    setMinFeeInput("");
    setMaxFeeInput("");
    updateQueryParams({
      search: "",
      department: "",
      city: "",
      minFee: "",
      maxFee: "",
      sortBy: DEFAULT_SORT_BY,
      sortOrder: DEFAULT_SORT_ORDER,
      page: 1,
    });
  }

  return (
    <section
      id={embedded ? "specialists" : undefined}
      aria-labelledby="doctors-directory-heading"
      className={cn(!embedded && "bg-muted/40 min-h-[calc(100vh-4rem)]")}
    >
      <div
        className={cn(
          "mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-10",
          embedded && "max-w-none px-0 py-0",
        )}
      >
        {/* Header */}
        <div className="border-border bg-card mb-4 flex flex-col gap-3 rounded-2xl border p-4 shadow-xs sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-6">
          <div className="min-w-0">
            <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold sm:px-3 sm:py-1 sm:text-xs">
              Verified Specialist Directory
            </span>
            <h1
              id="doctors-directory-heading"
              className="font-heading text-primary mt-2 text-xl font-bold tracking-tight sm:mt-3 sm:text-3xl"
            >
              Find Specialists
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl text-xs leading-5 sm:text-sm sm:leading-6">
              Browse CareNest-approved doctors whose credentials and medical
              licenses have been verified by our clinical administration team.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {!isLoading && !errorMessage ? (
              <span className="bg-secondary text-primary rounded-full px-3 py-1.5 text-xs font-semibold">
                {pagination.total}{" "}
                {pagination.total === 1 ? "Specialist" : "Specialists"}
              </span>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRefreshTick((tick) => tick + 1)}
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

        {/* Search & Filter Bar */}
        <div className="border-border bg-card mb-6 space-y-2 rounded-2xl border p-3 shadow-xs sm:space-y-3 sm:p-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-12">
            <div className="col-span-2 sm:col-span-2 lg:col-span-5">
              <label
                htmlFor="doctor-search"
                className="text-primary mb-1 block text-[11px] font-semibold sm:mb-1.5 sm:text-xs"
              >
                Search by name or specialty
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                />
                <input
                  id="doctor-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="e.g. Dr. Rahman or Cardiologist"
                  className="border-input bg-background text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-ring/20 h-9 w-full rounded-xl border pr-3 pl-9 text-xs outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="doctor-department"
                className="text-primary mb-1 block text-[11px] font-semibold sm:mb-1.5 sm:text-xs"
              >
                Department
              </label>
              <select
                id="doctor-department"
                value={urlDepartment}
                onChange={(event) =>
                  updateQueryParams({
                    department: event.target.value,
                    page: 1,
                  })
                }
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-9 w-full rounded-xl border px-3 text-xs outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
              >
                <option value="">All departments</option>
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="doctor-city"
                className="text-primary mb-1 block text-[11px] font-semibold sm:mb-1.5 sm:text-xs"
              >
                City
              </label>
              <select
                id="doctor-city"
                value={urlCity}
                onChange={(event) =>
                  updateQueryParams({
                    city: event.target.value,
                    page: 1,
                  })
                }
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-9 w-full rounded-xl border px-3 text-xs outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
              >
                <option value="">All cities</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 flex items-end sm:col-span-2 lg:col-span-1">
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
                disabled={
                  !hasActiveFilters &&
                  !searchInput.trim() &&
                  !minFeeInput.trim() &&
                  !maxFeeInput.trim()
                }
                className="h-9 w-full gap-1 px-3 sm:h-10"
                title="Clear search and filters"
              >
                <X aria-hidden="true" className="size-4" />
                <span className="lg:sr-only">Clear</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-12">
            <div className="sm:col-span-1 lg:col-span-3">
              <label
                htmlFor="doctor-min-fee"
                className="text-primary mb-1 block text-[11px] font-semibold sm:mb-1.5 sm:text-xs"
              >
                Minimum fee (BDT)
              </label>
              <input
                id="doctor-min-fee"
                type="number"
                inputMode="decimal"
                min={0}
                step={50}
                value={minFeeInput}
                onChange={(event) => setMinFeeInput(event.target.value)}
                placeholder="0"
                aria-invalid={Number.isNaN(parsedInputMinFee)}
                className="border-input bg-background text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-ring/20 h-9 w-full rounded-xl border px-3 text-xs outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="doctor-max-fee"
                className="text-primary mb-1 block text-[11px] font-semibold sm:mb-1.5 sm:text-xs"
              >
                Maximum fee (BDT)
              </label>
              <input
                id="doctor-max-fee"
                type="number"
                inputMode="decimal"
                min={0}
                step={50}
                value={maxFeeInput}
                onChange={(event) => setMaxFeeInput(event.target.value)}
                placeholder="Any"
                aria-invalid={Number.isNaN(parsedInputMaxFee)}
                className="border-input bg-background text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-ring/20 h-9 w-full rounded-xl border px-3 text-xs outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="doctor-sort"
                className="text-primary mb-1 block text-[11px] font-semibold sm:mb-1.5 sm:text-xs"
              >
                Sort by
              </label>
              <select
                id="doctor-sort"
                value={urlSort.value}
                onChange={(event) => {
                  const [sortBy, sortOrder] = event.target.value.split(":") as [
                    DoctorSortBy,
                    DoctorSortOrder,
                  ];
                  updateQueryParams({ sortBy, sortOrder, page: 1 });
                }}
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/20 h-9 w-full rounded-xl border px-3 text-xs outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 flex items-end sm:col-span-2 lg:col-span-3">
              {feeInputError ? (
                <p
                  role="alert"
                  className="text-destructive pb-1 text-[11px] leading-4 font-medium sm:pb-2 sm:text-xs sm:leading-5"
                >
                  {feeInputError}
                </p>
              ) : (
                <p className="text-muted-foreground pb-1 text-[11px] leading-4 sm:pb-2 sm:text-xs sm:leading-5">
                  Leave a fee field empty for no limit.
                </p>
              )}
            </div>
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
              onClick={() => setRefreshTick((tick) => tick + 1)}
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
              {hasActiveFilters
                ? "No specialists match your filters"
                : "No verified specialists available yet"}
            </h2>
            <p className="text-muted-foreground mt-1.5 text-sm leading-6">
              {hasActiveFilters
                ? "Try adjusting your search keywords, department, city, fee range, or sort option."
                : "Approved doctors will appear here as soon as their applications are verified by a CareNest administrator."}
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
                className="mt-5 gap-1.5"
              >
                <X aria-hidden="true" className="size-4" />
                Clear Filters
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  onViewSlots={setSelectedDoctor}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 0 ? (
              <nav
                aria-label="Specialists pagination"
                className="border-border bg-card mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-xs sm:flex-row sm:px-5"
              >
                <p className="text-muted-foreground text-xs sm:text-sm">
                  Page{" "}
                  <span className="text-primary font-semibold">
                    {pagination.page}
                  </span>{" "}
                  of{" "}
                  <span className="text-primary font-semibold">
                    {pagination.totalPages}
                  </span>{" "}
                  · {pagination.total}{" "}
                  {pagination.total === 1 ? "result" : "results"}
                </p>

                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pagination.page <= 1 || isLoading}
                    onClick={() =>
                      updateQueryParams({
                        page: Math.max(1, pagination.page - 1),
                      })
                    }
                    className="gap-1"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      pagination.page >= pagination.totalPages || isLoading
                    }
                    onClick={() =>
                      updateQueryParams({ page: pagination.page + 1 })
                    }
                    className="gap-1"
                  >
                    Next
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </nav>
            ) : null}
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
