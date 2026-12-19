"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface AdminPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type AdminPillTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent"
  | "violet";

const PILL_TONES: Record<AdminPillTone, string> = {
  neutral: "border-border bg-muted text-muted-foreground",
  success: "border-accent/25 bg-secondary text-primary",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  info: "border-border bg-secondary text-primary",
  accent: "border-accent/30 bg-accent/10 text-primary",
  violet: "border-border bg-muted text-primary",
};

export const adminInputClass =
  "h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-60";

export const adminSelectClass =
  "h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-60";

export const adminPanelClass =
  "admin-panel-shadow min-w-0 rounded-2xl border border-border bg-card";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 max-w-3xl">
        <p className="text-accent flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] uppercase sm:text-[11px]">
          <span
            aria-hidden="true"
            className="bg-accent/60 h-px w-5 shrink-0"
          />
          {eyebrow}
        </p>
        <h1 className="font-heading text-primary mt-1.5 text-2xl leading-tight font-bold tracking-tight sm:text-[1.75rem]">
          {title}
        </h1>
        {description ? (
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export function AdminPanel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn(adminPanelClass, className)}>
      <div className={cn("p-5 sm:p-6", bodyClassName)}>
        {title || description || action ? (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              {title ? (
                <h2 className="font-heading text-primary text-base font-bold tracking-tight sm:text-lg">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed sm:text-sm">
                  {description}
                </p>
              ) : null}
            </div>
            {action ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {action}
              </div>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export function AdminPill({
  label,
  tone = "neutral",
  withDot = true,
  className,
}: {
  label: string;
  tone?: AdminPillTone;
  withDot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        PILL_TONES[tone],
        className,
      )}
    >
      {withDot ? (
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-current opacity-70"
        />
      ) : null}
      {label}
    </span>
  );
}

const AVATAR_SIZES = {
  sm: "size-8 rounded-lg text-[11px]",
  md: "size-10 rounded-xl text-xs",
  lg: "size-12 rounded-2xl text-sm",
  xl: "size-16 rounded-2xl text-lg",
} as const;

export function AdminAvatar({
  name,
  image,
  size = "md",
  className,
}: {
  name: string;
  image?: string | null;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = image?.trim() ?? "";
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;
  const initial = name.trim().charAt(0).toUpperCase() || "U";

  return (
    <span
      className={cn(
        "bg-secondary text-primary border-border relative flex shrink-0 items-center justify-center overflow-hidden border font-bold",
        AVATAR_SIZES[size],
        className,
      )}
    >
      {showImage ? (
        <Image
          src={imageSrc}
          alt=""
          width={96}
          height={96}
          unoptimized
          onError={() => setFailedSrc(imageSrc)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  );
}

export function AdminSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "bg-muted animate-pulse rounded-2xl motion-reduce:animate-none",
        className,
      )}
    />
  );
}

export function AdminErrorState({
  message,
  onRetry,
  retryLabel = "Try again",
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="border-destructive/25 bg-destructive/5 flex flex-col items-start justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="text-destructive flex items-start gap-3 text-sm">
        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <div>
          <p className="font-semibold">Something needs another look</p>
          <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed sm:text-sm">
            {message}
          </p>
        </div>
      </div>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="border-destructive/30 text-destructive hover:bg-destructive/10 gap-1.5 bg-transparent"
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-border bg-muted/30 flex flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-10 text-center">
      <span className="bg-secondary text-primary flex size-11 items-center justify-center rounded-xl">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p className="font-heading text-primary mt-3 text-base font-bold">
        {title}
      </p>
      <p className="text-muted-foreground mt-1.5 max-w-md text-xs leading-relaxed sm:text-sm">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function AdminPagination({
  pagination,
  onPageChange,
  disabled = false,
}: {
  pagination: AdminPaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  const totalPages = Math.max(1, pagination.totalPages);
  const currentPage = Math.min(Math.max(1, pagination.page), totalPages);
  const start =
    pagination.total === 0 ? 0 : (currentPage - 1) * pagination.limit + 1;
  const end = Math.min(currentPage * pagination.limit, pagination.total);
  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages && pagination.totalPages > 0;

  return (
    <div className="border-border mt-5 flex flex-col gap-3 border-t pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground">
        Showing{" "}
        <span className="text-primary font-semibold">
          {start}–{end}
        </span>{" "}
        of <span className="text-primary font-semibold">{pagination.total}</span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="bg-secondary text-primary rounded-lg px-2.5 py-1.5 font-semibold tabular-nums">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={disabled || !canGoPrevious}
          className="border-border bg-background text-foreground hover:bg-secondary h-8"
        >
          <ChevronLeft aria-hidden="true" className="size-3.5" />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={disabled || !canGoNext}
          className="border-border bg-background text-foreground hover:bg-secondary h-8"
        >
          Next
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function AdminModal({
  title,
  eyebrow,
  description,
  onClose,
  closeDisabled = false,
  children,
  footer,
  size = "md",
}: {
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !closeDisabled) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeDisabled, onClose]);

  const sizeClass =
    size === "sm"
      ? "sm:max-w-md"
      : size === "lg"
        ? "sm:max-w-2xl"
        : "sm:max-w-lg";

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        aria-hidden="true"
        className="admin-overlay-enter bg-primary/40 fixed inset-0 backdrop-blur-[2px]"
      />
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={() => {
          if (!closeDisabled) {
            onClose();
          }
        }}
        className="fixed inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "admin-dialog-enter admin-panel-shadow border-border bg-card relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border sm:rounded-2xl",
          sizeClass,
        )}
      >
        <div className="border-border/80 flex items-start justify-between gap-4 border-b p-5 sm:p-6">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-accent text-[10px] font-semibold tracking-[0.16em] uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={titleId}
              className="font-heading text-primary mt-1 text-lg font-bold tracking-tight sm:text-xl"
            >
              {title}
            </h2>
            {description ? (
              <div
                id={descriptionId}
                className="text-muted-foreground mt-1.5 text-xs leading-relaxed sm:text-sm"
              >
                {description}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label="Close dialog"
            className="text-muted-foreground hover:bg-muted hover:text-primary rounded-lg p-2 transition-colors disabled:opacity-40"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        {children ? (
          <div className="admin-sheet-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {children}
          </div>
        ) : null}

        {footer ? (
          <div className="border-border bg-muted/40 flex flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end sm:p-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  eyebrow,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  isSubmitting = false,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  eyebrow?: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger" | "success";
  isSubmitting?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <AdminModal
      title={title}
      eyebrow={eyebrow}
      description={description}
      onClose={onClose}
      closeDisabled={isSubmitting}
      size="sm"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="border-border bg-background text-foreground hover:bg-secondary h-10"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={cn(
              "h-10 gap-2",
              tone === "danger"
                ? "bg-destructive hover:bg-destructive/90 text-white"
                : "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            {isSubmitting ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : null}
            {isSubmitting ? "Working..." : confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </AdminModal>
  );
}

export function AdminRefreshButton({
  onClick,
  isRefreshing,
  disabled = false,
  label = "Refresh",
}: {
  onClick: () => void;
  isRefreshing: boolean;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={disabled || isRefreshing}
      className="border-border bg-background text-foreground hover:bg-secondary h-10 gap-2 px-3.5 text-xs sm:text-sm"
    >
      <RefreshCw
        aria-hidden="true"
        className={cn(
          "size-3.5",
          isRefreshing && "animate-spin motion-reduce:animate-none",
        )}
      />
      {label}
    </Button>
  );
}
