import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
} from "lucide-react";

import { HomeReveal } from "@/components/home/home-reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const highlights = [
  {
    title: "Search smarter",
    description:
      "Find doctors by name or specialty and narrow results by department or city.",
    icon: Search,
  },
  {
    title: "Filter by fee",
    description:
      "Set a minimum and maximum consultation fee that fits your care budget.",
    icon: SlidersHorizontal,
  },
  {
    title: "Compare clearly",
    description:
      "Sort verified specialists by patient rating or consultation fee.",
    icon: Star,
  },
  {
    title: "Book with confidence",
    description:
      "Open real available slots and reserve an online or in-person visit.",
    icon: CalendarClock,
  },
];

export function FindSpecialistsSection() {
  return (
    <section
      aria-labelledby="home-find-specialists-heading"
      className="bg-background border-border relative overflow-hidden border-t"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
        <div className="dash-hero-soft border-border relative overflow-hidden rounded-2xl border px-4 pt-8 pb-4 shadow-lg sm:rounded-[2rem] sm:px-10 sm:pt-14 sm:pb-8 lg:px-14 lg:pt-16 lg:pb-10">
          {/* Soft glows */}
          <div
            aria-hidden="true"
            className="bg-accent/20 pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full blur-3xl sm:size-80"
          />

          {/* Centered intro */}
          <HomeReveal
            direction="up"
            amount={0.35}
            className="relative mx-auto flex max-w-3xl flex-col items-center text-center"
          >
            <span className="bg-card/80 text-primary border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold shadow-xs backdrop-blur sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-[11px]">
              Verified Specialist Directory
            </span>

            <h2
              id="home-find-specialists-heading"
              className="font-heading text-primary mt-2 text-xl font-bold tracking-tight sm:mt-3 sm:text-4xl"
            >
              Find{" "}
              <span className="from-primary to-accent bg-gradient-to-r bg-clip-text text-transparent">
                Specialists
              </span>
            </h2>

            <p className="text-muted-foreground mt-1.5 max-w-2xl text-xs leading-5 sm:mt-3 sm:text-base sm:leading-7">
              Search CareNest&apos;s verified doctor directory by name or
              specialty, filter by department, city, and consultation fee, then
              compare ratings and available consultation slots before booking.
            </p>

            <div className="mt-5 flex flex-col items-center gap-2.5 sm:mt-7 sm:gap-3">
              <Link
                href="/doctors"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "group h-10 gap-1.5 rounded-full px-5 text-xs font-semibold shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:h-11 sm:gap-2 sm:px-6 sm:text-sm",
                )}
              >
                Explore Verified Specialists
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 sm:size-4"
                />
              </Link>
            </div>
          </HomeReveal>

          {/* Connected highlights strip */}
          <ul className="border-border bg-card/90 relative mt-6 grid grid-cols-1 divide-y overflow-hidden rounded-xl border shadow-sm backdrop-blur sm:mt-10 sm:grid-cols-2 sm:divide-y-0 sm:rounded-2xl lg:mt-12 lg:grid-cols-4 lg:divide-x [&>li]:border-border sm:[&>li:nth-child(n+3)]:border-t lg:[&>li:nth-child(n+3)]:border-t-0 sm:[&>li:nth-child(even)]:border-l lg:[&>li:nth-child(even)]:border-l-0">
            {highlights.map(({ title, description, icon: Icon }, index) => (
              <li
                key={title}
                className="group hover:bg-secondary/50 relative p-3.5 transition-colors duration-300 sm:p-5 lg:p-6"
              >
                <HomeReveal
                  direction={index % 2 === 0 ? "left" : "right"}
                  delay={index * 0.08}
                  amount={0.15}
                  className="h-full"
                >
                  <div className="flex items-center justify-between">
                    <span className="bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground flex size-8 items-center justify-center rounded-lg transition-colors duration-300 sm:size-10 sm:rounded-xl lg:size-11">
                      <Icon aria-hidden="true" className="size-4 sm:size-5" />
                    </span>
                  </div>
                  <h3 className="font-heading text-primary mt-2.5 text-sm font-bold sm:mt-4 sm:text-base">
                    {title}
                  </h3>
                  <p className="text-muted-foreground mt-1 text-[11px] leading-4 sm:mt-1.5 sm:text-xs sm:leading-5 lg:text-sm lg:leading-6">
                    {description}
                  </p>
                </HomeReveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
