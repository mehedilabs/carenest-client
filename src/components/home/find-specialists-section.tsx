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
      className="bg-background border-border border-t"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="dash-hero-soft border-border relative overflow-hidden rounded-3xl border p-6 shadow-sm sm:p-10 lg:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div className="min-w-0">
              <span className="bg-card/80 text-primary border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
                <ShieldCheck aria-hidden="true" className="text-accent size-3.5" />
                Verified Specialist Directory
              </span>
              <h2
                id="home-find-specialists-heading"
                className="font-heading text-primary mt-4 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl"
              >
                Find Specialists
              </h2>
              <p className="text-muted-foreground mt-4 max-w-xl text-sm leading-7 sm:text-base">
                Search CareNest&apos;s verified doctor directory by name or
                specialty, filter by department, city, and consultation fee,
                then compare ratings and available consultation slots before
                booking.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/doctors"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "h-12 gap-2 px-6 text-sm font-semibold shadow-xs sm:text-base",
                  )}
                >
                  Explore Verified Specialists
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs sm:text-sm">
                  <Building2 aria-hidden="true" className="size-4 shrink-0" />
                  Approved doctors from real CareNest clinic profiles
                </p>
              </div>
            </div>

            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {highlights.map(({ title, description, icon: Icon }) => (
                <li
                  key={title}
                  className="border-border bg-card rounded-2xl border p-4 shadow-xs sm:p-5"
                >
                  <span className="bg-secondary text-primary flex size-10 items-center justify-center rounded-xl">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="font-heading text-primary mt-3 text-sm font-bold sm:text-base">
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
      </div>
    </section>
  );
}
