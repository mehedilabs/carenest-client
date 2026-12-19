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
  neutral: "border-[#d9d3c5] bg-[#f3efe4] text-[#5f6b65]",
  success: "border-[#c7e1d2] bg-[#e7f4ec] text-[#1f6b4f]",
  warning: "border-[#ecd8a6] bg-[#fbf2db] text-[#855c18]",
  danger: "border-[#efc9bd] bg-[#fae9e3] text-[#a23e2b]",
  info: "border-[#c6dce2] bg-[#e8f2f5] text-[#2a6274]",
  accent: "border-[#f0d0be] bg-[#f9ebe3] text-[#b14f32]",
  violet: "border-[#dcd2ec] bg-[#f2edf9] text-[#64498a]",
};

export const adminInputClass =
  "h-10 w-full rounded-xl border border-admin-line bg-admin-surface px-3 text-sm text-admin-ink shadow-[inset_0_1px_2px_rgba(16,45,39,0.04)] outline-none transition placeholder:text-admin-muted/65 focus:border-admin-moss focus:ring-4 focus:ring-admin-mint/70 disabled:cursor-not-allowed disabled:opacity-60";

export const adminSelectClass =
  "h-10 rounded-xl border border-admin-line bg-admin-surface px-3 text-sm text-admin-ink shadow-[inset_0_1px_2px_rgba(16,45,39,0.04)] outline-none transition focus:border-admin-moss focus:ring-4 focus:ring-admin-mint/70 disabled:cursor-not-allowed disabled:opacity-60";

export const adminPanelClass =
  "admin-panel-shadow rounded-[26px] border border-admin-line bg-admin-surface";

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
    <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 max-w-3xl">
        <p className="text-admin-coral flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] uppercase sm:text-[11px]">
          <span
            aria-hidden="true"
            className="bg-admin-coral/60 h-px w-6 shrink-0"
          />
          {eyebrow}
        </p>
        <h1 className="font-heading text-admin-ink mt-2 text-3xl leading-[1.05] font-bold tracking-[-0.04em] sm:text-4xl lg:text-[2.75rem]">
          {title}
        </h1>
        {description ? (
          <p className="text-admin-muted mt-3 max-w-2xl text-sm leading-relaxed sm:text-[15px]">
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
    <section className={cn(adminPanelClass, "min-w-0", className)}>
      <div className={cn("p-5 sm:p-6", bodyClassName)}>
        {title || description || action ? (
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              {title ? (
                <h2 className="font-heading text-admin-ink text-lg font-bold tracking-[-0.02em] sm:text-xl">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p className="text-admin-muted mt-1 text-xs leading-relaxed sm:text-sm">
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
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
  xl: "size-16 rounded-[20px] text-lg",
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
        "bg-admin-mint text-admin-moss ring-admin-line/70 relative flex shrink-0 items-center justify-center overflow-hidden font-bold ring-1",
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
        "animate-pulse rounded-2xl bg-[#e9e3d5] motion-reduce:animate-none",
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
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#efc9bd] bg-[#fae9e3]/70 p-5 sm:flex-row sm:items-center"
    >
      <div className="text-[#923a29] flex items-start gap-3 text-sm">
        <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <div>
          <p className="font-semibold">Something needs another look</p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-85 sm:text-sm">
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
          className="border-[#e3b8ab] bg-transparent text-[#923a29] hover:bg-[#f5dcd4]"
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-line bg-[#faf7ef] px-5 py-12 text-center">
      <span className="bg-admin-mint text-admin-moss ring-admin-line/60 flex size-12 items-center justify-center rounded-2xl ring-1">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p className="font-heading text-admin-ink mt-4 text-base font-bold">
        {title}
      </p>
      <p className="text-admin-muted mt-1.5 max-w-md text-xs leading-relaxed sm:text-sm">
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
    <div className="border-admin-line/80 mt-5 flex flex-col gap-3 border-t pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="text-admin-muted">
        Showing{" "}
        <span className="text-admin-ink font-semibold">
          {start}–{end}
        </span>{" "}
        of <span className="text-admin-ink font-semibold">{pagination.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <span className="bg-[#f3efe4] text-admin-ink rounded-lg px-2.5 py-1.5 font-semibold">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={disabled || !canGoPrevious}
          className="border-admin-line bg-admin-surface text-admin-ink hover:bg-[#f3efe4] h-8"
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
          className="border-admin-line bg-admin-surface text-admin-ink hover:bg-[#f3efe4] h-8"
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
        className="admin-overlay-enter bg-admin-ink/50 fixed inset-0 backdrop-blur-[2px]"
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
          "admin-dialog-enter admin-panel-shadow border-admin-line bg-admin-surface relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border sm:rounded-[28px]",
          sizeClass,
        )}
      >
        <div className="border-admin-line/80 flex items-start justify-between gap-4 border-b p-5 sm:p-6">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-admin-coral text-[10px] font-bold tracking-[0.2em] uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={titleId}
              className="font-heading text-admin-ink mt-1 text-xl font-bold tracking-[-0.02em]"
            >
              {title}
            </h2>
            {description ? (
              <div
                id={descriptionId}
                className="text-admin-muted mt-1.5 text-xs leading-relaxed sm:text-sm"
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
            className="text-admin-muted hover:bg-[#f3efe4] hover:text-admin-ink rounded-xl p-2 transition-colors disabled:opacity-40"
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
          <div className="border-admin-line/80 bg-[#fbf8f0] flex flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end sm:p-5">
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
            className="border-admin-line bg-admin-surface text-admin-ink hover:bg-[#f3efe4] h-10"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={cn(
              "h-10",
              tone === "danger"
                ? "bg-[#ad4934] text-white hover:bg-[#943d2b]"
                : tone === "success"
                  ? "bg-admin-moss text-white hover:bg-[#185849]"
                  : "bg-admin-ink text-white hover:bg-admin-ink-soft",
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
      className="border-admin-line bg-admin-surface text-admin-ink hover:bg-[#f3efe4] h-10 gap-2 px-3.5 text-xs sm:text-sm"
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
