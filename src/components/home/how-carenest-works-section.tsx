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
    <div className="border-border bg-secondary/40 rounded-lg border p-2 sm:rounded-xl sm:p-2.5 lg:p-3">
      <div className="border-border bg-card text-muted-foreground flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] shadow-xs sm:gap-2 sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-[11px] lg:px-3 lg:py-2 lg:text-xs">
        <Search
          aria-hidden="true"
          className="text-accent size-2.5 shrink-0 sm:size-3 lg:size-3.5"
        />
        <span>Specialty or doctor</span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1 sm:mt-1.5 sm:gap-1.5">
        {["Department", "City", "Fee"].map((label) => (
          <span
            key={label}
            className="border-border bg-card text-muted-foreground rounded-full border px-1.5 py-0.5 text-[8px] font-medium sm:px-2 sm:text-[9px] lg:text-[10px]"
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
    <div className="border-border bg-secondary/40 rounded-lg border p-2 sm:rounded-xl sm:p-2.5 lg:p-3">
      <div className="text-primary flex items-center gap-1.5 text-[10px] font-semibold sm:gap-2 sm:text-[11px] lg:text-xs">
        <CalendarDays
          aria-hidden="true"
          className="text-accent size-3 sm:size-3.5 lg:size-4"
        />
        Choose a date &amp; time
      </div>
      <div className="mt-1.5 grid grid-cols-3 gap-1 sm:mt-2 sm:gap-1.5 lg:mt-3">
        {[0, 1, 2].map((item) => (
          <span
            key={item}
            className={cn(
              "h-5 rounded-md border sm:h-6 lg:h-8 lg:rounded-lg",
              item === 0
                ? "border-accent/40 bg-accent/10"
                : "border-border bg-card",
            )}
          />
        ))}
      </div>
      <p className="text-muted-foreground mt-1.5 flex items-center gap-1 text-[8px] sm:mt-1.5 sm:gap-1.5 sm:text-[9px] lg:mt-2 lg:text-[10px]">
        <Clock3 aria-hidden="true" className="size-2.5 sm:size-3" />
        Slots come from the doctor&apos;s schedule
      </p>
    </div>
  );
}

function PaymentPreview() {
  return (
    <div className="border-border bg-secondary/40 rounded-lg border p-2 sm:rounded-xl sm:p-2.5 lg:p-3">
      <div className="flex items-center gap-2 sm:gap-2.5 lg:gap-3">
        <span className="bg-accent/10 text-accent flex size-6 shrink-0 items-center justify-center rounded-md sm:size-7 sm:rounded-lg lg:size-9 lg:rounded-xl">
          <CreditCard
            aria-hidden="true"
            className="size-3 sm:size-3.5 lg:size-4"
          />
        </span>
        <div className="min-w-0">
          <p className="text-primary text-[10px] font-semibold sm:text-[11px] lg:text-xs">
            Stripe Checkout
          </p>
          <p className="text-muted-foreground text-[8px] sm:text-[9px] lg:text-[10px]">
            Secure online payment
          </p>
        </div>
        <LockKeyhole
          aria-hidden="true"
          className="text-accent ml-auto size-3 shrink-0 sm:size-3.5 lg:size-4"
        />
      </div>
      <p className="text-muted-foreground border-border mt-1.5 border-t pt-1.5 text-[8px] leading-3.5 sm:mt-2 sm:pt-1.5 sm:text-[9px] sm:leading-4 lg:mt-3 lg:pt-2 lg:text-[10px]">
        Your slot is held for five minutes while you complete payment.
      </p>
    </div>
  );
}

function ConsultationPreview() {
  return (
    <div className="border-border bg-secondary/40 rounded-lg border p-2 sm:rounded-xl sm:p-2.5 lg:p-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <span className="text-primary inline-flex min-w-0 items-center gap-1 text-[10px] font-semibold sm:gap-1.5 sm:text-[11px] lg:text-xs">
          <CalendarCheck2
            aria-hidden="true"
            className="text-accent size-2.5 sm:size-3 lg:size-3.5"
          />
          Confirmed appointment
        </span>
        <span className="bg-accent/10 text-accent shrink-0 rounded-full px-1.5 py-0.5 text-[7px] font-bold sm:px-2 sm:text-[8px] lg:text-[9px]">
          CONFIRMED
        </span>
      </div>
      <div className="text-muted-foreground mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[8px] sm:mt-2 sm:gap-x-2.5 sm:text-[9px] lg:mt-3 lg:gap-x-3 lg:gap-y-1.5 lg:text-[10px]">
        <span className="inline-flex items-center gap-1">
          <FileText aria-hidden="true" className="size-2.5 sm:size-3" />
          Prescriptions
        </span>
        <span className="inline-flex items-center gap-1">
          <NotebookPen aria-hidden="true" className="size-2.5 sm:size-3" />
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
        viewport: { once: true, amount: 0.1 },
        transition: { duration: 0.4, ease: "easeOut" as const },
      };

  return (
    <section
      id="how-carenest-works"
      aria-labelledby="how-carenest-works-heading"
      className="bg-background border-border relative scroll-mt-16 overflow-hidden border-t"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="text-primary/[0.04] absolute inset-0 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="bg-accent/10 absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full blur-3xl" />
        <div className="bg-primary/5 absolute -bottom-32 -left-24 size-[360px] rounded-full blur-3xl" />
      </div>

      {/* mobile e py-8, tab sm:py-12, pc lg:py-20 */}
      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-20">
        {/* Header */}
        <motion.div
          {...headerMotionProps}
          className="flex flex-col gap-4 sm:gap-6"
        >
          <div className="mx-auto max-w-2xl text-center sm:mx-0 sm:text-left">
            <span className="bg-card/80 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold sm:bg-secondary sm:text-xs">
              The CareNest path
            </span>
            <h2
              id="how-carenest-works-heading"
              className="font-heading text-primary mt-2 scroll-mt-20 text-xl font-bold tracking-tight sm:mt-3 sm:text-4xl"
            >
              How CareNest{" "}
              <span className="from-primary to-accent bg-gradient-to-r bg-clip-text text-transparent">
                works
              </span>
            </h2>
            <p className="text-muted-foreground mt-1.5 text-xs leading-5 sm:mt-3 sm:text-base sm:leading-7">
              Four clear steps from finding the right specialist to keeping your{" "}
              <br className="hidden lg:block" />
              care records in one place.
            </p>
          </div>
        </motion.div>

        {/* Steps */}
        <div className="relative mt-5 sm:mt-10 lg:mt-12">
          {/* Desktop connector line */}
          <span
            aria-hidden="true"
            className="from-border via-accent/50 to-border absolute top-[2.75rem] right-8 left-8 hidden h-px bg-gradient-to-r lg:block"
          />

          <ol
            aria-label="How CareNest works"
            className="relative grid gap-2.5 sm:gap-4 lg:grid-cols-4 lg:gap-4"
          >
            {steps.map((step, index) => {
              const Icon = step.icon;
              const stepMotionProps = reduceMotion
                ? { initial: false as const }
                : {
                    initial: { opacity: 0, y: 20 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true, amount: 0.05 },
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
                  <div className="border-border bg-card hover:border-accent/40 relative flex h-full flex-col overflow-hidden rounded-xl border p-3 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg sm:rounded-2xl sm:p-4 lg:rounded-3xl lg:p-5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
                    {/* Top accent bar */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r sm:h-1",
                        step.accentBar,
                      )}
                    />

                    {/* Medallion */}
                    <span
                      className={cn(
                        "relative z-10 flex size-8 items-center justify-center rounded-lg shadow-md transition-transform duration-300 group-hover:scale-105 sm:size-10 sm:rounded-xl lg:size-11 lg:rounded-2xl motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                        step.medallion,
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-3.5 sm:size-4.5 lg:size-5"
                      />
                    </span>

                    <p className="text-accent relative z-10 mt-2 text-[8px] font-semibold tracking-[0.16em] uppercase sm:mt-3 sm:text-[9px] sm:tracking-[0.2em] lg:mt-3 lg:text-[10px] lg:tracking-[0.22em]">
                      Step 0{index + 1}
                    </p>
                    <h3 className="font-heading text-primary relative z-10 mt-0.5 text-sm font-bold tracking-tight sm:mt-1 sm:text-base lg:mt-1.5 lg:text-lg">
                      {step.title}
                    </h3>
                    <p className="text-muted-foreground relative z-10 mt-1 text-[11px] leading-4 sm:mt-1.5 sm:text-xs sm:leading-5 lg:mt-2 lg:text-sm lg:leading-6">
                      {step.description}
                    </p>

                    {/* Preview */}
                    <div className="relative z-10 mt-2 sm:mt-3 lg:mt-4">
                      <StepPreview preview={step.preview} />
                    </div>

                    {step.href ? (
                      <Link
                        href={step.href}
                        className="group/link text-primary hover:text-accent focus-visible:outline-accent relative z-10 mt-2 inline-flex items-center gap-1 text-[11px] font-semibold underline decoration-accent decoration-2 underline-offset-4 transition-colors sm:mt-3 sm:gap-1.5 sm:text-xs lg:text-sm focus-visible:outline-2 focus-visible:outline-offset-4"
                      >
                        Find a doctor
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3 transition-transform duration-300 group-hover/link:translate-x-1 sm:size-3.5 lg:size-4 motion-reduce:transition-none motion-reduce:group-hover/link:translate-x-0"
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
