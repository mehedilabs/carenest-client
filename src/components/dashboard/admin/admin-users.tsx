"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  notifyDemoAdminReadOnly,
  useIsDemoAdmin,
} from "@/components/dashboard/admin/admin-shell";
import { Button } from "@/components/ui/button";
import {
  listAdminUsers,
  setAdminDoctorVerification,
  setAdminUserSuspension,
  updateAdminUserRole,
  type AdminAccountStatus,
  type AdminUser,
  type UserRole,
} from "@/lib/api-client";
import { formatDate, formatDateTime } from "@/lib/admin-format";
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
  adminSelectClass,
  type AdminPaginationMeta,
  type AdminPillTone,
} from "./admin-ui";

const PAGE_SIZE = 10;
const ROLE_OPTIONS: UserRole[] = ["USER", "OPERATOR", "ADMIN"];

const ROLE_META: Record<
  UserRole,
  { label: string; description: string; tone: AdminPillTone }
> = {
  USER: {
    label: "Patient",
    description: "Can book consultations and manage their own care records.",
    tone: "neutral",
  },
  OPERATOR: {
    label: "Doctor / Specialist",
    description: "Can manage schedule slots and consult with patients.",
    tone: "info",
  },
  ADMIN: {
    label: "Administrator",
    description: "Can oversee verification, users, bookings, and payments.",
    tone: "accent",
  },
};

const EMPTY_PAGINATION: AdminPaginationMeta = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

type UserDialog =
  | { type: "role"; user: AdminUser; nextRole: UserRole }
  | { type: "verification"; user: AdminUser; nextVerified: boolean }
  | { type: "suspension"; user: AdminUser; nextSuspended: boolean };

function getInitialsName(user: AdminUser): string {
  return user.name.trim() || user.email;
}

export function AdminUsers({ currentUserEmail }: { currentUserEmail: string }) {
  const isDemoAdmin = useIsDemoAdmin();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] =
    useState<AdminPaginationMeta>(EMPTY_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [statusFilter, setStatusFilter] = useState<AdminAccountStatus | "">("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [roleDraft, setRoleDraft] = useState<UserRole>("USER");
  const [dialog, setDialog] = useState<UserDialog | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refreshUsers = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchUsers() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await listAdminUsers({
          search,
          role: roleFilter,
          accountStatus: statusFilter,
          page,
          limit: PAGE_SIZE,
        });

        if (cancelled) {
          return;
        }

        if (
          result.pagination.total > 0 &&
          result.pagination.totalPages > 0 &&
          page > result.pagination.totalPages
        ) {
          setPage(result.pagination.totalPages);
          return;
        }

        setUsers(result.users);
        setPagination(result.pagination);
      } catch (loadError) {
        if (cancelled) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load platform users.",
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [search, roleFilter, statusFilter, page, refreshKey]);

  const hasActiveFilters = Boolean(search || roleFilter || statusFilter);

  useEffect(() => {
    if (!selectedUser) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !dialog && !submitting) {
        setSelectedUser(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedUser, dialog, submitting]);

  const isSelf = selectedUser
    ? selectedUser.email.toLowerCase() === currentUserEmail.toLowerCase()
    : false;

  function openUser(user: AdminUser) {
    setSelectedUser(user);
    setRoleDraft(user.role);
  }

  function closeUser() {
    if (submitting) {
      return;
    }
    setSelectedUser(null);
    setDialog(null);
  }

  async function confirmAction() {
    if (!dialog || submitting) {
      return;
    }

    if (isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }

    setSubmitting(true);

    try {
      let updated: AdminUser;

      if (dialog.type === "role") {
        updated = await updateAdminUserRole(dialog.user.id, dialog.nextRole);
        toast.success("User role updated", {
          description: `${updated.name} is now ${ROLE_META[updated.role].label}.`,
        });
      } else if (dialog.type === "verification") {
        updated = await setAdminDoctorVerification(
          dialog.user.id,
          dialog.nextVerified,
        );
        toast.success(
          dialog.nextVerified
            ? "Doctor verification granted"
            : "Doctor verification removed",
          {
            description: `${updated.name} is now ${dialog.nextVerified ? "verified" : "unverified"}.`,
          },
        );
      } else {
        updated = await setAdminUserSuspension(
          dialog.user.id,
          dialog.nextSuspended,
        );
        toast.success(
          dialog.nextSuspended
            ? "Account suspended"
            : "Account reactivated",
          {
            description: dialog.nextSuspended
              ? `${updated.name} has been signed out and can no longer access CareNest.`
              : `${updated.name} can sign in and use CareNest again.`,
          },
        );
      }

      setUsers((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedUser((previous) =>
        previous && previous.id === updated.id ? updated : previous,
      );

      if (dialog.type === "role") {
        setRoleDraft(updated.role);
      }

      setDialog(null);
      refreshUsers();
    } catch (actionError) {
      const message =
        actionError instanceof Error
          ? actionError.message
          : "The account could not be updated.";
      const title =
        dialog.type === "role"
          ? "Role update failed"
          : dialog.type === "verification"
            ? "Verification update failed"
            : "Account update failed";
      toast.error(title, { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  const header = (
    <AdminPageHeader
      eyebrow="People & permissions"
      title="Users & access"
      description="Find any CareNest account, review its profile, manage roles, confirm specialist verification, and control suspension."
      actions={
        <AdminRefreshButton
          onClick={refreshUsers}
          isRefreshing={isLoading && users.length > 0}
          disabled={isLoading}
          label="Refresh directory"
        />
      }
    />
  );

  const dialogUser = dialog?.user;

  return (
    <div className="space-y-7">
      {header}

      <AdminPanel
        title="Account directory"
        description="Search by name, email, or phone, then combine role and account-status filters."
        action={
          <span className="bg-secondary text-admin-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold">
            <Users aria-hidden="true" className="size-3.5" />
            {pagination.total} matching
          </span>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(searchInput.trim());
            setPage(1);
          }}
          className="border-admin-line/80 bg-muted/40 mb-5 grid gap-3 rounded-2xl border p-3.5 lg:grid-cols-[minmax(0,1fr)_180px_170px_auto] lg:items-center"
        >
          <div className="relative min-w-0">
            <Search
              aria-hidden="true"
              className="text-admin-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, or phone"
              aria-label="Search users"
              className={cn(adminInputClass, "pl-10")}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value as UserRole | "");
              setPage(1);
            }}
            aria-label="Filter users by role"
            className={cn(adminSelectClass, "w-full")}
          >
            <option value="">All roles</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {ROLE_META[role].label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as AdminAccountStatus | "");
              setPage(1);
            }}
            aria-label="Filter users by account status"
            className={cn(adminSelectClass, "w-full")}
          >
            <option value="">All accounts</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <Button
              type="submit"
              className="bg-admin-ink hover:bg-admin-ink-soft h-10 gap-1.5 rounded-xl px-4 text-white"
            >
              <Search aria-hidden="true" className="size-3.5" />
              Search
            </Button>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setRoleFilter("");
                  setStatusFilter("");
                  setPage(1);
                }}
                className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-10 rounded-xl"
              >
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <AdminSkeleton key={index} className="h-[76px] w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <AdminErrorState message={error} onRetry={refreshUsers} />
        ) : users.length === 0 ? (
          <AdminEmptyState
            icon={UserRound}
            title="No users found"
            description={
              hasActiveFilters
                ? "Try adjusting your search or filters to find the account you need."
                : "Registered CareNest accounts will appear here."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setRoleFilter("");
                    setStatusFilter("");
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
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-admin-line/80 text-admin-muted border-b text-[10px] font-bold tracking-[0.14em] uppercase">
                    <th className="pb-3 pr-4">User</th>
                    <th className="pb-3 pr-4">Role</th>
                    <th className="pb-3 pr-4">Verification</th>
                    <th className="pb-3 pr-4">Account</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-admin-line/70 divide-y">
                  {users.map((user) => {
                    const isRowSelf =
                      user.email.toLowerCase() === currentUserEmail.toLowerCase();
                    const roleMeta = ROLE_META[user.role];

                    return (
                      <tr key={user.id} className="group">
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            <AdminAvatar
                              name={getInitialsName(user)}
                              image={user.image}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="text-admin-ink flex items-center gap-2 font-semibold">
                                <span className="truncate">{user.name}</span>
                                {isRowSelf ? (
                                  <span className="bg-admin-mint text-admin-moss rounded-full px-2 py-0.5 text-[10px] font-bold">
                                    You
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-admin-muted truncate text-xs">
                                {user.email}
                              </p>
                              <p className="text-admin-muted mt-0.5 text-[11px]">
                                {user.phone ? `${user.phone} · ` : ""}
                                Joined {formatDate(user.createdAt)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <AdminPill label={roleMeta.label} tone={roleMeta.tone} />
                        </td>
                        <td className="py-3.5 pr-4">
                          {user.role === "OPERATOR" ? (
                            <AdminPill
                              label={
                                user.operatorVerified ? "Verified" : "Unverified"
                              }
                              tone={
                                user.operatorVerified ? "success" : "warning"
                              }
                            />
                          ) : (
                            <span className="text-admin-muted text-xs">
                              Not applicable
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <AdminPill
                            label={user.suspended ? "Suspended" : "Active"}
                            tone={user.suspended ? "danger" : "success"}
                          />
                        </td>
                        <td className="py-3.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => openUser(user)}
                            className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-9 gap-1 rounded-xl"
                          >
                            Manage
                            <ChevronRight
                              aria-hidden="true"
                              className="size-3.5"
                            />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {users.map((user) => {
                const isRowSelf =
                  user.email.toLowerCase() === currentUserEmail.toLowerCase();
                const roleMeta = ROLE_META[user.role];

                return (
                  <article
                    key={user.id}
                    className="border-admin-line/80 bg-admin-surface rounded-2xl border p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AdminAvatar
                        name={getInitialsName(user)}
                        image={user.image}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-admin-ink flex items-center gap-2 text-sm font-semibold">
                              <span className="truncate">{user.name}</span>
                              {isRowSelf ? (
                                <span className="bg-admin-mint text-admin-moss shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold">
                                  You
                                </span>
                              ) : null}
                            </p>
                            <p className="text-admin-muted mt-0.5 truncate text-xs">
                              {user.email}
                            </p>
                          </div>
                          <AdminPill
                            label={user.suspended ? "Suspended" : "Active"}
                            tone={user.suspended ? "danger" : "success"}
                          />
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <AdminPill label={roleMeta.label} tone={roleMeta.tone} />
                          {user.role === "OPERATOR" ? (
                            <AdminPill
                              label={
                                user.operatorVerified ? "Verified" : "Unverified"
                              }
                              tone={
                                user.operatorVerified ? "success" : "warning"
                              }
                            />
                          ) : null}
                        </div>
                        <p className="text-admin-muted mt-2 text-[11px]">
                          {user.phone ? `${user.phone} · ` : ""}
                          Joined {formatDate(user.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="border-admin-line/70 mt-3 flex justify-end border-t pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openUser(user)}
                        className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-9 gap-1 rounded-xl"
                      >
                        Manage account
                        <ChevronRight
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

      {selectedUser ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close user profile"
            onClick={closeUser}
            disabled={submitting}
            className="admin-overlay-enter bg-primary/40 fixed inset-0 cursor-default backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-profile-title"
            className="admin-dialog-enter admin-panel-shadow bg-card border-border relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border shadow-2xl sm:rounded-2xl"
          >
            <div className="border-admin-line bg-admin-surface flex items-start justify-between gap-4 border-b p-5 sm:p-6">
              <div className="min-w-0">
                <p className="text-admin-coral text-[10px] font-bold tracking-[0.2em] uppercase">
                  Account profile
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h2
                    id="admin-user-profile-title"
                    className="font-heading text-admin-ink truncate text-xl font-bold tracking-[-0.02em]"
                  >
                    {selectedUser.name}
                  </h2>
                  {isSelf ? (
                    <span className="bg-admin-mint text-admin-moss rounded-full px-2 py-1 text-[10px] font-bold">
                      Your account
                    </span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={closeUser}
                disabled={submitting}
                aria-label="Close user profile"
                className="text-admin-muted hover:bg-secondary hover:text-admin-ink rounded-xl p-2 transition-colors disabled:opacity-40"
              >
                <X aria-hidden="true" className="size-4.5" />
              </button>
            </div>

            <div className="admin-sheet-scroll min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <AdminAvatar
                  name={getInitialsName(selectedUser)}
                  image={selectedUser.image}
                  size="xl"
                />
                <div className="min-w-0">
                  <p className="text-admin-ink text-base font-semibold">
                    {selectedUser.name}
                  </p>
                  <p className="text-admin-muted mt-1 text-xs break-all">
                    {selectedUser.email}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <AdminPill
                      label={ROLE_META[selectedUser.role].label}
                      tone={ROLE_META[selectedUser.role].tone}
                    />
                    <AdminPill
                      label={selectedUser.suspended ? "Suspended" : "Active"}
                      tone={selectedUser.suspended ? "danger" : "success"}
                    />
                  </div>
                </div>
              </div>

              <dl className="border-admin-line/80 bg-admin-surface grid gap-3 rounded-2xl border p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-admin-muted text-[10px] font-bold tracking-[0.14em] uppercase">
                    Phone
                  </dt>
                  <dd className="text-admin-ink mt-1 text-sm font-semibold">
                    {selectedUser.phone ?? "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-muted text-[10px] font-bold tracking-[0.14em] uppercase">
                    Joined
                  </dt>
                  <dd className="text-admin-ink mt-1 text-sm font-semibold">
                    {formatDate(selectedUser.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-muted text-[10px] font-bold tracking-[0.14em] uppercase">
                    User ID
                  </dt>
                  <dd className="text-admin-ink mt-1 font-mono text-[11px] break-all">
                    {selectedUser.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-admin-muted text-[10px] font-bold tracking-[0.14em] uppercase">
                    Last updated
                  </dt>
                  <dd className="text-admin-ink mt-1 text-xs font-semibold">
                    {formatDateTime(selectedUser.updatedAt)}
                  </dd>
                </div>
              </dl>

              <section className="border-admin-line bg-admin-surface rounded-2xl border p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="bg-admin-mint text-admin-moss flex size-10 shrink-0 items-center justify-center rounded-xl">
                    <ShieldCheck aria-hidden="true" className="size-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-admin-ink text-base font-bold">
                      Role & permissions
                    </h3>
                    <p className="text-admin-muted mt-1 text-xs leading-relaxed">
                      {ROLE_META[selectedUser.role].description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label htmlFor="admin-user-role" className="sr-only">
                    Select role for {selectedUser.name}
                  </label>
                  <select
                    id="admin-user-role"
                    value={roleDraft}
                    onChange={(event) =>
                      setRoleDraft(event.target.value as UserRole)
                    }
                    disabled={isSelf || submitting}
                    className={cn(adminSelectClass, "w-full flex-1")}
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_META[role].label}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    onClick={() => {
                      if (roleDraft !== selectedUser.role) {
                        setDialog({
                          type: "role",
                          user: selectedUser,
                          nextRole: roleDraft,
                        });
                      }
                    }}
                    disabled={
                      isSelf ||
                      submitting ||
                      roleDraft === selectedUser.role
                    }
                    className="bg-admin-ink hover:bg-admin-ink-soft h-10 rounded-xl px-4 text-white"
                  >
                    Review role change
                  </Button>
                </div>
                {isSelf ? (
                  <p className="text-admin-muted mt-2.5 text-[11px] leading-relaxed">
                    You cannot change the role on your own administrator
                    account.
                  </p>
                ) : (
                  <p className="text-admin-muted mt-2.5 text-[11px] leading-relaxed">
                    Role changes take effect immediately. Changing to or away
                    from a specialist account resets doctor verification.
                  </p>
                )}
              </section>

              <section className="border-admin-line bg-admin-surface rounded-2xl border p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="bg-secondary text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                      <Stethoscope aria-hidden="true" className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-admin-ink text-base font-bold">
                        Doctor verification
                      </h3>
                      <p className="text-admin-muted mt-1 text-xs leading-relaxed">
                        {selectedUser.role === "OPERATOR"
                          ? "Verified specialists can manage their practice and consult patients on CareNest."
                          : "Verification applies only to accounts with the Doctor / Specialist role."}
                      </p>
                    </div>
                  </div>
                  {selectedUser.role === "OPERATOR" ? (
                    <AdminPill
                      label={
                        selectedUser.operatorVerified ? "Verified" : "Unverified"
                      }
                      tone={
                        selectedUser.operatorVerified ? "success" : "warning"
                      }
                    />
                  ) : null}
                </div>

                {selectedUser.role === "OPERATOR" ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setDialog({
                        type: "verification",
                        user: selectedUser,
                        nextVerified: !selectedUser.operatorVerified,
                      })
                    }
                    disabled={submitting}
                    className={cn(
                      "mt-4 h-10 rounded-xl",
                      selectedUser.operatorVerified
                        ? "border-amber-200 text-amber-800 hover:bg-amber-50"
                        : "border-accent/25 text-primary hover:bg-secondary",
                    )}
                  >
                    {selectedUser.operatorVerified ? (
                      <Ban aria-hidden="true" className="size-4" />
                    ) : (
                      <CheckCircle2 aria-hidden="true" className="size-4" />
                    )}
                    {selectedUser.operatorVerified
                      ? "Remove verification"
                      : "Verify doctor"}
                  </Button>
                ) : null}
              </section>

              <section className="border-admin-line bg-admin-surface rounded-2xl border p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl",
                        selectedUser.suspended
                          ? "bg-destructive/10 text-destructive"
                          : "bg-secondary text-primary",
                      )}
                    >
                      {selectedUser.suspended ? (
                        <RotateCcw aria-hidden="true" className="size-4.5" />
                      ) : (
                        <Ban aria-hidden="true" className="size-4.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-admin-ink text-base font-bold">
                        Account access
                      </h3>
                      <p className="text-admin-muted mt-1 text-xs leading-relaxed">
                        {selectedUser.suspended
                          ? "This account is suspended and blocked from signing in. Reactivate it to restore access."
                          : "Suspend an account to immediately revoke sessions and block future sign-in."}
                      </p>
                    </div>
                  </div>
                  <AdminPill
                    label={selectedUser.suspended ? "Suspended" : "Active"}
                    tone={selectedUser.suspended ? "danger" : "success"}
                  />
                </div>

                {selectedUser.role === "ADMIN" ? (
                  <p className="text-admin-muted mt-4 text-[11px] leading-relaxed">
                    Administrator accounts cannot be suspended from the console.
                  </p>
                ) : isSelf ? (
                  <p className="text-admin-muted mt-4 text-[11px] leading-relaxed">
                    You cannot suspend your own account.
                  </p>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setDialog({
                        type: "suspension",
                        user: selectedUser,
                        nextSuspended: !selectedUser.suspended,
                      })
                    }
                    disabled={submitting}
                    className={cn(
                      "mt-4 h-10 rounded-xl",
                      selectedUser.suspended
                        ? "border-accent/25 text-primary hover:bg-secondary"
                        : "border-destructive/25 text-destructive hover:bg-destructive/10",
                    )}
                  >
                    {selectedUser.suspended ? (
                      <RotateCcw aria-hidden="true" className="size-4" />
                    ) : (
                      <Ban aria-hidden="true" className="size-4" />
                    )}
                    {selectedUser.suspended
                      ? "Reactivate account"
                      : "Suspend account"}
                  </Button>
                )}
              </section>
            </div>

            <div className="border-admin-line bg-admin-surface/95 border-t p-4 sm:p-5">
              <Button
                type="button"
                variant="outline"
                onClick={closeUser}
                disabled={submitting}
                className="border-admin-line bg-admin-surface text-admin-ink hover:bg-secondary h-10 w-full rounded-xl sm:w-auto"
              >
                Close profile
              </Button>
            </div>
          </aside>
        </div>
      ) : null}

      {dialog && dialogUser ? (
        <ConfirmDialog
          title={
            dialog.type === "role"
              ? `Change ${dialogUser.name}'s role?`
              : dialog.type === "verification"
                ? dialog.nextVerified
                  ? `Verify ${dialogUser.name}?`
                  : `Remove verification from ${dialogUser.name}?`
                : dialog.nextSuspended
                  ? `Suspend ${dialogUser.name}?`
                  : `Reactivate ${dialogUser.name}?`
          }
          eyebrow={
            dialog.type === "role"
              ? "Role management"
              : dialog.type === "verification"
                ? "Specialist verification"
                : "Account access"
          }
          description={
            dialog.type === "role"
              ? `The account will move from ${ROLE_META[dialogUser.role].label} to ${ROLE_META[dialog.nextRole].label}. Specialist verification is reset whenever an account changes to or from the doctor role.`
              : dialog.type === "verification"
                ? dialog.nextVerified
                  ? `${dialogUser.name} will receive verified specialist status on CareNest.`
                  : `${dialogUser.name} will become an unverified specialist and will not have verified doctor access.`
                : dialog.nextSuspended
                  ? `${dialogUser.name} will be signed out immediately and blocked from accessing CareNest until reactivated.`
                  : `${dialogUser.name} will be able to sign in and use CareNest again.`
          }
          confirmLabel={
            dialog.type === "role"
              ? "Update role"
              : dialog.type === "verification"
                ? dialog.nextVerified
                  ? "Verify doctor"
                  : "Remove verification"
                : dialog.nextSuspended
                  ? "Suspend account"
                  : "Reactivate account"
          }
          tone={
            dialog.type === "verification"
              ? dialog.nextVerified
                ? "success"
                : "danger"
              : dialog.type === "suspension"
                ? dialog.nextSuspended
                  ? "danger"
                  : "success"
                : "default"
          }
          isSubmitting={submitting}
          onClose={() => {
            if (!submitting) {
              setDialog(null);
            }
          }}
          onConfirm={() => void confirmAction()}
        >
          <div className="border-admin-line bg-muted/40 rounded-2xl border p-4 text-xs leading-relaxed">
            <div className="flex items-center gap-3">
              <AdminAvatar
                name={getInitialsName(dialogUser)}
                image={dialogUser.image}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-admin-ink truncate text-sm font-semibold">
                  {dialogUser.name}
                </p>
                <p className="text-admin-muted truncate text-[11px]">
                  {dialogUser.email}
                </p>
              </div>
            </div>
            {dialog.type === "role" ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <AdminPill
                  label={ROLE_META[dialogUser.role].label}
                  tone={ROLE_META[dialogUser.role].tone}
                />
                <span className="text-admin-muted">to</span>
                <AdminPill
                  label={ROLE_META[dialog.nextRole].label}
                  tone={ROLE_META[dialog.nextRole].tone}
                />
              </div>
            ) : null}
          </div>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
