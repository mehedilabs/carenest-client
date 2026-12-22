"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Baby,
  BadgeCheck,
  BrainCircuit,
  ChevronDown,
  HeartPulse,
  MapPin,
  ScanFace,
  Search,
  Sparkles,
  Stethoscope,
} from "lucide-react";

import { DoctorBookingModal } from "@/components/doctors/doctor-booking-modal";
import { HeroDashboard } from "@/components/home/hero-dashboard";
import { Button } from "@/components/ui/button";
import type { PublicDoctor } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const popularSpecialties: { name: string; icon: LucideIcon }[] = [
  { name: "Cardiology", icon: HeartPulse },
  { name: "Neurology", icon: BrainCircuit },
  { name: "Pediatrics", icon: Baby },
  { name: "Dermatology", icon: ScanFace },
];

const departmentOptions = [
  "Cardiology",
  "Dermatology",
  "Endocrinology",
  "General Medicine",
  "Internal Medicine",
  "Mental Health",
  "Neurology",
  "Ophthalmology",
  "Orthopedics",
  "Otolaryngology",
  "Pediatrics",
  "Women's Health",
];

const featuredCities = ["Dhaka", "Chattogram", "Sylhet"];
const cityOptions = ["Dhaka", "Chattogram", "Sylhet"];

const selectClass =
  "border-border bg-muted/50 text-foreground focus-visible:border-ring focus-visible:bg-card focus-visible:ring-ring/20 h-11 w-full min-w-0 cursor-pointer appearance-none rounded-xl border py-2 pr-9 pl-10 text-sm outline-none transition-colors focus-visible:ring-3 sm:h-12 sm:py-0 sm:text-sm";

const fieldIconClass =
  "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2";

export function HeroSection() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [selectedDoctor, setSelectedDoctor] = useState<{
    doctor: PublicDoctor;
    date: string | null;
  } | null>(null);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const search = String(formData.get("search") ?? "").trim();
    const department = String(formData.get("department") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const params = new URLSearchParams();

    if (search) {
      params.set("search", search);
    }
    if (department) {
      params.set("department", department);
    }
    if (city) {
      params.set("city", city);
    }

    const queryString = params.toString();
    router.push(queryString ? `/doctors?${queryString}` : "/doctors");
  };

  return (
    <section
      aria-labelledby="hero-heading"
      className="bg-background relative overflow-hidden"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="text-primary/[0.035] absolute inset-0 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="bg-accent/10 absolute -top-32 right-0 size-80 rounded-full blur-3xl sm:size-[32rem]" />
        <div className="bg-secondary/80 absolute top-1/3 -left-28 size-72 rounded-full blur-3xl sm:size-[26rem]" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-5 px-4 py-8 sm:gap-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-16 xl:gap-14 xl:py-20">
        <div className="contents lg:block lg:min-w-0">
          <motion.div
            initial={
              reduceMotion ? false : { opacity: 0, y: 18 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.65,
              delay: reduceMotion ? 0 : 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="min-w-0 order-1 lg:order-none"
          >
            <div className="mx-auto max-w-2xl text-center sm:mx-0 sm:text-left">
              <span className="bg-secondary text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold sm:text-xs">
                Verified specialists · Reliable appointments
              </span>

              <h1
                id="hero-heading"
                className="font-heading text-primary mt-2 text-xl font-bold tracking-tight text-balance sm:mt-3 sm:text-4xl"
              >
                Your Health Deserves the{" "}
                <span className="from-primary to-accent bg-gradient-to-r bg-clip-text text-transparent">
                  Right Care
                </span>
              </h1>

              <p className="text-muted-foreground mx-auto mt-1.5 max-w-xl text-sm leading-6 sm:mx-0 sm:mt-3 sm:text-base sm:leading-7">
                Discover verified specialists by department, city, or name,
                compare real patient reviews, and book appointments confidently
                from available consultation slots.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={
              reduceMotion ? false : { opacity: 0, y: 22 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.7,
              delay: reduceMotion ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="min-w-0 order-3 lg:order-none"
          >
            <form
              aria-label="Find a doctor"
              onSubmit={handleSearchSubmit}
              className="border-border bg-card shadow-primary/10 relative rounded-2xl border p-2.5 shadow-xl sm:p-4 lg:mt-6"
            >
              <div className="grid gap-2 sm:grid-cols-2 sm:gap-2.5">
                <div className="min-w-0 sm:col-span-2">
                  <label htmlFor="hero-search" className="sr-only">
                    Condition or doctor name
                  </label>
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className={cn(
                        fieldIconClass,
                        "text-muted-foreground left-3.5",
                      )}
                    />
                    <input
                      id="hero-search"
                      name="search"
                      type="search"
                      autoComplete="off"
                      placeholder="Doctor name or condition"
                      className="border-border bg-muted/50 text-foreground placeholder:text-muted-foreground/80 focus-visible:border-ring focus-visible:bg-card focus-visible:ring-ring/20 h-11 w-full min-w-0 rounded-xl border py-2 pr-3 pl-10 text-sm outline-none transition-colors focus-visible:ring-3 sm:h-12 sm:py-0 sm:text-sm"
                    />
                  </div>
                </div>

                <div className="min-w-0">
                  <label htmlFor="hero-specialty" className="sr-only">
                    Specialty or department
                  </label>
                  <div className="relative">
                    <Stethoscope
                      aria-hidden="true"
                      className={cn(fieldIconClass, "text-primary left-3.5")}
                    />
                    <select
                      id="hero-specialty"
                      name="department"
                      defaultValue=""
                      className={selectClass}
                    >
                      <option value="">All specialties</option>
                      {departmentOptions.map((department) => (
                        <option key={department} value={department}>
                          {department}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        fieldIconClass,
                        "text-muted-foreground right-3",
                      )}
                    />
                  </div>
                </div>

                <div className="min-w-0">
                  <label htmlFor="hero-location" className="sr-only">
                    Location
                  </label>
                  <div className="relative">
                    <MapPin
                      aria-hidden="true"
                      className={cn(fieldIconClass, "text-primary left-3.5")}
                    />
                    <select
                      id="hero-location"
                      name="city"
                      defaultValue=""
                      className={selectClass}
                    >
                      <option value="">All locations</option>
                      {cityOptions.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        fieldIconClass,
                        "text-muted-foreground right-3",
                      )}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="shadow-primary/15 h-11 w-full gap-2 rounded-xl text-sm font-semibold shadow-md sm:col-span-2 sm:h-12"
                >
                  <Search aria-hidden="true" className="size-4" />
                  Find a Doctor
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform duration-300 group-hover/button:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Button>
              </div>
            </form>

            <div className="mt-4 hidden space-y-3 sm:mt-5 sm:block">
              <div
                aria-label="Popular specialties"
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <span className="text-muted-foreground shrink-0 text-[10px] font-semibold tracking-[0.14em] uppercase sm:text-[11px]">
                  Specialties
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {popularSpecialties.map(({ name }) => (
                    <Link
                      key={name}
                      href={`/doctors?department=${encodeURIComponent(name)}`}
                      aria-label={`Browse ${name} specialists`}
                      className="group border-border bg-card text-primary hover:border-accent/60 hover:bg-secondary focus-visible:ring-ring/50 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none motion-reduce:transition-none sm:text-xs"
                    >
                      {name}
                    </Link>
                  ))}
                </div>
              </div>

              <div
                aria-label="Location shortcuts"
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <span className="text-muted-foreground shrink-0 text-[10px] font-semibold tracking-[0.14em] uppercase sm:text-[11px]">
                  Locations
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {featuredCities.map((city) => (
                    <Link
                      key={city}
                      href={`/doctors?city=${encodeURIComponent(city)}`}
                      aria-label={`Browse specialists in ${city}`}
                      className="group border-border bg-card text-muted-foreground hover:border-accent/60 hover:bg-secondary hover:text-primary focus-visible:ring-ring/50 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none motion-reduce:transition-none sm:text-xs"
                    >
                      {city}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <Link
              href="/ai-health-assistant"
              className="group text-primary hover:text-accent focus-visible:ring-ring/50 mt-4 hidden max-w-full items-start gap-2 rounded-2xl text-xs font-semibold transition-colors focus-visible:ring-3 focus-visible:outline-none sm:mt-5 sm:inline-flex"
            >
              <span className="bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full transition-colors duration-300 motion-reduce:transition-none"></span>
              <span className="min-w-0 leading-5 sm:leading-6">
                Not sure where to start?{" "}
                <span className="decoration-accent underline decoration-2 underline-offset-4">
                  Ask the AI Health Assistant
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="mt-1 size-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </motion.div>
        </div>

        <motion.div
          initial={
            reduceMotion ? false : { opacity: 0, x: 28, scale: 0.985 }
          }
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{
            duration: reduceMotion ? 0 : 0.78,
            delay: reduceMotion ? 0 : 0.18,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="min-w-0 order-2 lg:order-none"
        >
          <HeroDashboard
            onBook={(doctor, date) =>
              setSelectedDoctor({ doctor, date: date ?? null })
            }
          />
        </motion.div>
      </div>

      {selectedDoctor ? (
        <DoctorBookingModal
          doctor={selectedDoctor.doctor}
          initialDate={selectedDoctor.date}
          onClose={() => setSelectedDoctor(null)}
        />
      ) : null}
    </section>
  );
}
