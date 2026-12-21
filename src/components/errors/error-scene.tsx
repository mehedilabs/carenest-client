import type { ReactNode } from "react";
import { HeartPulse, Search, ShieldCheck, Stethoscope } from "lucide-react";

import { cn } from "@/lib/utils";

type ErrorSceneProps = {
  headingId: string;
  eyebrow: string;
  title: string;
  description: string;
  note: string;
  variant: "not-found" | "error";
  standalone?: boolean;
  children: ReactNode;
};

function SceneIllustration({ variant }: { variant: "not-found" | "error" }) {
  const isNotFound = variant === "not-found";

  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[19rem] sm:max-w-[22rem]"
    >
      <div className="relative aspect-square">
        {/* Central card */}
        <div className="absolute inset-0 flex items-center justify-center p-7 sm:p-8">
          <div className="border-border bg-card shadow-primary/10 relative flex aspect-square w-full max-w-[13rem] flex-col items-center justify-center rounded-[2rem] border shadow-xl">
            <span
              className={cn(
                "absolute -top-5 flex size-11 items-center justify-center rounded-2xl shadow-lg sm:size-12",
                isNotFound
                  ? "bg-primary text-primary-foreground shadow-primary/20"
                  : "bg-accent text-accent-foreground shadow-accent/25",
              )}
            >
              {isNotFound ? (
                <Search className="size-5" />
              ) : (
                <HeartPulse className="size-5" />
              )}
            </span>

            {isNotFound ? (
              <>
                <span className="font-heading text-primary text-5xl font-bold tracking-tight">
                  404
                </span>
                <span className="text-muted-foreground mt-2 text-[10px] font-semibold tracking-[0.2em] uppercase">
                  Page not found
                </span>
              </>
            ) : (
              <>
                <HeartPulse className="text-primary size-12" />
                <span className="text-muted-foreground mt-3 text-[10px] font-semibold tracking-[0.2em] uppercase">
                  Care continues
                </span>
              </>
            )}

            <span
              className={cn(
                "mt-4 h-1 w-10 rounded-full",
                isNotFound ? "bg-accent" : "bg-primary/30",
              )}
            />
          </div>
        </div>

        {/* Floating status chips */}
        <div className="border-border bg-card/95 text-primary shadow-primary/5 absolute top-6 right-0 flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-semibold whitespace-nowrap shadow-sm backdrop-blur sm:right-2 sm:px-3">
          <Stethoscope className="text-accent size-3.5 shrink-0" />
          {isNotFound ? "Care is here" : "We're here to help"}
        </div>
        <div className="border-border bg-card/95 text-primary shadow-primary/5 absolute bottom-4 left-0 flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-semibold whitespace-nowrap shadow-sm backdrop-blur sm:left-2 sm:px-3">
          <ShieldCheck className="text-accent size-3.5 shrink-0" />
          {isNotFound ? "Still connected" : "Secure platform"}
        </div>
      </div>
    </div>
  );
}

/**
 * Shared presentational shell for CareNest error boundaries. It intentionally
 * contains no data fetching, routing, or hooks so it can be rendered by the
 * server-side not-found page as well as the client-side error boundaries.
 */
export function ErrorScene({
  headingId,
  eyebrow,
  title,
  description,
  note,
  variant,
  standalone = false,
  children,
}: ErrorSceneProps) {
  const EyebrowIcon = variant === "not-found" ? Search : HeartPulse;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "bg-muted/40 relative flex items-center overflow-hidden",
        standalone
          ? "min-h-screen py-10 sm:py-14"
          : "min-h-[calc(100vh-4rem)] py-10 sm:py-16",
      )}
    >
      {/* Background decoration */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="text-border/50 absolute inset-0 [background-image:linear-gradient(currentColor_1px,transparent_1px),linear-gradient(90deg,currentColor_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="bg-accent/10 absolute -top-24 right-0 size-80 rounded-full blur-3xl sm:size-[28rem]" />
        <div className="bg-secondary/70 absolute -bottom-32 -left-20 size-72 rounded-full blur-3xl sm:size-96" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="dash-hero-soft border-border relative overflow-hidden rounded-[1.75rem] border px-5 py-9 shadow-lg sm:rounded-[2rem] sm:px-8 sm:py-12 lg:px-12 lg:py-14">
          <div
            aria-hidden="true"
            className="via-accent/70 absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent"
          />

          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
            <div className="text-center lg:text-left">
              <span className="border-border bg-card/85 text-primary inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-xs backdrop-blur">
                <EyebrowIcon
                  aria-hidden="true"
                  className="text-accent size-4"
                />
                {eyebrow}
              </span>

              <h1
                id={headingId}
                className="font-heading text-primary mt-6 text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl"
              >
                {title}
              </h1>

              <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-sm leading-7 sm:text-base sm:leading-8 lg:mx-0">
                {description}
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
                {children}
              </div>

              <p className="text-muted-foreground mt-6 flex items-center justify-center gap-2 text-xs leading-5 lg:justify-start">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-accent size-3.5 shrink-0"
                />
                {note}
              </p>
            </div>

            <SceneIllustration variant={variant} />
          </div>
        </div>
      </div>
    </section>
  );
}
