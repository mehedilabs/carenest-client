"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Baby,
  Bone,
  BrainCircuit,
  HeartPulse,
  Plus,
  ScanFace,
  Sparkles,
  Stethoscope,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DepartmentPattern =
  | "ecg"
  | "network"
  | "bubbles"
  | "arcs"
  | "grid"
  | "cross";

interface Department {
  name: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  pattern: DepartmentPattern;
}

const departments: Department[] = [
  {
    name: "Cardiology",
    tagline: "Heart & circulation",
    description:
      "Specialist care for heart rhythm, blood pressure, and vascular health.",
    icon: HeartPulse,
    pattern: "ecg",
  },
  {
    name: "Neurology",
    tagline: "Brain & nervous system",
    description:
      "Thoughtful support for headaches, nerve pain, and neurological health.",
    icon: BrainCircuit,
    pattern: "network",
  },
  {
    name: "Pediatrics",
    tagline: "Children & adolescents",
    description: "Growing bodies and curious minds, cared for at every stage.",
    icon: Baby,
    pattern: "bubbles",
  },
  {
    name: "Dermatology",
    tagline: "Skin, hair & nails",
    description:
      "Clear, considered guidance for skin, hair, and nail concerns.",
    icon: ScanFace,
    pattern: "arcs",
  },
  {
    name: "Orthopedics",
    tagline: "Bones, joints & mobility",
    description:
      "Care for bones, joints, and the way you move through everyday life.",
    icon: Bone,
    pattern: "grid",
  },
  {
    name: "General Medicine",
    tagline: "Everyday health",
    description:
      "Preventive care, common concerns, and a steady first point of contact.",
    icon: Stethoscope,
    pattern: "cross",
  },
];

function departmentHref(name: string) {
  return `/doctors?department=${encodeURIComponent(name)}`;
}

function ShowcaseDecoration({ pattern }: { pattern: DepartmentPattern }) {
  switch (pattern) {
    case "ecg":
      return (
        <>
          <div className="border-primary-foreground/10 absolute -top-16 -right-12 size-56 rounded-full border" />
          <svg
            aria-hidden="true"
            viewBox="0 0 560 220"
            preserveAspectRatio="none"
            className="text-accent/50 pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full"
          >
            <path
              d="M-20 145H120L140 145L154 108L172 186L190 126L204 145H306L324 145L338 112L356 180L374 128L388 145H580"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
            />
          </svg>
        </>
      );
    case "network":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 260 220"
          className="text-accent/45 pointer-events-none absolute top-4 -right-6 size-44"
        >
          <g fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M28 42L78 24L126 54L178 32L196 82L154 112L102 96L58 126L22 96Z" />
            <path d="M78 24L58 126M126 54L102 96L154 112M178 32L196 82M28 42L22 96" />
          </g>
          <g fill="currentColor">
            {[
              [28, 42],
              [78, 24],
              [126, 54],
              [178, 32],
              [196, 82],
              [154, 112],
              [102, 96],
              [58, 126],
              [22, 96],
            ].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" />
            ))}
          </g>
        </svg>
      );
    case "bubbles":
      return (
        <>
          <div className="border-primary-foreground/15 absolute -top-6 right-4 size-28 rounded-full border" />
          <div className="bg-accent/25 absolute top-16 right-20 size-12 rounded-full" />
          <div className="border-accent/40 absolute top-6 right-28 size-8 rounded-full border" />
        </>
      );
    case "arcs":
      return (
        <>
          <div className="border-primary-foreground/10 absolute top-10 -right-16 size-52 rounded-full border" />
          <div className="border-primary-foreground/15 absolute top-20 -right-8 size-36 rounded-full border" />
          <div className="border-accent/40 absolute top-28 right-2 size-20 rounded-full border" />
        </>
      );
    case "grid":
      return (
        <div className="text-primary-foreground/15 pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(135deg,transparent,black)]" />
      );
    case "cross":
      return (
        <Plus
          aria-hidden="true"
          strokeWidth={0.8}
          className="text-accent/30 pointer-events-none absolute top-2 -right-6 size-44"
        />
      );
  }
}

function ShowcaseContent({ department }: { department: Department }) {
  const Icon = department.icon;

  return (
    <div className="bg-primary text-primary-foreground absolute inset-0 overflow-hidden">
      {/* glow */}
      <div
        aria-hidden="true"
        className="bg-accent/40 absolute -top-20 -left-16 size-56 rounded-full blur-3xl"
      />
      <ShowcaseDecoration pattern={department.pattern} />

      <div className="relative z-10 flex h-full flex-col justify-start gap-2 p-3 sm:gap-3 sm:p-6">
        {/* icon */}
        <span className="border-primary-foreground/20 bg-primary-foreground/10 flex size-8 items-center justify-center rounded-lg border backdrop-blur-sm sm:size-12 sm:rounded-2xl">
          <Icon aria-hidden="true" className="size-4 sm:size-6" />
        </span>

        {/* text block */}
        <div className="min-w-0">
          <span className="border-primary-foreground/20 bg-primary-foreground/10 inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[8px] font-semibold tracking-[0.1em] uppercase backdrop-blur-sm sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[10px] sm:tracking-[0.14em]">
            <span
              aria-hidden="true"
              className="bg-accent size-1 shrink-0 rounded-full sm:size-1.5"
            />
            <span className="truncate">{department.tagline}</span>
          </span>
          <h3 className="font-heading mt-1 text-base leading-tight font-bold tracking-tight text-balance sm:mt-2 sm:text-3xl">
            {department.name}
          </h3>
          <p className="text-primary-foreground/70 mt-1 line-clamp-2 text-[10px] leading-4 sm:mt-1.5 sm:text-sm sm:leading-5">
            {department.description}
          </p>
        </div>
      </div>
    </div>
  );
}

function CompactItem({
  department,
  active,
  onActivate,
}: {
  department: Department;
  active: boolean;
  onActivate: () => void;
}) {
  const Icon = department.icon;

  return (
    <Link
      href={departmentHref(department.name)}
      aria-label={`Browse ${department.name} specialists`}
      onMouseEnter={onActivate}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) onActivate();
      }}
      className={cn(
        "group relative flex h-full w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border p-2 text-center transition-all duration-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-start sm:gap-3 sm:rounded-2xl sm:p-3 sm:text-left lg:p-4 motion-reduce:transition-none",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-lg"
          : "border-border bg-card text-primary hover:border-accent/50",
      )}
    >
      {active ? (
        <div
          aria-hidden="true"
          className="bg-accent/40 absolute -top-8 -right-6 size-24 rounded-full blur-2xl"
        />
      ) : null}

      <span
        className={cn(
          "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors sm:size-10 sm:rounded-xl lg:size-11",
          active
            ? "bg-primary-foreground/15 text-primary-foreground"
            : "bg-secondary text-primary",
        )}
      >
        <Icon aria-hidden="true" className="size-4 sm:size-5" />
      </span>

      <span className="relative z-10 min-w-0 w-full sm:flex-1">
        <span
          className={cn(
            "block truncate text-[8px] leading-[1.15] font-semibold tracking-[0.04em] uppercase sm:text-[10px] sm:tracking-[0.12em]",
            active ? "text-primary-foreground/70" : "text-accent",
          )}
        >
          {department.tagline}
        </span>
        <span className="mt-0.5 block truncate text-[12px] leading-[1.2] font-semibold sm:text-sm lg:text-base">
          {department.name}
        </span>
      </span>

      <ArrowUpRight
        aria-hidden="true"
        className={cn(
          "relative z-10 hidden size-4 shrink-0 transition-all duration-300 sm:block motion-reduce:transition-none",
          active
            ? "text-primary-foreground translate-x-0 opacity-100"
            : "text-muted-foreground -translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100",
        )}
      />
    </Link>
  );
}

export function BrowseDepartmentsSection() {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();

  const department = departments[active];

  const headerMotionProps = reduceMotion
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 14 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.35 },
        transition: { duration: 0.4, ease: "easeOut" as const },
      };

  const showcaseMotionProps = reduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0 },
      }
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.25, ease: "easeOut" as const },
      };

  return (
    <section
      aria-labelledby="browse-departments-heading"
      className="bg-background border-border relative overflow-hidden border-t"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-accent/10 absolute -top-32 right-0 size-[420px] rounded-full blur-3xl" />
        <div className="bg-primary/5 absolute -bottom-32 -left-24 size-[380px] rounded-full blur-3xl" />
      </div>

      {/* mobile e py-10, desktop e py-16/24 */}
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
        {/* Header */}
        <motion.div
          {...headerMotionProps}
          className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="mx-auto max-w-2xl text-center sm:mx-0 sm:text-left">
            <span className="bg-card/80 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold sm:bg-secondary sm:text-xs">
              Specialty index
            </span>
            <h2
              id="browse-departments-heading"
              className="font-heading text-primary mt-2 text-xl font-bold tracking-tight sm:mt-3 sm:text-4xl"
            >
              Find the Right Care{" "}
              <span className="from-primary to-accent bg-gradient-to-r bg-clip-text text-transparent">
                for Your Needs
              </span>
            </h2>
            <p className="text-muted-foreground mt-1.5 text-xs leading-5 sm:mt-3 sm:text-base sm:leading-7">
              Explore our medical departments and find the right specialist for
              your health needs.
            </p>
          </div>

          <Link
            href="/doctors"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "group h-11 shrink-0 justify-center gap-2 rounded-full px-6 text-sm font-semibold shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0",
            )}
          >
            All specialists
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
            />
          </Link>
        </motion.div>

        {/* Left: 2-column list · Right: small showcase */}
        <div className="mt-5 grid gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-12 lg:items-stretch lg:gap-6">
          {/* Showcase (top on mobile, right on desktop) */}
          <Link
            href={departmentHref(department.name)}
            aria-label={`Browse ${department.name} specialists`}
            className="focus-visible:ring-ring/50 relative order-1 block min-h-[170px] overflow-hidden rounded-2xl shadow-lg focus-visible:ring-3 focus-visible:outline-none sm:min-h-[270px] sm:rounded-3xl lg:order-2 lg:col-span-4 lg:min-h-0"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={department.name}
                {...showcaseMotionProps}
                className="absolute inset-0"
              >
                <ShowcaseContent department={department} />
              </motion.div>
            </AnimatePresence>
          </Link>

          {/* Compact list (below on mobile, left on desktop) */}
          <ul className="order-2 grid grid-cols-2 gap-2 sm:gap-3 lg:order-1 lg:col-span-8 lg:grid-rows-3">
            {departments.map((item, index) => (
              <motion.li
                key={item.name}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 16 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.45,
                  delay: reduceMotion ? 0 : index * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="min-w-0"
              >
                <CompactItem
                  department={item}
                  active={index === active}
                  onActivate={() => setActive(index)}
                />
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
