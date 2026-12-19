import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "default",
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  tone?: "default" | "accent";
}) {
  return (
    <div className="border-border bg-card rounded-2xl border p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-muted-foreground pt-1 text-[11px] font-semibold tracking-[0.08em] uppercase sm:text-xs">
          {title}
        </p>
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            tone === "accent"
              ? "bg-accent/12 text-accent"
              : "bg-secondary text-primary",
          )}
        >
          <Icon aria-hidden="true" className="size-4 sm:size-4.5" />
        </div>
      </div>
      <p className="font-heading text-primary mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-[1.65rem]">
        {value}
      </p>
      <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}

export type BadgeTone = "pending" | "confirmed" | "completed" | "cancelled";

const BADGE_STYLES: Record<BadgeTone, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-accent/25 bg-secondary text-primary",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  cancelled: "border-destructive/25 bg-destructive/10 text-destructive",
};

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: BadgeTone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap sm:text-xs",
        BADGE_STYLES[tone],
      )}
    >
      {label}
    </span>
  );
}

export function SectionCard({
  id,
  title,
  description,
  action,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="border-border bg-card min-w-0 rounded-2xl border p-4 shadow-xs sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 sm:mb-5">
        <div className="min-w-0">
          <h2 className="font-heading text-primary text-base font-bold tracking-tight sm:text-lg">
            {title}
          </h2>
          {description ? (
            <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed sm:text-sm">
              {description}
            </p>
          ) : null}
        </div>
        {action ? (
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {action}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}
