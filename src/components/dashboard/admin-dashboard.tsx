"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  DollarSign,
  ExternalLink,
  Eye,
  LoaderCircle,
  RefreshCw,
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
  listDoctorApplications,
  rejectDoctorApplication,
  type DoctorApplication,
  type DoctorApplicationStatus,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

type StatusFilter = "ALL" | DoctorApplicationStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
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

function formatDate(iso: string | null): string {
  if (!iso) {
    return "—";
  }

  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const RECENT_ACTIVITY = [
  {
    id: "ACT-1",
    title: "New doctor application submitted",
    detail: "Awaiting credential & BMDC verification review",
    time: "Recent",
  },
  {
    id: "ACT-2",
    title: "Appointment confirmed",
    detail: "Amina Rahman booked Cardiology video consultation",
    time: "1 hour ago",
  },
  {
    id: "ACT-3",
    title: "Consultation payment settled",
    detail: "TXN-8841 ($65.00) processed for Dr. Nusrat Jahan",
    time: "3 hours ago",
  },
  {
    id: "ACT-4",
    title: "New patient registered",
    detail: "Kamrul Hasan joined via email registration",
    time: "5 hours ago",
  },
];

const APPOINTMENT_OVERVIEW = [
  {
    id: "APT-3104",
    patient: "Kamrul Hasan",
    doctor: "Dr. Nusrat Jahan",
    dateTime: "Dec 19, 2026 · 10:30 AM",
    status: "Confirmed",
    tone: "confirmed" as BadgeTone,
  },
  {
    id: "APT-3102",
    patient: "Sadia Afrin",
    doctor: "Dr. Tariq Mahmud",
    dateTime: "Dec 22, 2026 · 03:00 PM",
    status: "Pending",
    tone: "pending" as BadgeTone,
  },
  {
    id: "APT-3098",
    patient: "Amina Rahman",
    doctor: "Dr. Farhana Kabir",
    dateTime: "Dec 10, 2026 · 11:00 AM",
    status: "Completed",
    tone: "completed" as BadgeTone,
  },
  {
    id: "APT-3089",
    patient: "Nabil Hossain",
    doctor: "Dr. Rafiqul Islam",
    dateTime: "Dec 04, 2026 · 05:15 PM",
    status: "Cancelled",
    tone: "cancelled" as BadgeTone,
  },
];

const TRANSACTION_OVERVIEW = [
  {
    id: "TXN-8841",
    party: "Amina Rahman → Dr. Nusrat Jahan",
    date: "Dec 16, 2026",
    amount: "$65.00",
    status: "Paid",
    tone: "completed" as BadgeTone,
  },
  {
    id: "TXN-8835",
    party: "Kamrul Hasan → Dr. Farhana Kabir",
    date: "Dec 15, 2026",
    amount: "$40.00",
    status: "Paid",
    tone: "completed" as BadgeTone,
  },
  {
    id: "TXN-8829",
    party: "Nabil Hossain → Dr. Rafiqul Islam",
    date: "Dec 14, 2026",
    amount: "$55.00",
    status: "Refunded",
    tone: "cancelled" as BadgeTone,
  },
];

export function AdminDashboard({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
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

  const loadApplications = useCallback(async () => {
    setIsLoadingApps(true);
    setLoadError(null);

    try {
      const items = await listDoctorApplications();
      setApplications(items);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load doctor applications.";
      setLoadError(message);
    } finally {
      setIsLoadingApps(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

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

    void fetchInitialApplications();

    return () => {
      cancelled = true;
    };
  }, []);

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
              Review specialist verification requests, monitor appointments, and
              oversee platform activity.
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

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Users"
          value="1,284"
          subtitle="Registered patients & staff"
          icon={Users}
        />
        <SummaryCard
          title="Doctor Applications"
          value={isLoadingApps ? "—" : String(counts.ALL)}
          subtitle={
            isLoadingApps
              ? "Loading verification queue..."
              : `${counts.APPROVED} approved · ${counts.PENDING} pending`
          }
          icon={Stethoscope}
          tone="accent"
        />
        <SummaryCard
          title="Total Appointments"
          value="3,412"
          subtitle="Across all specialties"
          icon={CalendarCheck}
        />
        <SummaryCard
          title="Total Revenue"
          value="$48,920"
          subtitle="Platform gross consultation volume"
          icon={DollarSign}
          tone="accent"
        />
      </div>

      {/* Doctor Verification Overview + Recent Activity */}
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
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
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
            title="Recent Activity"
            description="Latest platform events"
            action={
              <Activity
                aria-hidden="true"
                className="text-accent size-5 shrink-0"
              />
            }
          >
            <div className="space-y-3">
              {RECENT_ACTIVITY.map((event) => (
                <div
                  key={event.id}
                  className="border-border bg-muted/40 rounded-xl border p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-primary text-xs font-semibold sm:text-sm">
                      {event.title}
                    </p>
                    <span className="text-muted-foreground shrink-0 text-[11px]">
                      {event.time}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {event.detail}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Appointment Overview + Transaction Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          id="appointments"
          title="Appointment Overview"
          description="Recent bookings across CareNest"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-xs font-semibold uppercase">
                  <th className="py-2.5 pr-3">Patient / Doctor</th>
                  <th className="py-2.5 pr-3">Schedule</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {APPOINTMENT_OVERVIEW.map((apt) => (
                  <tr key={apt.id}>
                    <td className="py-3 pr-3">
                      <p className="text-primary font-semibold">{apt.patient}</p>
                      <p className="text-muted-foreground text-xs">
                        {apt.doctor}
                      </p>
                    </td>
                    <td className="text-foreground py-3 pr-3 text-xs">
                      {apt.dateTime}
                    </td>
                    <td className="py-3 text-right">
                      <StatusBadge label={apt.status} tone={apt.tone} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          id="transactions"
          title="Transaction Overview"
          description="Recent platform consultation payments"
          action={
            <CreditCard
              aria-hidden="true"
              className="text-accent size-5 shrink-0"
            />
          }
        >
          <div className="space-y-3">
            {TRANSACTION_OVERVIEW.map((txn) => (
              <div
                key={txn.id}
                className="border-border bg-muted/40 flex items-center justify-between gap-3 rounded-xl border p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-primary truncate text-sm font-semibold">
                    {txn.party}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {txn.id} · {txn.date}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-primary text-sm font-bold">
                    {txn.amount}
                  </span>
                  <StatusBadge label={txn.status} tone={txn.tone} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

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
                    {selectedApplication.applicant?.name ?? "Doctor Application"}
                  </h2>
                  <StatusBadge
                    label={getApplicationBadge(selectedApplication.status).label}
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
