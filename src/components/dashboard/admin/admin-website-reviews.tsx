"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  MessageSquareQuote,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  notifyDemoAdminReadOnly,
  useIsDemoAdmin,
} from "@/components/dashboard/admin/admin-shell";
import {
  AdminAvatar,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
  AdminPageHeader,
  AdminPagination,
  AdminPanel,
  AdminPill,
  AdminSkeleton,
  adminInputClass,
  adminSelectClass,
  type AdminPaginationMeta,
  type AdminPillTone,
} from "@/components/dashboard/admin/admin-ui";
import { Button } from "@/components/ui/button";
import {
  approveAdminWebsiteReview,
  deactivateAdminWebsiteReview,
  deleteAdminWebsiteReview,
  listAdminWebsiteReviews,
  reactivateAdminWebsiteReview,
  type AdminWebsiteReview,
  type AdminWebsiteReviewSortBy,
  type WebsiteReviewSortOrder,
  type WebsiteReviewStatus,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

const PAGE_LIMIT = 10;

const DEFAULT_PAGINATION: AdminPaginationMeta = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 0,
};

const STATUS_TABS: Array<{
  value: WebsiteReviewStatus | "ALL";
  label: string;
}> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

type SortOptionValue =
  | "newest"
  | "oldest"
  | "rating-desc"
  | "rating-asc";

const SORT_OPTIONS: Array<{
  value: SortOptionValue;
  label: string;
  sortBy: AdminWebsiteReviewSortBy;
  sortOrder: WebsiteReviewSortOrder;
}> = [
  { value: "newest", label: "Newest first", sortBy: "newest", sortOrder: "desc" },
  { value: "oldest", label: "Oldest first", sortBy: "oldest", sortOrder: "asc" },
  {
    value: "rating-desc",
    label: "Highest rating",
    sortBy: "rating",
    sortOrder: "desc",
  },
  {
    value: "rating-asc",
    label: "Lowest rating",
    sortBy: "rating",
    sortOrder: "asc",
  },
];

function getStatusPill(status: WebsiteReviewStatus): {
  label: string;
  tone: AdminPillTone;
} {
  switch (status) {
    case "ACTIVE":
      return { label: "Active", tone: "success" };
    case "INACTIVE":
      return { label: "Inactive", tone: "neutral" };
    case "PENDING":
    default:
      return { label: "Pending", tone: "warning" };
  }
}

export function AdminWebsiteReviews() {
  const isDemoAdmin = useIsDemoAdmin();
  const [reviews, setReviews] = useState<AdminWebsiteReview[]>([]);
  const [pagination, setPagination] =
    useState<AdminPaginationMeta>(DEFAULT_PAGINATION);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    active: 0,
    inactive: 0,
  });

  const [statusFilter, setStatusFilter] = useState<WebsiteReviewStatus | "ALL">(
    "ALL",
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortOption, setSortOption] = useState<SortOptionValue>("newest");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminWebsiteReview | null>(
    null,
  );

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setLoadError(null);

      const selectedSort =
        SORT_OPTIONS.find((opt) => opt.value === sortOption) ?? SORT_OPTIONS[0];

      try {
        const [listRes, totalRes, pendingRes, activeRes, inactiveRes] =
          await Promise.all([
            listAdminWebsiteReviews({
              ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
              ...(debouncedSearch ? { search: debouncedSearch } : {}),
              page,
              limit: PAGE_LIMIT,
              sortBy: selectedSort.sortBy,
              sortOrder: selectedSort.sortOrder,
              signal: controller.signal,
            }),
            listAdminWebsiteReviews({ limit: 1, signal: controller.signal }),
            listAdminWebsiteReviews({
              status: "PENDING",
              limit: 1,
              signal: controller.signal,
            }),
            listAdminWebsiteReviews({
              status: "ACTIVE",
              limit: 1,
              signal: controller.signal,
            }),
            listAdminWebsiteReviews({
              status: "INACTIVE",
              limit: 1,
              signal: controller.signal,
            }),
          ]);

        setReviews(listRes.reviews);
        setPagination(listRes.pagination);
        setCounts({
          total: totalRes.pagination.total,
          pending: pendingRes.pagination.total,
          active: activeRes.pagination.total,
          inactive: inactiveRes.pagination.total,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load website reviews right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [statusFilter, debouncedSearch, sortOption, page, refreshTick]);

  async function handleModeration(
    review: AdminWebsiteReview,
    action: "approve" | "deactivate" | "reactivate",
  ) {
    if (busyId) return;
    if (isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }
    setBusyId(review.id);
    try {
      if (action === "approve") {
        await approveAdminWebsiteReview(review.id);
        toast.success("Review approved", {
          description: `${review.reviewerName}'s review is now active on the homepage.`,
        });
      } else if (action === "deactivate") {
        await deactivateAdminWebsiteReview(review.id);
        toast.success("Review deactivated", {
          description: `${review.reviewerName}'s review is now hidden from public view.`,
        });
      } else {
        await reactivateAdminWebsiteReview(review.id);
        toast.success("Review reactivated", {
          description: `${review.reviewerName}'s review is active again.`,
        });
      }
      refresh();
    } catch (err) {
      toast.error("Action failed", {
        description:
          err instanceof Error ? err.message : "Could not update review status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || busyId) return;
    if (isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }
    const target = deleteTarget;
    setBusyId(target.id);
    try {
      await deleteAdminWebsiteReview(target.id);
      toast.success("Review permanently deleted", {
        description: `Removed ${target.reviewerName}'s review from MongoDB.`,
      });
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      toast.error("Delete failed", {
        description:
          err instanceof Error ? err.message : "Could not delete review.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Moderation"
        title="Website Reviews"
        description="Approve, deactivate, reactivate, or permanently remove CareNest platform reviews submitted by patients and doctors."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refresh}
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
        }
      />

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="admin-panel-shadow border-border bg-card rounded-2xl border p-4 sm:p-5">
          <p className="text-muted-foreground text-xs font-medium">
            Total Reviews
          </p>
          <p className="font-heading text-primary mt-1.5 text-2xl font-bold tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="admin-panel-shadow border-border bg-card rounded-2xl border p-4 sm:p-5">
          <p className="text-xs font-medium text-amber-700">Pending Approval</p>
          <p className="font-heading mt-1.5 text-2xl font-bold text-amber-800 tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="admin-panel-shadow border-border bg-card rounded-2xl border p-4 sm:p-5">
          <p className="text-accent text-xs font-medium">Active (Public)</p>
          <p className="font-heading text-primary mt-1.5 text-2xl font-bold tabular-nums">
            {counts.active}
          </p>
        </div>
        <div className="admin-panel-shadow border-border bg-card rounded-2xl border p-4 sm:p-5">
          <p className="text-muted-foreground text-xs font-medium">Inactive</p>
          <p className="font-heading text-primary mt-1.5 text-2xl font-bold tabular-nums">
            {counts.inactive}
          </p>
        </div>
      </div>

      {/* Filters & Review List */}
      <AdminPanel
        title="Platform Review Queue"
        description="Filter by moderation status, search reviewer names or feedback, and manage visibility."
      >
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter website reviews by status"
            className="flex flex-wrap gap-1.5"
          >
            {STATUS_TABS.map((tab) => {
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
                    "rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-primary border",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-3 left-3 size-4"
              />
              <input
                type="search"
                aria-label="Search reviews by name or message"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reviewer or message..."
                className={cn(adminInputClass, "pl-9 sm:w-64")}
              />
            </div>

            <select
              aria-label="Sort website reviews"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as SortOptionValue);
                setPage(1);
              }}
              className={adminSelectClass}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3" aria-label="Loading website reviews">
            {[1, 2, 3].map((n) => (
              <AdminSkeleton key={n} className="h-28 w-full" />
            ))}
          </div>
        ) : loadError ? (
          <AdminErrorState message={loadError} onRetry={refresh} />
        ) : reviews.length === 0 ? (
          <AdminEmptyState
            icon={MessageSquareQuote}
            title="No website reviews found"
            description={
              debouncedSearch || statusFilter !== "ALL"
                ? "Try clearing your search or switching status filters."
                : "Submitted CareNest platform reviews from patients and doctors will appear here."
            }
          />
        ) : (
          <>
            <div className="space-y-3">
              {reviews.map((review) => {
                const pill = getStatusPill(review.status);
                const roleLabel =
                  review.reviewerRole === "OPERATOR" ? "Doctor" : "Patient";
                const isBusy = busyId === review.id;

                return (
                  <article
                    key={review.id}
                    className="border-border bg-muted/25 space-y-3 rounded-2xl border p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <AdminAvatar
                          name={review.reviewerName}
                          image={review.reviewerImage}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-primary truncate text-sm font-bold">
                              {review.reviewerName}
                            </h3>
                            <AdminPill
                              label={roleLabel}
                              tone="info"
                              withDot={false}
                            />
                            <AdminPill label={pill.label} tone={pill.tone} />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                            <span
                              aria-label={`${review.rating} out of 5 stars`}
                              className="inline-flex items-center gap-0.5 text-amber-500"
                            >
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  aria-hidden="true"
                                  className={cn(
                                    "size-3.5",
                                    star <= review.rating
                                      ? "fill-amber-400 text-amber-500"
                                      : "text-muted-foreground/40",
                                  )}
                                />
                              ))}
                            </span>
                            <span className="text-muted-foreground">
                              Submitted{" "}
                              {new Date(review.createdAt).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                },
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {review.status === "PENDING" ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={Boolean(busyId)}
                            onClick={() =>
                              void handleModeration(review, "approve")
                            }
                            className="h-8 gap-1.5 text-xs"
                          >
                            {isBusy ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <CheckCircle2
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            )}
                            Approve
                          </Button>
                        ) : null}

                        {review.status === "ACTIVE" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={Boolean(busyId)}
                            onClick={() =>
                              void handleModeration(review, "deactivate")
                            }
                            className="h-8 gap-1.5 text-xs"
                          >
                            {isBusy ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <PowerOff
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            )}
                            Deactivate
                          </Button>
                        ) : null}

                        {review.status === "INACTIVE" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={Boolean(busyId)}
                            onClick={() =>
                              void handleModeration(review, "reactivate")
                            }
                            className="h-8 gap-1.5 text-xs"
                          >
                            {isBusy ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <Power aria-hidden="true" className="size-3.5" />
                            )}
                            Reactivate
                          </Button>
                        ) : null}

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={Boolean(busyId)}
                          onClick={() => setDeleteTarget(review)}
                          className="border-destructive/30 text-destructive hover:bg-destructive/10 h-8 gap-1.5 text-xs"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>

                    <p className="border-border bg-background text-foreground rounded-xl border p-3.5 text-xs leading-relaxed sm:text-sm">
                      {review.message}
                    </p>
                  </article>
                );
              })}
            </div>

            <AdminPagination
              pagination={pagination}
              onPageChange={(nextPage) => setPage(nextPage)}
              disabled={isLoading || Boolean(busyId)}
            />
          </>
        )}
      </AdminPanel>

      {deleteTarget ? (
        <AdminModal
          eyebrow="Permanent Deletion"
          title="Delete this website review?"
          description="This action permanently removes the review document from MongoDB and cannot be undone."
          onClose={() => {
            if (!busyId) setDeleteTarget(null);
          }}
          closeDisabled={Boolean(busyId)}
          size="sm"
          footer={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(busyId)}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={Boolean(busyId)}
                onClick={() => void handleConfirmDelete()}
                className="gap-1.5"
              >
                {busyId === deleteTarget.id ? (
                  <>
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-3.5 animate-spin"
                    />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Delete Permanently
                  </>
                )}
              </Button>
            </div>
          }
        >
          <div className="border-border bg-muted/30 space-y-2 rounded-xl border p-3.5 text-xs">
            <p className="text-primary font-semibold">
              {deleteTarget.reviewerName} (
              {deleteTarget.reviewerRole === "OPERATOR" ? "Doctor" : "Patient"})
            </p>
            <p className="text-muted-foreground leading-relaxed">
              &ldquo;{deleteTarget.message}&rdquo;
            </p>
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}
