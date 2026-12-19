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
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="dash-hero-soft border-border relative overflow-hidden rounded-[2rem] border px-6 pt-12 pb-6 shadow-lg sm:px-10 sm:pt-16 sm:pb-10 lg:px-14">
          {/* Soft glows */}
          <div
            aria-hidden="true"
            className="bg-accent/20 pointer-events-none absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full blur-3xl"
          />

          {/* Centered intro */}
          <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
            <span className="bg-card/80 text-primary border-border inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-xs backdrop-blur">
              <ShieldCheck aria-hidden="true" className="text-accent size-4" />
              Verified Specialist Directory
            </span>

            <h2
              id="home-find-specialists-heading"
              className="font-heading text-primary mt-5 text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl"
            >
              Find Specialists
            </h2>

            <p className="text-muted-foreground mt-5 max-w-2xl text-sm leading-7 sm:text-base sm:leading-8">
              Search CareNest&apos;s verified doctor directory by name or
              specialty, filter by department, city, and consultation fee, then
              compare ratings and available consultation slots before booking.
            </p>

            <div className="mt-8 flex flex-col items-center gap-4">
              <Link
                href="/doctors"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "group h-12 gap-2 rounded-full px-8 text-sm font-semibold shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:text-base",
                )}
              >
                Explore Verified Specialists
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
              <p className="text-muted-foreground flex items-center gap-1.5 text-xs sm:text-sm">
                <Building2
                  aria-hidden="true"
                  className="text-accent size-4 shrink-0"
                />
                Approved doctors from real CareNest clinic profiles
              </p>
            </div>
          </div>

          {/* Connected highlights strip */}
          <ul className="border-border bg-card/90 relative mt-12 grid grid-cols-1 divide-y overflow-hidden rounded-2xl border shadow-sm backdrop-blur sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x [&>li]:border-border sm:[&>li:nth-child(n+3)]:border-t lg:[&>li:nth-child(n+3)]:border-t-0 sm:[&>li:nth-child(even)]:border-l lg:[&>li:nth-child(even)]:border-l-0">
            {highlights.map(({ title, description, icon: Icon }, index) => (
              <li
                key={title}
                className="group hover:bg-secondary/50 relative p-6 transition-colors duration-300"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground flex size-11 items-center justify-center rounded-xl transition-colors duration-300">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-primary/20 font-heading text-sm font-bold tracking-widest"
                  >
                    0{index + 1}
                  </span>
                </div>
                <h3 className="font-heading text-primary mt-4 text-base font-bold">
                  {title}
                </h3>
                <p className="text-muted-foreground mt-1.5 text-xs leading-5 sm:text-sm sm:leading-6">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
