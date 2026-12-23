"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MessageSquareText,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  notifyDemoAdminReadOnly,
  useIsDemoAdmin,
} from "@/components/dashboard/admin/admin-shell";
import { Button } from "@/components/ui/button";
import {
  deleteSupportTicketConversation,
  getSupportTicket,
  getSupportTicketSummary,
  listSupportTickets,
  markSupportTicketRead,
  replyToSupportTicket,
  updateSupportTicketStatus,
  type SupportTicket,
  type SupportTicketSummary,
  type SupportTicketStatus,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<SupportTicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function summarizeTicket(
  ticket: SupportTicket,
  role: "USER" | "OPERATOR" | "ADMIN",
): SupportTicketSummary {
  return {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    creatorRole: ticket.creatorRole,
    creatorName: ticket.creatorName,
    subject: ticket.subject,
    status: ticket.status,
    unreadCount:
      role === "ADMIN"
        ? ticket.adminUnreadCount
        : ticket.creatorUnreadCount,
    conversationDeleted: ticket.conversationDeleted,
    deletedAt: ticket.deletedAt,
    lastActivityAt: ticket.lastActivityAt,
    canReply:
      role === "ADMIN" ? ticket.canAdminReply : ticket.canCreatorReply,
  };
}

export function SupportTicketsPanel({
  role,
}: {
  role: "USER" | "OPERATOR" | "ADMIN";
}) {
  const isAdmin = role === "ADMIN";
  const isDemoAdmin = useIsDemoAdmin();
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SupportTicketStatus | "">("");
  const [roleFilter, setRoleFilter] = useState<"USER" | "OPERATOR" | "">("");
  const [deleteTarget, setDeleteTarget] = useState<SupportTicket | null>(null);
  const [deleting, setDeleting] = useState(false);
  const submittingRef = useRef(false);
  const pollingRef = useRef(false);

  const loadTickets = useCallback(async () => {
    try {
      setError(null);
      const result = await listSupportTickets(
        isAdmin
          ? {
              ...(search.trim() ? { search: search.trim() } : {}),
              ...(statusFilter ? { status: statusFilter } : {}),
              ...(roleFilter ? { role: roleFilter } : {}),
            }
          : undefined,
      );
      setTickets(
        result.tickets.map((ticket) => summarizeTicket(ticket, role)),
      );
      if (selectedId) {
        const updated = result.tickets.find((ticket) => ticket.id === selectedId);
        if (updated) setSelected(updated);
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Support tickets could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, roleFilter, role, search, selectedId, statusFilter]);

  useEffect(() => {
    startTransition(() => {
      void loadTickets();
    });
  }, [loadTickets]);

  useEffect(() => {
    const pollSummary = async () => {
      if (pollingRef.current) {
        return;
      }
      pollingRef.current = true;
      try {
        const result = await getSupportTicketSummary(
          isAdmin
            ? {
                ...(search.trim() ? { search: search.trim() } : {}),
                ...(statusFilter ? { status: statusFilter } : {}),
                ...(roleFilter ? { role: roleFilter } : {}),
              }
            : undefined,
        );
        setTickets(result.tickets);
        setSelected((current) => {
          if (!current) return current;
          const summary = result.tickets.find(
            (ticket) => ticket.id === current.id,
          );
          if (!summary) return current;
          return {
            ...current,
            status: summary.status,
            conversationDeleted: summary.conversationDeleted,
            deletedAt: summary.deletedAt,
            lastActivityAt: summary.lastActivityAt,
            ...(isAdmin
              ? {
                  adminUnreadCount: summary.unreadCount,
                  canAdminReply: summary.canReply,
                }
              : {
                  creatorUnreadCount: summary.unreadCount,
                  canCreatorReply: summary.canReply,
                }),
          };
        });
      } catch {
        // Keep the last known summaries when polling fails.
      } finally {
        pollingRef.current = false;
      }
    };

    void pollSummary();
    const intervalId = window.setInterval(() => {
      void pollSummary();
    }, 7_000);
    return () => window.clearInterval(intervalId);
  }, [isAdmin, roleFilter, search, statusFilter]);

  async function openTicket(ticket: SupportTicketSummary) {
    setSelectedId(ticket.id);
    setSelected(null);
    setReply("");
    setError(null);
    try {
      const detail = await getSupportTicket(ticket.id);
      if (isAdmin && isDemoAdmin) {
        setSelected(detail);
        return;
      }
      const marked = await markSupportTicketRead(
        ticket.id,
        detail.lastActivityAt,
      );
      setSelected(marked);
      await loadTickets();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The ticket could not be opened.",
      );
    }
  }

  async function submitReply() {
    if (!selected || submittingRef.current || !reply.trim()) return;
    if (isAdmin && isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }
    submittingRef.current = true;
    setReplying(true);
    setError(null);
    try {
      const updated = await replyToSupportTicket(selected.id, reply);
      setSelected(updated);
      setReply("");
      await loadTickets();
      toast.success("Reply sent");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Your reply could not be sent.",
      );
    } finally {
      submittingRef.current = false;
      setReplying(false);
    }
  }

  async function changeStatus(status: SupportTicketStatus) {
    if (!selected) return;
    if (isAdmin && isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }
    try {
      const updated = await updateSupportTicketStatus(selected.id, status);
      setSelected(updated);
      await loadTickets();
      toast.success("Ticket status updated");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The status could not be updated.",
      );
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    if (isAdmin && isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }
    setDeleting(true);
    try {
      const updated = await deleteSupportTicketConversation(deleteTarget.id);
      setSelected(updated);
      setDeleteTarget(null);
      await loadTickets();
      toast.success("Conversation deleted");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The conversation could not be deleted.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const canReply = isAdmin ? selected?.canAdminReply : selected?.canCreatorReply;

  return (
    <div className="grid min-h-[620px] gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="border-border bg-card flex min-h-0 flex-col rounded-2xl border">
        <div className="border-border border-b p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary text-lg font-bold">
                {isAdmin ? "Support Tickets" : "My Support Tickets"}
              </p>
              <p className="text-muted-foreground text-xs">
                {tickets.length} ticket{tickets.length === 1 ? "" : "s"}
              </p>
            </div>
            {!isAdmin ? (
              <Link
                href="/contact"
                className="text-primary text-xs font-semibold underline"
              >
                New ticket
              </Link>
            ) : null}
          </div>
          {isAdmin ? (
            <div className="mt-3 space-y-2">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tickets"
                className="border-border bg-background h-9 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as SupportTicketStatus | "")
                  }
                  className="border-border bg-background h-9 rounded-xl border px-2 text-xs"
                >
                  <option value="">All statuses</option>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={roleFilter}
                  onChange={(event) =>
                    setRoleFilter(event.target.value as "USER" | "OPERATOR" | "")
                  }
                  className="border-border bg-background h-9 rounded-xl border px-2 text-xs"
                >
                  <option value="">All roles</option>
                  <option value="USER">Patient</option>
                  <option value="OPERATOR">Doctor</option>
                </select>
              </div>
            </div>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="text-muted-foreground flex items-center gap-2 p-4 text-sm">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Loading tickets…
            </div>
          ) : tickets.length === 0 ? (
            <div className="text-muted-foreground p-6 text-center text-sm">
              No support tickets found.
            </div>
          ) : (
            tickets.map((ticket) => {
              const unread = ticket.unreadCount;
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => void openTicket(ticket)}
                  className={cn(
                    "hover:bg-muted focus-visible:ring-ring/50 w-full rounded-xl p-3 text-left outline-none focus-visible:ring-3",
                    selectedId === ticket.id && "bg-secondary",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-primary truncate text-sm font-semibold">
                      {ticket.subject}
                    </p>
                    {unread > 0 ? (
                      <span className="bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full text-[10px] font-bold">
                        {unread}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {ticket.ticketNumber} · {STATUS_LABELS[ticket.status]}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[10px]">
                    {formatDate(ticket.lastActivityAt)}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="border-border bg-card flex min-h-0 flex-col rounded-2xl border">
        {!selected ? (
          <div className="text-muted-foreground flex flex-1 items-center justify-center p-8 text-center">
            <div>
              <MessageSquareText aria-hidden="true" className="mx-auto size-8" />
              <p className="mt-3 text-sm">Select a ticket to view its conversation.</p>
            </div>
          </div>
        ) : (
          <>
            <header className="border-border border-b p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-primary text-lg font-bold">{selected.subject}</p>
                  <p className="text-muted-foreground text-xs">
                    {selected.ticketNumber} · {selected.creatorName}
                  </p>
                </div>
                {isAdmin ? (
                  <select
                    value={selected.status}
                    onChange={(event) =>
                      void changeStatus(event.target.value as SupportTicketStatus)
                    }
                    className="border-border bg-background h-9 rounded-xl border px-3 text-xs"
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-semibold">
                    {STATUS_LABELS[selected.status]}
                  </span>
                )}
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {selected.conversationDeleted ? (
                isAdmin ? (
                  <div className="bg-muted text-foreground rounded-xl p-4 text-sm">
                    <p className="font-semibold">Conversation deleted</p>
                    <p className="mt-1 text-xs leading-5">
                      The conversation was permanently removed and this ticket
                      is closed.
                    </p>
                    <dl className="mt-3 grid gap-2 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Deleted at</dt>
                        <dd>{selected.deletedAt ? formatDate(selected.deletedAt) : "Unavailable"}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Deleted by Admin ID</dt>
                        <dd>{selected.deletedByAdminId ?? "Unavailable"}</dd>
                      </div>
                    </dl>
                  </div>
                ) : (
                  <div className="bg-destructive/10 text-destructive rounded-xl p-4 text-sm">
                    Your previous support conversation has been deleted by the
                    administrator. If you have a new issue, please submit a new
                    support request.
                    <Link
                      href="/contact"
                      className="ml-1 font-semibold underline"
                    >
                      Contact CareNest
                    </Link>
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  {selected.messages.map((message, index) => (
                    <div
                      key={`${message.createdAt}-${index}`}
                      className={cn(
                        "flex",
                        message.senderRole === "ADMIN"
                          ? "justify-start"
                          : "justify-end",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-6",
                          message.senderRole === "ADMIN"
                            ? "bg-muted"
                            : "bg-primary text-primary-foreground",
                        )}
                      >
                        <p className="text-[10px] font-semibold opacity-75">
                          {message.senderRole === "ADMIN"
                            ? "CareNest Support"
                            : selected.creatorName}
                        </p>
                        <p className="whitespace-pre-wrap">{message.content}</p>
                        <p className="mt-1 text-[9px] opacity-70">
                          {formatDate(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {!isAdmin && !canReply ? (
                    <div className="bg-secondary/60 text-primary flex gap-2 rounded-xl p-3 text-xs">
                      <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      Thank you for contacting CareNest! Your message has been
                      received. You can send another message once our support
                      team replies.
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {!selected.conversationDeleted && canReply ? (
              <div className="border-border border-t p-3">
                <div className="flex gap-2">
                  <textarea
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    rows={2}
                    maxLength={3000}
                    placeholder="Write a reply..."
                    className="border-border bg-background min-h-11 min-w-0 flex-1 resize-none rounded-xl border px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                  <Button
                    type="button"
                    size="icon-lg"
                    disabled={replying || !reply.trim()}
                    onClick={() => void submitReply()}
                    aria-label="Send reply"
                  >
                    {replying ? (
                      <LoaderCircle aria-hidden="true" className="animate-spin" />
                    ) : (
                      <Send aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>
            ) : null}

            {isAdmin && !selected.conversationDeleted ? (
              <div className="border-border border-t p-3">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteTarget(selected)}
                >
                  <Trash2 aria-hidden="true" />
                  Delete conversation
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>

      {error ? (
        <div
          role="alert"
          className="bg-destructive/10 text-destructive fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-3 text-sm shadow-lg"
        >
          <AlertCircle aria-hidden="true" className="mr-2 inline size-4" />
          {error}
        </div>
      ) : null}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the ticket conversation and closes the
              ticket. The ticket record remains available.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={() => void confirmDelete()}
            >
              {deleting ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <CheckCircle2 aria-hidden="true" />
              )}
              Delete conversation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
