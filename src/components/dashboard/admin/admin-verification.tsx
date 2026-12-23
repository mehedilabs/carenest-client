"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  FileText,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  Stethoscope,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  notifyDemoAdminReadOnly,
  useIsDemoAdmin,
} from "@/components/dashboard/admin/admin-shell";
import { Button } from "@/components/ui/button";
import {
  approveDoctorApplication,
  listDoctorApplications,
  rejectDoctorApplication,
  type DoctorApplication,
  type DoctorApplicationStatus,
} from "@/lib/api-client";
import { formatDate, formatDateTime, formatMoney } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import {
  AdminAvatar,
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminPill,
  AdminRefreshButton,
  AdminSkeleton,
  ConfirmDialog,
  adminInputClass,
  type AdminPaginationMeta,
} from "./admin-ui";
import { getApplicationPillMeta } from "./admin-status";

type StatusFilter = "ALL" | DoctorApplicationStatus;
type DecisionType = "approve" | "reject";

const PAGE_SIZE = 8;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

function isImageDocument(url: string): boolean {
  return /\.(png|jpe?g|webp|gif|avif)(\?|#|$)/i.test(url);
}

function DocumentPreview({
  url,
  applicantName,
}: {
  url: string;
  applicantName: string;
}) {
  if (!url) {
    return (
      <div className="border-admin-line bg-muted/40 text-admin-muted flex h-56 items-center justify-center rounded-2xl border text-xs">
        No license document URL was attached to this application.
      </div>
    );
  }

  return (
    <div className="border-admin-line overflow-hidden rounded-2xl border bg-muted">
      <div className="border-admin-line bg-muted/40 flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <span className="text-admin-muted inline-flex items-center gap-1.5 text-[11px] font-semibold">
          <FileText aria-hidden="true" className="size-3.5" />
          Submitted document preview
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-admin-moss hover:text-admin-ink inline-flex items-center gap-1 text-[11px] font-semibold transition-colors"
        >
          Open original
          <ExternalLink aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      <div className="relative h-64 w-full">
        {isImageDocument(url) ? (
          <Image
            src={url}
            alt={`License document for ${applicantName}`}
            width={1200}
            height={900}
            unoptimized
            className="size-full object-contain"
          />
        ) : (
          <iframe
            src={url}
            title={`License document for ${applicantName}`}
            loading="lazy"
            className="size-full bg-white"
          />
        )}
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  wide = false,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        "border-admin-line/80 bg-muted/40 rounded-2xl border p-3.5",
        wide && "sm:col-span-2",
      )}
    >
      <dt className="text-admin-muted text-[10px] font-bold tracking-[0.14em] uppercase">
        {label}
      </dt>
      <dd className="text-admin-ink mt-1.5 text-sm leading-relaxed font-semibold break-words">
        {value}
      </dd>
    </div>
  );
}

export function AdminVerification() {
  const isDemoAdmin = useIsDemoAdmin();
  const [applications, setApplications] = useState<DoctorApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{
    type: DecisionType;
    application: DoctorApplication;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState<DecisionType | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchApplications() {
      try {
        const items = await listDoctorApplications();
        if (!active) {
          return;
        }
        setApplications(items);
        setError(null);
      } catch (loadError) {
        if (!active) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load doctor applications.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void fetchApplications();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function retryInitial() {
    setIsLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  function refreshApplications() {
    setIsRefreshing(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  const selectedApplication = useMemo(
    () => applications.find((application) => application.id === selectedId) ?? null,
    [applications, selectedId],
  );

  useEffect(() => {
    if (!selectedId) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !decision && !submitting) {
        setSelectedId(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedId, decision, submitting]);

  const counts = useMemo(() => {
    return {
      ALL: applications.length,
      PENDING: applications.filter((item) => item.status === "PENDING").length,
      APPROVED: applications.filter((item) => item.status === "APPROVED").length,
      REJECTED: applications.filter((item) => item.status === "REJECTED").length,
    } satisfies Record<StatusFilter, number>;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications.filter((application) => {
      if (statusFilter !== "ALL" && application.status !== statusFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        application.applicant?.name,
        application.applicant?.email,
        application.applicant?.phone,
        application.specialtyTitle,
        application.department,
        application.bmdcLicenseNumber,
        application.clinicAffiliation,
        application.city,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [applications, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const pagination: AdminPaginationMeta = {
    page: currentPage,
    limit: PAGE_SIZE,
    total: filteredApplications.length,
    totalPages: filteredApplications.length === 0 ? 0 : totalPages,
  };
  const visibleApplications = filteredApplications.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function openApplication(application: DoctorApplication) {
    setSelectedId(application.id);
  }

  function closeApplication() {
    if (submitting) {
      return;
    }
    setSelectedId(null);
    setDecision(null);
    setRejectReason("");
  }

  function openDecision(type: DecisionType, application: DoctorApplication) {
    setRejectReason("");
    setDecision({ type, application });
  }

  async function submitDecision() {
    if (!decision || submitting) {
      return;
    }

    if (isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }

    const { type, application } = decision;
    setSubmitting(type);

    try {
      const updated =
        type === "approve"
          ? await approveDoctorApplication(application.id)
          : await rejectDoctorApplication(application.id, rejectReason);

      setApplications((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      setDecision(null);
      setRejectReason("");

      if (type === "approve") {
        toast.success("Doctor application approved", {
          description: `${updated.applicant?.name ?? "The applicant"} is now a verified specialist.`,
        });
      } else {
        toast.success("Doctor application rejected", {
          description: `${updated.applicant?.name ?? "The applicant"} remains unverified.`,
        });
      }
    } catch (submitError) {
      toast.error(
        type === "approve" ? "Approval failed" : "Rejection failed",
        {
          description:
            submitError instanceof Error
              ? submitError.message
              : "Could not update the application.",
        },
      );
    } finally {
      setSubmitting(null);
    }
  }

  const selectedName = selectedApplication?.applicant?.name ?? "Doctor applicant";

  const header = (
    <AdminPageHeader
      eyebrow="Trust & credentials"
      title="Doctor verification"
      description="Inspect specialist credentials, preview submitted license documents, and decide who can practice on CareNest."
      actions={
        <AdminRefreshButton
          onClick={refreshApplications}
          isRefreshing={isRefreshing}
          disabled={isLoading}
          label="Refresh queue"
        />
      }
    />
  );

  if (isLoading && applications.length === 0) {
    return (
      <div className="space-y-7">
        {header}
        <div className="grid gap-px overflow-hidden rounded-[26px] border border-admin-line bg-admin-line sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="bg-admin-surface p-5">
              <AdminSkeleton className="h-3 w-24" />
              <AdminSkeleton className="mt-4 h-9 w-20" />
            </div>
          ))}
        </div>
        <div className="border-admin-line bg-admin-surface space-y-4 rounded-[26px] border p-5 sm:p-6">
          <AdminSkeleton className="h-10 w-full" />
          {Array.from({ length: 5 }).map((_, index) => (
            <AdminSkeleton key={index} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error && applications.length === 0) {
    return (
      <div className="space-y-7">
        {header}
        <AdminErrorState
          message={error}
          onRetry={retryInitial}
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {header}

      {error ? (
        <AdminErrorState
          message={error}
          onRetry={refreshApplications}
          retryLabel="Retry refresh"
        />
      ) : null}

      <dl className="grid gap-px overflow-hidden rounded-[26px] border border-admin-line bg-admin-line admin-panel-shadow sm:grid-cols-3">
        {[
          {
            label: "Awaiting decision",
            value: counts.PENDING,
            note: "Pending applications",
            icon: Clock3,
            tone: "warning" as const,
          },
          {
            label: "Approved",
            value: counts.APPROVED,
            note: "Verified specialists",
            icon: CheckCircle2,
            tone: "success" as const,
          },
          {
            label: "Rejected",
            value: counts.REJECTED,
            note: "Returned applications",
            icon: XCircle,
            tone: "danger" as const,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-admin-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-admin-muted text-[10px] font-bold tracking-[0.18em] uppercase">
                  {item.label}
                </dt>
                <span className="text-admin-muted/80">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
              </div>
              <dd className="font-heading text-admin-ink mt-3 flex items-end gap-2 text-3xl font-bold tracking-[-0.04em] tabular-nums">
                {item.value}
                <AdminPill
                  label={item.note}
                  tone={item.tone}
                  withDot={false}
                  className="mb-1 font-medium"
                />
              </dd>
            </div>
          );
        })}
      </dl>

      <AdminPanel
        title="Application ledger"
        description="Filter the queue, search credentials, and open an application to review its supporting document."
      >
        <div className="mb-5 space-y-3">
          <div
            role="tablist"
            aria-label="Filter applications by status"
            className="flex flex-wrap gap-2"
          >
            {STATUS_FILTERS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                    active
                      ? "border-admin-ink bg-admin-ink text-white"
                      : "border-admin-line bg-admin-surface text-admin-muted hover:border-admin-moss/40 hover:text-admin-ink",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                      active
                        ? "bg-white/15 text-white"
                        : "bg-secondary text-admin-muted",
                    )}
                  >
                    {counts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="text-admin-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search applicant, email, department, license, or city"
                aria-label="Search doctor applications"
                className={cn(adminInputClass, "pl-10")}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                className="bg-admin-ink hover:bg-admin-ink-soft h-10 gap-1.5 rounded-xl px-4 text-white"
              >
                <Search aria-hidden="true" className="size-3.5" />
                Search
              </Button>
              {search || statusFilter !== "ALL" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setStatusFilter("ALL");
                    setPage(1);
                  }}
                  className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-10 rounded-xl"
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </form>
        </div>

        {visibleApplications.length === 0 ? (
          <AdminEmptyState
            icon={UserCheck}
            title={
              applications.length === 0
                ? "No applications yet"
                : "No applications match your filters"
            }
            description={
              applications.length === 0
                ? "When specialists submit their credentials, they will appear here for review."
                : "Try a different status, clear the search, or inspect another spelling of the applicant's name."
            }
            action={
              search || statusFilter !== "ALL" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setStatusFilter("ALL");
                    setPage(1);
                  }}
                  className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary"
                >
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="space-y-3">
              {visibleApplications.map((application) => {
                const pill = getApplicationPillMeta(application.status);
                const applicant = application.applicant;
                return (
                  <article
                    key={application.id}
                    className="border-admin-line/80 bg-admin-surface hover:border-admin-moss/35 grid gap-4 rounded-2xl border p-4 transition-[border-color,box-shadow,transform] duration-200 hover:shadow-md sm:p-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.05fr)_auto] lg:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <AdminAvatar
                        name={applicant?.name ?? "Applicant"}
                        image={applicant?.image}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-admin-ink truncate text-sm font-semibold">
                            {applicant?.name ?? "Unknown applicant"}
                          </h3>
                          <AdminPill label={pill.label} tone={pill.tone} />
                        </div>
                        <p className="text-admin-muted mt-1 truncate text-xs">
                          {applicant?.email ?? "No email on record"}
                        </p>
                        <p className="text-admin-muted mt-0.5 text-[11px]">
                          {applicant?.phone ?? "No phone on record"}
                        </p>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="text-admin-ink flex items-center gap-1.5 text-xs font-semibold">
                        <Stethoscope
                          aria-hidden="true"
                          className="text-admin-moss size-3.5 shrink-0"
                        />
                        <span className="truncate">
                          {application.specialtyTitle}
                        </span>
                      </p>
                      <p className="text-admin-muted mt-1 text-xs">
                        {application.department} · BMDC{" "}
                        {application.bmdcLicenseNumber}
                      </p>
                      <p className="text-admin-muted mt-0.5 flex items-center gap-1 text-[11px]">
                        <MapPin
                          aria-hidden="true"
                          className="size-3 shrink-0"
                        />
                        <span className="truncate">
                          {application.clinicAffiliation}, {application.city}
                        </span>
                      </p>
                      <p className="text-admin-muted mt-0.5 text-[11px]">
                        {formatMoney(
                          application.consultationFee,
                          "BDT",
                        )}{" "}
                        consultation fee
                      </p>
                    </div>

                    <div className="border-admin-line/70 flex items-center justify-between gap-3 border-t pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                      <p className="text-admin-muted text-[11px]">
                        Submitted {formatDate(application.createdAt)}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openApplication(application)}
                        className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-9 gap-1.5 rounded-xl"
                      >
                        {application.status === "PENDING" ? "Review" : "View"}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5"
                        />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>

            <AdminPagination
              pagination={pagination}
              onPageChange={setPage}
              disabled={isLoading}
            />
          </>
        )}
      </AdminPanel>

      {selectedApplication ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close application review"
            onClick={closeApplication}
            disabled={submitting !== null}
            className="admin-overlay-enter bg-primary/40 fixed inset-0 cursor-default backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-application-review-title"
            className="admin-dialog-enter admin-panel-shadow bg-card border-border relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border shadow-2xl sm:rounded-2xl"
          >
            <div className="border-admin-line bg-admin-surface flex items-start justify-between gap-4 border-b p-5 sm:p-6">
              <div className="min-w-0">
                <p className="text-admin-coral text-[10px] font-bold tracking-[0.2em] uppercase">
                  Application review
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h2
                    id="admin-application-review-title"
                    className="font-heading text-admin-ink truncate text-xl font-bold tracking-[-0.02em]"
                  >
                    {selectedName}
                  </h2>
                  <AdminPill
                    label={
                      getApplicationPillMeta(selectedApplication.status).label
                    }
                    tone={
                      getApplicationPillMeta(selectedApplication.status).tone
                    }
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={closeApplication}
                disabled={submitting !== null}
                aria-label="Close application review"
                className="text-admin-muted hover:bg-secondary hover:text-admin-ink rounded-xl p-2 transition-colors disabled:opacity-40"
              >
                <X aria-hidden="true" className="size-4.5" />
              </button>
            </div>

            <div className="admin-sheet-scroll min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <AdminAvatar
                  name={selectedName}
                  image={selectedApplication.applicant?.image}
                  size="xl"
                />
                <div className="min-w-0">
                  <p className="text-admin-ink text-base font-semibold">
                    {selectedName}
                  </p>
                  <p className="text-admin-muted mt-1 text-xs break-all">
                    {selectedApplication.applicant?.email ??
                      "No email on record"}
                  </p>
                  <div className="text-admin-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {selectedApplication.applicant?.phone ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone aria-hidden="true" className="size-3.5" />
                        {selectedApplication.applicant.phone}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert aria-hidden="true" className="size-3.5" />
                      Account verification:{" "}
                      {selectedApplication.applicant?.operatorVerified
                        ? "Verified"
                        : "Unverified"}
                    </span>
                  </div>
                </div>
              </div>

              <section>
                <h3 className="font-heading text-admin-ink text-base font-bold">
                  Submitted credentials
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <DetailRow
                    label="Department"
                    value={selectedApplication.department}
                  />
                  <DetailRow
                    label="Specialty / qualifications"
                    value={selectedApplication.specialtyTitle}
                  />
                  <DetailRow
                    label="BMDC / license number"
                    value={selectedApplication.bmdcLicenseNumber}
                  />
                  <DetailRow
                    label="Consultation fee"
                    value={formatMoney(
                      selectedApplication.consultationFee,
                      "BDT",
                    )}
                  />
                  <DetailRow
                    label="Clinic / hospital affiliation"
                    value={selectedApplication.clinicAffiliation}
                  />
                  <DetailRow label="City" value={selectedApplication.city} />
                  <DetailRow
                    label="Application ID"
                    value={selectedApplication.id}
                    wide
                  />
                  <DetailRow
                    label="Submitted / reviewed"
                    value={`${formatDateTime(selectedApplication.createdAt)}${
                      selectedApplication.reviewedAt
                        ? ` · Reviewed ${formatDateTime(selectedApplication.reviewedAt)}`
                        : ""
                    }`}
                    wide
                  />
                </dl>
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-heading text-admin-ink text-base font-bold">
                    License document
                  </h3>
                  <FileText
                    aria-hidden="true"
                    className="text-admin-muted size-4"
                  />
                </div>
                <DocumentPreview
                  url={selectedApplication.licenseDocumentUrl}
                  applicantName={selectedName}
                />
              </section>

              {selectedApplication.status === "REJECTED" &&
              selectedApplication.rejectionReason ? (
                <div className="border-destructive/25 bg-destructive/10 rounded-2xl border p-4">
                  <p className="text-destructive text-[10px] font-bold tracking-[0.16em] uppercase">
                    Rejection reason
                  </p>
                  <p className="text-destructive mt-1.5 text-sm leading-relaxed">
                    {selectedApplication.rejectionReason}
                  </p>
                </div>
              ) : null}

              {selectedApplication.status !== "PENDING" ? (
                <div className="border-admin-line flex items-start gap-3 rounded-2xl border border-dashed bg-muted/40 p-4 text-xs leading-relaxed text-admin-muted">
                  <ClipboardCheck
                    aria-hidden="true"
                    className="text-admin-moss mt-0.5 size-4 shrink-0"
                  />
                  <p>
                    This application has already been{" "}
                    {selectedApplication.status === "APPROVED"
                      ? "approved"
                      : "rejected"}
                    . Verification decisions are recorded for audit and cannot be
                    changed from this review panel.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="border-admin-line bg-admin-surface/95 flex flex-col-reverse gap-2 border-t p-4 backdrop-blur sm:flex-row sm:justify-end sm:p-5">
              {selectedApplication.status === "PENDING" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      openDecision("reject", selectedApplication)
                    }
                    disabled={submitting !== null}
                    className="border-destructive/30 text-destructive hover:bg-destructive/10 h-10 rounded-xl"
                  >
                    <XCircle aria-hidden="true" className="size-4" />
                    Reject application
                  </Button>
                  <Button
                    type="button"
                    onClick={() =>
                      openDecision("approve", selectedApplication)
                    }
                    disabled={submitting !== null}
                    className="bg-admin-moss hover:bg-primary/90 h-10 rounded-xl text-white"
                  >
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                    Approve doctor
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeApplication}
                  className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-10 rounded-xl"
                >
                  Close review
                </Button>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {decision ? (
        <ConfirmDialog
          title={
            decision.type === "approve"
              ? `Approve ${decision.application.applicant?.name ?? "this doctor"}?`
              : `Reject ${decision.application.applicant?.name ?? "this application"}?`
          }
          eyebrow={
            decision.type === "approve"
              ? "Credential approval"
              : "Application rejection"
          }
          description={
            decision.type === "approve"
              ? "This will mark the application as approved and grant the applicant verified specialist status on CareNest."
              : "This will mark the application as rejected and keep the applicant unverified. The decision is recorded on the application."
          }
          confirmLabel={
            decision.type === "approve"
              ? "Approve doctor"
              : "Reject application"
          }
          tone={decision.type === "approve" ? "success" : "danger"}
          isSubmitting={submitting !== null}
          onClose={() => {
            if (!submitting) {
              setDecision(null);
              setRejectReason("");
            }
          }}
          onConfirm={() => void submitDecision()}
        >
          {decision.type === "reject" ? (
            <div>
              <label
                htmlFor="admin-reject-reason"
                className="text-admin-ink block text-xs font-semibold"
              >
                Rejection reason{" "}
                <span className="text-admin-muted font-normal">
                  (optional, up to 500 characters)
                </span>
              </label>
              <textarea
                id="admin-reject-reason"
                rows={3}
                maxLength={500}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                disabled={submitting !== null}
                placeholder="For example: the submitted license document is not legible."
                className={cn(adminInputClass, "mt-2 h-auto resize-y py-2.5")}
              />
              <p className="text-admin-muted mt-2 text-[11px]">
                {rejectReason.trim().length}/500 characters
              </p>
            </div>
          ) : (
            <div className="border-admin-line bg-muted/40 flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed">
              <CheckCircle2
                aria-hidden="true"
                className="text-admin-moss mt-0.5 size-4 shrink-0"
              />
              <p className="text-admin-muted">
                {decision.application.applicant?.name ?? "The applicant"} ·{" "}
                {decision.application.specialtyTitle} ·{" "}
                {decision.application.department}
              </p>
            </div>
          )}
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
