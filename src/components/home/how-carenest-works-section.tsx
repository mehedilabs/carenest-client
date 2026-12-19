"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  Clock3,
  CreditCard,
  FileText,
  LockKeyhole,
  NotebookPen,
  Route,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";

type StepPreview = "search" | "slot" | "payment" | "consultation";

interface JourneyStep {
  title: string;
  description: string;
  icon: LucideIcon;
  preview: StepPreview;
  href?: string;
  accentBar: string;
  medallion: string;
}

const steps: JourneyStep[] = [
  {
    title: "Find Doctor",
    description:
      "Search verified specialists by name or specialty, then narrow the directory by department, city, and consultation fee.",
    icon: Search,
    preview: "search",
    href: "/doctors",
    accentBar: "from-accent via-accent/60 to-transparent",
    medallion: "bg-accent text-white shadow-accent/30",
  },
  {
    title: "Pick Slot",
    description:
      "Choose an available date and time from the doctor's schedule, review the visit mode and fee, then reserve the slot.",
    icon: CalendarDays,
    preview: "slot",
    accentBar: "from-primary via-primary/50 to-transparent",
    medallion: "bg-primary text-primary-foreground shadow-primary/25",
  },
  {
    title: "Instant Payment",
    description:
      "Complete payment through Stripe Checkout while your slot is held for five minutes. Your booking is confirmed after Stripe reports a successful payment.",
    icon: CreditCard,
    preview: "payment",
    accentBar: "from-primary via-primary/50 to-transparent",
    medallion: "bg-primary text-primary-foreground shadow-primary/25",
  },
  {
    title: "Get Consultation",
    description:
      "Attend at your booked time, online or in person. Your confirmed appointment, date, time, and visit mode stay available under My Appointments in your Patient Dashboard, and prescriptions or consultation notes appear after the visit.",
    icon: CalendarCheck2,
    preview: "consultation",
    accentBar: "from-primary via-primary/50 to-transparent",
    medallion: "bg-primary text-primary-foreground shadow-primary/25",
  },
];

function SearchPreview() {
  return (
    <div className="border-border bg-secondary/40 rounded-2xl border p-3">
      <div className="border-border bg-card text-muted-foreground flex items-center gap-2 rounded-xl border px-3 py-2 text-xs shadow-xs">
        <Search aria-hidden="true" className="text-accent size-3.5 shrink-0" />
        <span>Specialty or doctor</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {["Department", "City", "Fee"].map((label) => (
          <span
            key={label}
            className="border-border bg-card text-muted-foreground rounded-full border px-2 py-1 text-[10px] font-medium"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function SlotPreview() {
  return (
    <div className="border-border bg-secondary/40 rounded-2xl border p-3">
      <div className="text-primary flex items-center gap-2 text-xs font-semibold">
        <CalendarDays aria-hidden="true" className="text-accent size-4" />
        Choose a date &amp; time
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((item) => (
          <span
            key={item}
            className={cn(
              "h-8 rounded-lg border",
              item === 0
                ? "border-accent/40 bg-accent/10"
                : "border-border bg-card",
            )}
          />
        ))}
      </div>
      <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-[10px]">
        <Clock3 aria-hidden="true" className="size-3" />
        Slots come from the doctor&apos;s schedule
      </p>
    </div>
  );
}

function PaymentPreview() {
  return (
    <div className="border-border bg-secondary/40 rounded-2xl border p-3">
      <div className="flex items-center gap-3">
        <span className="bg-accent/10 text-accent flex size-9 shrink-0 items-center justify-center rounded-xl">
          <CreditCard aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-primary text-xs font-semibold">Stripe Checkout</p>
          <p className="text-muted-foreground text-[10px]">
            Secure online payment
          </p>
        </div>
        <LockKeyhole
          aria-hidden="true"
          className="text-accent ml-auto size-4 shrink-0"
        />
      </div>
      <p className="text-muted-foreground border-border mt-3 border-t pt-2 text-[10px] leading-4">
        Your slot is held for five minutes while you complete payment.
      </p>
    </div>
  );
}

function ConsultationPreview() {
  return (
    <div className="border-border bg-secondary/40 rounded-2xl border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-primary inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold">
          <CalendarCheck2 aria-hidden="true" className="text-accent size-3.5" />
          Confirmed appointment
        </span>
        <span className="bg-accent/10 text-accent shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold">
          CONFIRMED
        </span>
      </div>
      <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[10px]">
        <span className="inline-flex items-center gap-1">
          <FileText aria-hidden="true" className="size-3" />
          Prescriptions
        </span>
        <span className="inline-flex items-center gap-1">
          <NotebookPen aria-hidden="true" className="size-3" />
          Consultation notes
        </span>
      </div>
    </div>
  );
}

function StepPreview({ preview }: { preview: StepPreview }) {
  switch (preview) {
    case "search":
      return <SearchPreview />;
    case "slot":
      return <SlotPreview />;
    case "payment":
      return <PaymentPreview />;
    case "consultation":
      return <ConsultationPreview />;
  }
}

export function HowCareNestWorksSection() {
  const reduceMotion = useReducedMotion();

  const headerMotionProps = reduceMotion
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 14 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.35 },
        transition: { duration: 0.4, ease: "easeOut" as const },
      };

  return (
    <section
      aria-labelledby="how-carenest-works-heading"
      className="bg-background border-border relative overflow-hidden border-t"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="text-primary/[0.04] absolute inset-0 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="bg-accent/10 absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full blur-3xl" />
        <div className="bg-primary/5 absolute -bottom-32 -left-24 size-[360px] rounded-full blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        {/* Header */}
        <motion.div
          {...headerMotionProps}
          className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl">
            <span className="border-border bg-card text-accent inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase shadow-xs">
              <Route aria-hidden="true" className="size-3.5" />
              The CareNest path
            </span>
            <h2
              id="how-carenest-works-heading"
              className="font-heading text-primary mt-5 text-4xl leading-[1.04] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl"
            >
              How CareNest <span className="text-accent">works.</span>
            </h2>
            <p className="text-muted-foreground mt-4 max-w-xl text-sm leading-7 sm:text-base sm:leading-8">
              Four clear steps from finding the right specialist to keeping your
              care records in one place.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="border-border bg-card rounded-2xl border px-4 py-3 text-center shadow-xs">
              <p className="font-heading text-primary text-2xl font-bold tabular-nums">
                4
              </p>
              <p className="text-muted-foreground text-[10px] font-semibold tracking-[0.18em] uppercase">
                Steps
              </p>
            </div>
            <div className="border-border bg-card rounded-2xl border px-4 py-3 text-center shadow-xs">
              <p className="font-heading text-accent text-2xl font-bold tabular-nums">
                ~2
              </p>
              <p className="text-muted-foreground text-[10px] font-semibold tracking-[0.18em] uppercase">
                Minutes
              </p>
            </div>
          </div>
        </motion.div>

        {/* Steps */}
        <div className="relative mt-12 sm:mt-14">
          {/* Desktop connector line */}
          <span
            aria-hidden="true"
            className="from-border via-accent/50 to-border absolute top-[3.25rem] right-8 left-8 hidden h-px bg-gradient-to-r lg:block"
          />

          <ol
            aria-label="How CareNest works"
            className="relative grid gap-5 sm:gap-6 lg:grid-cols-4 lg:gap-5"
          >
            {steps.map((step, index) => {
              const Icon = step.icon;
              const stepMotionProps = reduceMotion
                ? { initial: false as const }
                : {
                    initial: { opacity: 0, y: 20 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true, amount: 0.15 },
                    transition: {
                      duration: 0.45,
                      ease: "easeOut" as const,
                      delay: index * 0.09,
                    },
                  };

              return (
                <motion.li
                  key={step.title}
                  {...stepMotionProps}
                  className="group relative min-w-0"
                >
                  <div className="border-border bg-card hover:border-accent/40 relative flex h-full flex-col overflow-hidden rounded-3xl border p-5 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 sm:p-6">
                    {/* Top accent bar */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 top-0 h-1 bg-gradient-to-r",
                        step.accentBar,
                      )}
                    />

                    {/* Ghost numeral */}
                    <span
                      aria-hidden="true"
                      className="font-heading text-primary/[0.05] pointer-events-none absolute -top-3 right-3 text-7xl leading-none font-bold select-none"
                    ></span>

                    {/* Medallion */}
                    <span
                      className={cn(
                        "relative z-10 flex size-12 items-center justify-center rounded-2xl shadow-md transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                        step.medallion,
                      )}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                    </span>

                    <p className="text-accent relative z-10 mt-4 text-[10px] font-semibold tracking-[0.22em] uppercase">
                      Step 0{index + 1}
                    </p>
                    <h3 className="font-heading text-primary relative z-10 mt-1.5 text-xl font-bold tracking-tight">
                      {step.title}
                    </h3>
                    <p className="text-muted-foreground relative z-10 mt-2 text-sm leading-6">
                      {step.description}
                    </p>

                    {/* Preview */}
                    <div className="relative z-10 mt-5">
                      <StepPreview preview={step.preview} />
                    </div>

                    {step.href ? (
                      <Link
                        href={step.href}
                        className="group/link text-primary hover:text-accent focus-visible:outline-accent relative z-10 mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
                      >
                        Find a doctor
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 transition-transform duration-300 group-hover/link:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/link:translate-x-0"
                        />
                      </Link>
                    ) : null}
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
