"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Ban,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  DollarSign,
  ExternalLink,
  Eye,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import {
  SectionCard,
  StatusBadge,
  SummaryCard,
  type BadgeTone,
} from "@/components/dashboard/dashboard-ui";
import { Button } from "@/components/ui/button";
import {
  approveDoctorApplication,
  getAdminOverview,
  listAdminTransactions,
  listAdminUsers,
  listDoctorApplications,
  rejectDoctorApplication,
  setAdminDoctorVerification,
  setAdminUserSuspension,
  updateAdminUserRole,
  type AdminAccountStatus,
  type AdminOverview,
  type AdminUser,
  type AppointmentStatus,
  type DoctorApplication,
  type DoctorApplicationStatus,
  type PaymentRecord,
  type UserRole,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

type StatusFilter = "ALL" | DoctorApplicationStatus;
type TransactionStatusFilter = "" | PaymentRecord["status"];

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

const ROLE_OPTIONS: UserRole[] = ["USER", "OPERATOR", "ADMIN"];

const ROLE_LABELS: Record<UserRole, string> = {
  USER: "Patient",
  OPERATOR: "Doctor / Specialist",
  ADMIN: "Administrator",
};

const PAYMENT_STATUS_FILTERS: {
  value: TransactionStatusFilter;
  label: string;
}[] = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
  { value: "FAILED", label: "Failed" },
  { value: "EXPIRED", label: "Expired" },
  { value: "REFUNDED", label: "Refunded" },
];

function getApplicationBadge(status: DoctorApplicationStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "APPROVED":
      return { label: "Approved", tone: "completed" };
    case "REJECTED":
      return { label: "Rejected", tone: "cancelled" };
    case "PENDING":
    default:
      return { label: "Pending", tone: "pending" };
  }
}

function getAppointmentBadge(status: AppointmentStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed", tone: "confirmed" };
    case "IN_PROGRESS":
      return { label: "In Progress", tone: "confirmed" };
    case "COMPLETED":
      return { label: "Completed", tone: "completed" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "cancelled" };
    case "EXPIRED":
      return { label: "Expired", tone: "cancelled" };
    case "PENDING_PAYMENT":
      return { label: "Pending Payment", tone: "pending" };
    case "PENDING":
    default:
      return { label: "Pending", tone: "pending" };
  }
}

function getPaymentBadge(status: PaymentRecord["status"]): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "PAID":
      return { label: "Paid", tone: "completed" };
    case "PENDING":
      return { label: "Pending", tone: "pending" };
    case "FAILED":
      return { label: "Failed", tone: "cancelled" };
    case "EXPIRED":
      return { label: "Expired", tone: "cancelled" };
    case "REFUNDED":
    default:
      return { label: "Refunded", tone: "cancelled" };
  }
}

function formatDate(iso: string | null): string {
  if (!iso) {
    return "—";
  }

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(iso: string | null): string {
  if (!iso) {
    return "—";
  }

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatMoney(amount: number, currency: string): string {
  const code = (currency || "BDT").toUpperCase();
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `${code} ${formatted}`;
}

function formatMode(mode: string | null | undefined): string {
  if (mode === "ONLINE") {
    return "Online";
  }
  if (mode === "IN_PERSON") {
    return "In Person";
  }
  return mode || "—";
}

function PaginationControls({
  pagination,
  onPageChange,
  disabled,
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  const totalPages = Math.max(1, pagination.totalPages);
  const canGoPrevious = pagination.page > 1;
  const canGoNext =
    pagination.totalPages > 0 && pagination.page < pagination.totalPages;

  return (
    <div className="border-border mt-4 flex flex-col gap-2 border-t pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground">
        Page {pagination.page} of {totalPages} · {pagination.total} total
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={disabled || !canGoPrevious}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={disabled || !canGoNext}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

export function AdminDashboard({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  const searchParams = useSearchParams();
  const activeSectionParam = searchParams.get("section");

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [applications, setApplications] = useState<DoctorApplication[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [isLoadingApps, setIsLoadingApps] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedApplication, setSelectedApplication] =
    useState<DoctorApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submittingAction, setSubmittingAction] = useState<
    "approve" | "reject" | null
  >(null);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPagination, setUsersPagination] =
    useState<PaginationMeta>(EMPTY_PAGINATION);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearchInput, setUserSearchInput] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | "">("");
  const [userStatusFilter, setUserStatusFilter] = useState<
    AdminAccountStatus | ""
  >("");
  const [usersPage, setUsersPage] = useState(1);
  const [usersRefreshKey, setUsersRefreshKey] = useState(0);
  const [userActionKey, setUserActionKey] = useState<string | null>(null);

  const [transactions, setTransactions] = useState<PaymentRecord[]>([]);
  const [transactionsPagination, setTransactionsPagination] =
    useState<PaginationMeta>(EMPTY_PAGINATION);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [transactionsError, setTransactionsError] = useState<string | null>(
    null,
  );
  const [transactionSearchInput, setTransactionSearchInput] = useState("");
  const [transactionSearch, setTransactionSearch] = useState("");
  const [transactionStatusFilter, setTransactionStatusFilter] =
    useState<TransactionStatusFilter>("");
  const [transactionsPage, setTransactionsPage] = useState(1);
  const [transactionsRefreshKey, setTransactionsRefreshKey] = useState(0);

  const loadOverview = useCallback(async () => {
    setIsLoadingOverview(true);
    setOverviewError(null);

    try {
      const data = await getAdminOverview();
      setOverview(data);
    } catch (error) {
      setOverviewError(
        error instanceof Error
          ? error.message
          : "Failed to load platform analytics.",
      );
    } finally {
      setIsLoadingOverview(false);
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setIsLoadingApps(true);
    setLoadError(null);

    try {
      const items = await listDoctorApplications();
      setApplications(items);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Failed to load doctor applications.",
      );
    } finally {
      setIsLoadingApps(false);
    }
  }, []);

  const refreshUsers = useCallback(() => {
    setUsersRefreshKey((key) => key + 1);
  }, []);

  const refreshTransactions = useCallback(() => {
    setTransactionsRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialOverview() {
      try {
        const data = await getAdminOverview();
        if (!cancelled) {
          setOverview(data);
          setOverviewError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setOverviewError(
            error instanceof Error
              ? error.message
              : "Failed to load platform analytics.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingOverview(false);
        }
      }
    }

    async function fetchInitialApplications() {
      try {
        const items = await listDoctorApplications();
        if (!cancelled) {
          setApplications(items);
          setLoadError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Failed to load doctor applications.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingApps(false);
        }
      }
    }

    void fetchInitialOverview();
    void fetchInitialApplications();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeSectionParam) {
      return;
    }

    const target = document.getElementById(activeSectionParam);
    if (!target) {
      return;
    }

    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);

    return () => window.clearTimeout(timer);
  }, [activeSectionParam]);

  useEffect(() => {
    let cancelled = false;

    async function fetchUsers() {
      setIsLoadingUsers(true);
      setUsersError(null);

      try {
        const result = await listAdminUsers({
          search: userSearch,
          role: userRoleFilter,
          accountStatus: userStatusFilter,
          page: usersPage,
          limit: 10,
        });

        if (!cancelled) {
          setUsers(result.users);
          setUsersPagination(result.pagination);
        }
      } catch (error) {
        if (!cancelled) {
          setUsersError(
            error instanceof Error
              ? error.message
              : "Failed to load platform users.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingUsers(false);
        }
      }
    }

    void fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [
    userSearch,
    userRoleFilter,
    userStatusFilter,
    usersPage,
    usersRefreshKey,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function fetchTransactions() {
      setIsLoadingTransactions(true);
      setTransactionsError(null);

      try {
        const result = await listAdminTransactions({
          search: transactionSearch,
          status: transactionStatusFilter,
          page: transactionsPage,
          limit: 10,
        });

        if (!cancelled) {
          setTransactions(result.transactions);
          setTransactionsPagination(result.pagination);
        }
      } catch (error) {
        if (!cancelled) {
          setTransactionsError(
            error instanceof Error
              ? error.message
              : "Failed to load transactions.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingTransactions(false);
        }
      }
    }

    void fetchTransactions();

    return () => {
      cancelled = true;
    };
  }, [
    transactionSearch,
    transactionStatusFilter,
    transactionsPage,
    transactionsRefreshKey,
  ]);

  const counts = useMemo(() => {
    return {
      ALL: applications.length,
      PENDING: applications.filter((a) => a.status === "PENDING").length,
      APPROVED: applications.filter((a) => a.status === "APPROVED").length,
      REJECTED: applications.filter((a) => a.status === "REJECTED").length,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    if (statusFilter === "ALL") {
      return applications;
    }
    return applications.filter((item) => item.status === statusFilter);
  }, [applications, statusFilter]);

  const topSpecialties = overview?.topSpecialties ?? [];
  const maxSpecialtyCount = Math.max(
    1,
    ...topSpecialties.map((specialty) => specialty.appointmentCount),
  );
  const recentAppointments = overview?.recentAppointments ?? [];

  function openInspect(application: DoctorApplication) {
    setSelectedApplication(application);
    setRejectionReason(application.rejectionReason ?? "");
  }

  function closeInspect() {
    if (submittingAction) {
      return;
    }
    setSelectedApplication(null);
    setRejectionReason("");
  }

  async function handleApprove(application: DoctorApplication) {
    if (submittingAction) {
      return;
    }

    setSubmittingAction("approve");
    try {
      const updated = await approveDoctorApplication(application.id);
      setApplications((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedApplication(updated);
      toast.success("Doctor application approved", {
        description: `${updated.applicant?.name ?? "Doctor"} is now a verified specialist.`,
      });
      void loadOverview();
      refreshUsers();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not approve application.";
      toast.error("Approval failed", { description: message });
    } finally {
      setSubmittingAction(null);
    }
  }

  async function handleReject(application: DoctorApplication) {
    if (submittingAction) {
      return;
    }

    setSubmittingAction("reject");
    try {
      const updated = await rejectDoctorApplication(
        application.id,
        rejectionReason,
      );
      setApplications((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedApplication(updated);
      toast.success("Doctor application rejected", {
        description: `${updated.applicant?.name ?? "Applicant"} remains unverified.`,
      });
      void loadOverview();
      refreshUsers();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not reject application.";
      toast.error("Rejection failed", { description: message });
    } finally {
      setSubmittingAction(null);
    }
  }

  async function handleRoleChange(user: AdminUser, nextRole: UserRole) {
    if (nextRole === user.role || userActionKey) {
      return;
    }

    setUserActionKey(`${user.id}:role`);
    try {
      const updated = await updateAdminUserRole(user.id, nextRole);
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success("User role updated", {
        description: `${updated.name} is now ${ROLE_LABELS[updated.role]}.`,
      });
      refreshUsers();
      void loadOverview();
    } catch (error) {
      toast.error("Role update failed", {
        description:
          error instanceof Error
            ? error.message
            : "Could not update user role.",
      });
    } finally {
      setUserActionKey(null);
    }
  }

  async function handleVerificationToggle(user: AdminUser) {
    const nextVerified = !user.operatorVerified;
    if (userActionKey) {
      return;
    }

    setUserActionKey(`${user.id}:verification`);
    try {
      const updated = await setAdminDoctorVerification(user.id, nextVerified);
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        nextVerified ? "Doctor verified" : "Doctor verification removed",
        {
          description: `${updated.name} is now ${nextVerified ? "verified" : "unverified"}.`,
        },
      );
      refreshUsers();
      void loadOverview();
    } catch (error) {
      toast.error("Verification update failed", {
        description:
          error instanceof Error
            ? error.message
            : "Could not update doctor verification.",
      });
    } finally {
      setUserActionKey(null);
    }
  }

  async function handleSuspensionToggle(user: AdminUser) {
    const nextSuspended = !user.suspended;
    if (userActionKey) {
      return;
    }

    setUserActionKey(`${user.id}:suspension`);
    try {
      const updated = await setAdminUserSuspension(user.id, nextSuspended);
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        nextSuspended ? "Account suspended" : "Account reactivated",
        {
          description: nextSuspended
            ? `${updated.name} can no longer sign in or access CareNest.`
            : `${updated.name} can sign in to CareNest again.`,
        },
      );
      refreshUsers();
      void loadOverview();
    } catch (error) {
      toast.error(nextSuspended ? "Suspension failed" : "Reactivation failed", {
        description:
          error instanceof Error
            ? error.message
            : "Could not update account status.",
      });
    } finally {
      setUserActionKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="border-border bg-card rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              CareNest Platform Administration
            </span>
            <h1 className="font-heading text-primary mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Welcome, {userName}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Review specialist verification requests, manage user access, and
              monitor platform-wide analytics and transactions.
            </p>
          </div>
          <div className="bg-secondary/70 border-border rounded-xl border px-4 py-3 text-xs sm:text-right">
            <p className="text-muted-foreground font-medium">Admin Account</p>
            <p className="text-primary mt-0.5 truncate font-semibold">
              {userEmail}
            </p>
          </div>
        </div>
      </div>

      {overviewError ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-sm text-destructive">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{overviewError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Users"
          value={
            isLoadingOverview && !overview
              ? "—"
              : String(overview?.totalUsers ?? 0)
          }
          subtitle={
            overview
              ? `${overview.totalPatients} patients · ${overview.totalDoctors} doctors · ${overview.suspendedUsers} suspended`
              : "Loading platform users..."
          }
          icon={Users}
        />
        <SummaryCard
          title="Pending Applications"
          value={
            isLoadingOverview && !overview
              ? "—"
              : String(overview?.pendingApplications ?? 0)
          }
          subtitle={
            overview
              ? `${overview.verifiedDoctors} verified doctors`
              : "Loading verification queue..."
          }
          icon={UserCheck}
          tone="accent"
        />
        <SummaryCard
          title="Active Appointments"
          value={
            isLoadingOverview && !overview
              ? "—"
              : String(overview?.activeAppointments ?? 0)
          }
          subtitle={
            overview
              ? `${overview.totalAppointments} total · ${overview.completedAppointments} completed`
              : "Loading appointment activity..."
          }
          icon={CalendarCheck}
        />
        <SummaryCard
          title="Total Revenue"
          value={
            isLoadingOverview && !overview
              ? "—"
              : formatMoney(
                  overview?.totalRevenue ?? 0,
                  overview?.currency ?? "bdt",
                )
          }
          subtitle={
            overview
              ? `${overview.paidTransactions} paid transactions`
              : "Loading revenue analytics..."
          }
          icon={DollarSign}
          tone="accent"
        />
      </div>

      {/* Doctor Verification Overview + Top Specialties */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            id="verification"
            title="Doctor Verification Queue"
            description="Inspect submitted credentials and approve or reject specialist applications"
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadApplications()}
                disabled={isLoadingApps}
                className="gap-1.5"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn(
                    "size-3.5",
                    isLoadingApps && "animate-spin motion-reduce:animate-none",
                  )}
                />
                Refresh
              </Button>
            }
          >
            {/* Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter applications by status"
              className="mb-4 flex flex-wrap gap-2"
            >
              {STATUS_FILTERS.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.value)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-primary",
                    )}
                  >
                    {tab.label} ({counts[tab.value]})
                  </button>
                );
              })}
            </div>

            {isLoadingApps ? (
              <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Loading doctor applications...
              </div>
            ) : loadError ? (
              <div
                role="alert"
                className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-2.5 text-sm text-destructive">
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
                  onClick={() => void loadApplications()}
                >
                  Retry
                </Button>
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
                <UserCheck
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-8"
                />
                <p className="text-primary mt-2 text-sm font-semibold">
                  No applications found
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {statusFilter === "ALL"
                    ? "No doctor applications have been submitted yet."
                    : `There are currently no ${statusFilter.toLowerCase()} applications.`}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredApplications.map((doc) => {
                  const badge = getApplicationBadge(doc.status);
                  return (
                    <div
                      key={doc.id}
                      className="border-border bg-muted/40 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-primary truncate text-sm font-semibold">
                            {doc.applicant?.name ?? "Unknown Applicant"}
                          </p>
                          <StatusBadge label={badge.label} tone={badge.tone} />
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {doc.specialtyTitle} · {doc.department} · BMDC{" "}
                          {doc.bmdcLicenseNumber}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {doc.clinicAffiliation}, {doc.city} · Fee{" "}
                          {doc.consultationFee} BDT · Submitted{" "}
                          {formatDate(doc.createdAt)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openInspect(doc)}
                        className="w-full shrink-0 gap-1.5 sm:w-auto"
                      >
                        <Eye aria-hidden="true" className="size-3.5" />
                        Inspect
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        <div>
          <SectionCard
            id="specialties"
            title="Top Specialties"
            description="Appointment volume by department"
            action={
              <BarChart3
                aria-hidden="true"
                className="text-accent size-5 shrink-0"
              />
            }
          >
            {isLoadingOverview && !overview ? (
              <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Loading specialties...
              </div>
            ) : topSpecialties.length === 0 ? (
              <div className="border-border bg-muted/30 rounded-xl border border-dashed p-6 text-center">
                <Stethoscope
                  aria-hidden="true"
                  className="text-muted-foreground mx-auto size-7"
                />
                <p className="text-primary mt-2 text-sm font-semibold">
                  No specialty activity yet
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Specialty rankings appear after doctor appointments are
                  booked.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {topSpecialties.map((specialty, index) => {
                  const width = Math.max(
                    8,
                    Math.round(
                      (specialty.appointmentCount / maxSpecialtyCount) * 100,
                    ),
                  );

                  return (
                    <div key={specialty.department}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-primary truncate text-xs font-semibold sm:text-sm">
                          {index + 1}. {specialty.department}
                        </p>
                        <p className="text-muted-foreground shrink-0 text-xs">
                          {specialty.appointmentCount} appointment
                          {specialty.appointmentCount === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="bg-muted mt-1.5 h-2 overflow-hidden rounded-full">
                        <div
                          className="bg-accent h-full rounded-full"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <p className="text-muted-foreground mt-1 text-[11px]">
                        {specialty.doctorCount} doctor
                        {specialty.doctorCount === 1 ? "" : "s"} with
                        appointments
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      {/* Users & Roles */}
      <SectionCard
        id="users"
        title="Users & Roles"
        description="Manage platform roles, toggle specialist verification badges, and suspend or reactivate accounts"
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshUsers}
            disabled={isLoadingUsers}
            className="gap-1.5"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn(
                "size-3.5",
                isLoadingUsers && "animate-spin motion-reduce:animate-none",
              )}
            />
            Refresh
          </Button>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setUserSearch(userSearchInput.trim());
            setUsersPage(1);
          }}
          className="border-border bg-muted/30 mb-4 flex flex-col gap-3 rounded-xl border p-3 lg:flex-row lg:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
            />
            <input
              type="search"
              value={userSearchInput}
              onChange={(event) => setUserSearchInput(event.target.value)}
              placeholder="Search by name, email, or phone"
              aria-label="Search users"
              className="border-input bg-background text-foreground placeholder:text-muted-foreground/70 h-9 w-full rounded-lg border pr-3 pl-8 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={userRoleFilter}
              onChange={(event) => {
                setUserRoleFilter(event.target.value as UserRole | "");
                setUsersPage(1);
              }}
              aria-label="Filter users by role"
              className="border-input bg-background text-foreground h-9 rounded-lg border px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm"
            >
              <option value="">All roles</option>
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <select
              value={userStatusFilter}
              onChange={(event) => {
                setUserStatusFilter(
                  event.target.value as AdminAccountStatus | "",
                );
                setUsersPage(1);
              }}
              aria-label="Filter users by account status"
              className="border-input bg-background text-foreground h-9 rounded-lg border px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm"
            >
              <option value="">All accounts</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
              >
                <Search aria-hidden="true" className="size-3.5" />
                Search
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => {
                  setUserSearchInput("");
                  setUserSearch("");
                  setUserRoleFilter("");
                  setUserStatusFilter("");
                  setUsersPage(1);
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        </form>

        {isLoadingUsers ? (
          <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Loading platform users...
          </div>
        ) : usersError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5 text-sm text-destructive">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{usersError}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refreshUsers}
            >
              Retry
            </Button>
          </div>
        ) : users.length === 0 ? (
          <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
            <Users
              aria-hidden="true"
              className="text-muted-foreground mx-auto size-8"
            />
            <p className="text-primary mt-2 text-sm font-semibold">
              No users found
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Try adjusting your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                    <th className="py-2.5 pr-3">User</th>
                    <th className="py-2.5 pr-3">Role</th>
                    <th className="py-2.5 pr-3">Verification</th>
                    <th className="py-2.5 pr-3">Account</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {users.map((user) => {
                    const isSelf =
                      user.email.toLowerCase() === userEmail.toLowerCase();
                    const isBusy = userActionKey !== null;
                    const isRoleAction = userActionKey === `${user.id}:role`;
                    const isVerificationAction =
                      userActionKey === `${user.id}:verification`;
                    const isSuspensionAction =
                      userActionKey === `${user.id}:suspension`;

                    return (
                      <tr key={user.id}>
                        <td className="py-3 pr-3">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0">
                              <p className="text-primary flex flex-wrap items-center gap-1.5 font-semibold">
                                <span className="truncate">{user.name}</span>
                                {isSelf ? (
                                  <span className="bg-secondary text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                                    You
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-muted-foreground truncate text-xs">
                                {user.email}
                              </p>
                              <p className="text-muted-foreground text-[11px]">
                                {user.phone ? `${user.phone} · ` : ""}
                                Joined {formatDate(user.createdAt)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <select
                              value={user.role}
                              onChange={(event) =>
                                void handleRoleChange(
                                  user,
                                  event.target.value as UserRole,
                                )
                              }
                              disabled={isBusy || isSelf}
                              aria-label={`Role for ${user.name}`}
                              className="border-input bg-background text-foreground h-8 rounded-lg border px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {ROLE_OPTIONS.map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </option>
                              ))}
                            </select>
                            {isRoleAction ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="text-muted-foreground size-3.5 animate-spin motion-reduce:animate-none"
                              />
                            ) : null}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          {user.role === "OPERATOR" ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge
                                label={
                                  user.operatorVerified
                                    ? "Verified"
                                    : "Unverified"
                                }
                                tone={
                                  user.operatorVerified
                                    ? "completed"
                                    : "pending"
                                }
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  void handleVerificationToggle(user)
                                }
                                disabled={isBusy}
                                className="h-7 gap-1 px-2 text-[11px]"
                              >
                                {isVerificationAction ? (
                                  <LoaderCircle
                                    aria-hidden="true"
                                    className="size-3 animate-spin motion-reduce:animate-none"
                                  />
                                ) : user.operatorVerified ? (
                                  <XCircle
                                    aria-hidden="true"
                                    className="size-3"
                                  />
                                ) : (
                                  <CheckCircle2
                                    aria-hidden="true"
                                    className="size-3"
                                  />
                                )}
                                {user.operatorVerified ? "Unverify" : "Verify"}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">
                              Not applicable
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-3">
                          <StatusBadge
                            label={user.suspended ? "Suspended" : "Active"}
                            tone={user.suspended ? "cancelled" : "completed"}
                          />
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleSuspensionToggle(user)}
                            disabled={isBusy || isSelf || user.role === "ADMIN"}
                            title={
                              user.role === "ADMIN"
                                ? "Administrator accounts cannot be suspended"
                                : isSelf
                                  ? "You cannot suspend your own account"
                                  : undefined
                            }
                            className={cn(
                              "h-8 gap-1.5 text-xs",
                              user.suspended
                                ? "border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                                : "border-destructive/40 text-destructive hover:bg-destructive/10",
                            )}
                          >
                            {isSuspensionAction ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin motion-reduce:animate-none"
                              />
                            ) : user.suspended ? (
                              <RotateCcw
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            ) : (
                              <Ban aria-hidden="true" className="size-3.5" />
                            )}
                            {user.suspended ? "Reactivate" : "Suspend"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationControls
              pagination={usersPagination}
              onPageChange={setUsersPage}
              disabled={isLoadingUsers || userActionKey !== null}
            />
          </>
        )}
      </SectionCard>

      {/* Recent Appointments */}
      <SectionCard
        id="appointments"
        title="Recent Appointments"
        description="Latest bookings across all specialties on the platform"
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
            disabled={isLoadingOverview}
            className="gap-1.5"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn(
                "size-3.5",
                isLoadingOverview && "animate-spin motion-reduce:animate-none",
              )}
            />
            Refresh Analytics
          </Button>
        }
      >
        {isLoadingOverview && !overview ? (
          <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Loading recent appointments...
          </div>
        ) : recentAppointments.length === 0 ? (
          <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
            <CalendarCheck
              aria-hidden="true"
              className="text-muted-foreground mx-auto size-8"
            />
            <p className="text-primary mt-2 text-sm font-semibold">
              No appointments yet
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Platform bookings will appear here as patients book consultations.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                  <th className="py-2.5 pr-3">Patient / Doctor</th>
                  <th className="py-2.5 pr-3">Schedule</th>
                  <th className="py-2.5 pr-3">Mode</th>
                  <th className="py-2.5 pr-3">Fee</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {recentAppointments.map((appointment) => {
                  const badge = getAppointmentBadge(appointment.status);

                  return (
                    <tr key={appointment.id}>
                      <td className="py-3 pr-3">
                        <p className="text-primary font-semibold">
                          {appointment.patientName}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {appointment.doctorName}
                        </p>
                      </td>
                      <td className="text-foreground py-3 pr-3 text-xs">
                        <p>{formatDate(appointment.date)}</p>
                        <p className="text-muted-foreground">
                          {appointment.startTime} – {appointment.endTime}
                        </p>
                      </td>
                      <td className="text-muted-foreground py-3 pr-3 text-xs">
                        {formatMode(appointment.mode)}
                      </td>
                      <td className="text-primary py-3 pr-3 text-xs font-semibold whitespace-nowrap">
                        {appointment.consultationFee} BDT
                      </td>
                      <td className="py-3 text-right">
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Transaction Audit */}
      <SectionCard
        id="transactions"
        title="Transaction Audit"
        description="Monitor all payment records processed through the payment gateway"
        action={
          <CreditCard
            aria-hidden="true"
            className="text-accent size-5 shrink-0"
          />
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setTransactionSearch(transactionSearchInput.trim());
            setTransactionsPage(1);
          }}
          className="border-border bg-muted/30 mb-4 flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
            />
            <input
              type="search"
              value={transactionSearchInput}
              onChange={(event) =>
                setTransactionSearchInput(event.target.value)
              }
              placeholder="Search transaction or Stripe reference"
              aria-label="Search transactions"
              className="border-input bg-background text-foreground placeholder:text-muted-foreground/70 h-9 w-full rounded-lg border pr-3 pl-8 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={transactionStatusFilter}
              onChange={(event) => {
                setTransactionStatusFilter(
                  event.target.value as TransactionStatusFilter,
                );
                setTransactionsPage(1);
              }}
              aria-label="Filter transactions by status"
              className="border-input bg-background text-foreground h-9 rounded-lg border px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 sm:text-sm"
            >
              {PAYMENT_STATUS_FILTERS.map((option) => (
                <option key={option.value || "ALL"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
              >
                <Search aria-hidden="true" className="size-3.5" />
                Search
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => {
                  setTransactionSearchInput("");
                  setTransactionSearch("");
                  setTransactionStatusFilter("");
                  setTransactionsPage(1);
                }}
              >
                Reset
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
                onClick={refreshTransactions}
                disabled={isLoadingTransactions}
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn(
                    "size-3.5",
                    isLoadingTransactions &&
                      "animate-spin motion-reduce:animate-none",
                  )}
                />
                Refresh
              </Button>
            </div>
          </div>
        </form>

        {isLoadingTransactions ? (
          <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            Loading transaction records...
          </div>
        ) : transactionsError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5 text-sm text-destructive">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{transactionsError}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refreshTransactions}
            >
              Retry
            </Button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="border-border bg-muted/30 rounded-xl border border-dashed p-8 text-center">
            <CreditCard
              aria-hidden="true"
              className="text-muted-foreground mx-auto size-8"
            />
            <p className="text-primary mt-2 text-sm font-semibold">
              No transactions found
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              Try adjusting your search or status filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                    <th className="py-2.5 pr-3">Transaction</th>
                    <th className="py-2.5 pr-3">Patient / Doctor</th>
                    <th className="py-2.5 pr-3">Consultation</th>
                    <th className="py-2.5 pr-3">Amount</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {transactions.map((transaction) => {
                    const badge = getPaymentBadge(transaction.status);
                    const reference =
                      transaction.transactionRef ||
                      transaction.stripePaymentIntentId ||
                      transaction.stripeCheckoutSessionId ||
                      transaction.id;

                    return (
                      <tr key={transaction.id}>
                        <td className="py-3 pr-3">
                          <p
                            className="text-primary max-w-52 truncate font-mono text-xs font-semibold"
                            title={reference}
                          >
                            {reference}
                          </p>
                          <p className="text-muted-foreground text-[11px]">
                            {transaction.paymentMethod ?? "Stripe Checkout"}
                          </p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="text-primary text-xs font-semibold">
                            {transaction.patientName ?? "Patient"}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {transaction.doctorName ?? "Doctor"}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          <p className="text-foreground">
                            {transaction.appointmentDate
                              ? formatDate(transaction.appointmentDate)
                              : "—"}
                          </p>
                          <p className="text-muted-foreground">
                            {transaction.appointmentStartTime &&
                            transaction.appointmentEndTime
                              ? `${transaction.appointmentStartTime} – ${transaction.appointmentEndTime} · ${formatMode(transaction.appointmentMode)}`
                              : formatMode(transaction.appointmentMode)}
                          </p>
                        </td>
                        <td className="text-primary py-3 pr-3 text-xs font-bold whitespace-nowrap">
                          {formatMoney(
                            transaction.amount,
                            transaction.currency,
                          )}
                        </td>
                        <td className="py-3 pr-3">
                          <StatusBadge label={badge.label} tone={badge.tone} />
                          {transaction.refundStatus &&
                          transaction.refundStatus !== "NONE" ? (
                            <p className="text-muted-foreground mt-1 text-[11px]">
                              Refund: {transaction.refundStatus}
                            </p>
                          ) : null}
                        </td>
                        <td className="text-muted-foreground py-3 text-right text-xs">
                          <p>{formatDate(transaction.createdAt)}</p>
                          {transaction.paidAt ? (
                            <p className="text-[11px]">
                              Paid {formatDateTime(transaction.paidAt)}
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationControls
              pagination={transactionsPagination}
              onPageChange={setTransactionsPage}
              disabled={isLoadingTransactions}
            />
          </>
        )}
      </SectionCard>

      {/* Application Inspection Modal */}
      {selectedApplication ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-application-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={closeInspect}
            className="bg-primary/40 fixed inset-0 backdrop-blur-xs"
          />
          <div className="border-border bg-card relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-6">
            <div className="border-border flex items-start justify-between gap-3 border-b pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="inspect-application-title"
                    className="font-heading text-primary text-lg font-bold"
                  >
                    {selectedApplication.applicant?.name ??
                      "Doctor Application"}
                  </h2>
                  <StatusBadge
                    label={
                      getApplicationBadge(selectedApplication.status).label
                    }
                    tone={getApplicationBadge(selectedApplication.status).tone}
                  />
                </div>
                <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                  {selectedApplication.applicant?.email ?? "No email on record"}
                  {selectedApplication.applicant?.phone
                    ? ` · ${selectedApplication.applicant.phone}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={closeInspect}
                disabled={submittingAction !== null}
                aria-label="Close application details"
                className="text-muted-foreground hover:bg-muted hover:text-primary rounded-lg p-1.5"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  Department
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.department}
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  Specialty / Qualifications
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.specialtyTitle}
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  BMDC / License Number
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.bmdcLicenseNumber}
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  Consultation Fee
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.consultationFee} BDT
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  Clinic / Hospital Affiliation
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.clinicAffiliation}
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  City
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.city}
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3 sm:col-span-2">
                <dt className="text-muted-foreground text-xs font-medium">
                  Submitted License Document
                </dt>
                <dd className="mt-1">
                  <a
                    href={selectedApplication.licenseDocumentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                  >
                    View submitted document
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  Account Verification Status
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {selectedApplication.applicant?.operatorVerified
                    ? "Verified (operatorVerified: true)"
                    : "Unverified (operatorVerified: false)"}
                </dd>
              </div>
              <div className="border-border bg-muted/30 rounded-xl border p-3">
                <dt className="text-muted-foreground text-xs font-medium">
                  Submitted / Reviewed
                </dt>
                <dd className="text-primary mt-0.5 font-semibold">
                  {formatDate(selectedApplication.createdAt)}
                  {selectedApplication.reviewedAt
                    ? ` · Reviewed ${formatDate(selectedApplication.reviewedAt)}`
                    : ""}
                </dd>
              </div>
            </dl>

            {selectedApplication.status === "REJECTED" &&
            selectedApplication.rejectionReason ? (
              <div className="border-destructive/25 bg-destructive/5 mt-4 rounded-xl border p-3 text-xs text-destructive">
                <span className="font-semibold">Rejection Reason: </span>
                {selectedApplication.rejectionReason}
              </div>
            ) : null}

            {selectedApplication.status === "PENDING" ? (
              <div className="border-border mt-5 space-y-3 border-t pt-4">
                <div>
                  <label
                    htmlFor="rejection-reason"
                    className="text-primary block text-xs font-semibold"
                  >
                    Rejection Reason{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional, used only if rejecting)
                    </span>
                  </label>
                  <textarea
                    id="rejection-reason"
                    rows={2}
                    maxLength={500}
                    value={rejectionReason}
                    onChange={(event) => setRejectionReason(event.target.value)}
                    disabled={submittingAction !== null}
                    placeholder="Explain why the application is rejected (e.g. illegible license document)..."
                    className="border-input bg-background mt-1.5 w-full rounded-xl border p-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleReject(selectedApplication)}
                    disabled={submittingAction !== null}
                    className="border-destructive/40 text-destructive hover:bg-destructive/10 gap-1.5"
                  >
                    {submittingAction === "reject" ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <XCircle aria-hidden="true" className="size-4" />
                    )}
                    {submittingAction === "reject"
                      ? "Rejecting..."
                      : "Reject Application"}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => void handleApprove(selectedApplication)}
                    disabled={submittingAction !== null}
                    className="gap-1.5"
                  >
                    {submittingAction === "approve" ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <CheckCircle2 aria-hidden="true" className="size-4" />
                    )}
                    {submittingAction === "approve"
                      ? "Approving..."
                      : "Approve Doctor"}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
