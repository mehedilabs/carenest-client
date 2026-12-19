"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  ChevronDown,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Stethoscope,
  Video,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const specialties = [
  "Cardiology",
  "Dermatology",
  "Pediatrics",
  "Mental Health",
  "Orthopedics",
  "Women's Health",
];

const cities = ["New York", "Los Angeles", "Chicago", "Houston", "Miami"];

const trustPoints = [
  { label: "Verified specialists", icon: ShieldCheck },
  { label: "Secure & confidential", icon: LockKeyhole },
  { label: "Flexible appointments", icon: CalendarCheck },
];

const selectClass =
  "text-foreground h-14 w-full cursor-pointer appearance-none rounded-xl bg-transparent pr-10 pl-12 text-base outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

const iconClass =
  "pointer-events-none absolute top-1/2 size-5 -translate-y-1/2";

const chips = [
  {
    label: "Verified doctor",
    icon: ShieldCheck,
    position: "left-0 top-6",
    delay: "0s",
  },
  {
    label: "Online consult",
    icon: Video,
    position: "right-0 top-1/3",
    delay: "-1.3s",
  },
  {
    label: "Easy booking",
    icon: CalendarCheck,
    position: "bottom-6 left-4",
    delay: "-2.6s",
  },
];

const styles = `
.cn-ring { animation: cn-ring 3s ease-out infinite; }
.cn-float { animation: cn-float 4s ease-in-out infinite; }
.cn-beat { animation: cn-beat 1.5s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
.cn-ecg { stroke-dasharray: 100; animation: cn-ecg 3s linear infinite; }
@keyframes cn-ring { from { transform: scale(1); opacity: .5; } to { transform: scale(1.45); opacity: 0; } }
@keyframes cn-float { 50% { transform: translateY(-12px); } }
@keyframes cn-beat { 20% { transform: scale(1.18); } 40% { transform: scale(1); } }
@keyframes cn-ecg { from { stroke-dashoffset: 100; } 60%, 85% { stroke-dashoffset: 0; } to { stroke-dashoffset: -100; } }
@media (prefers-reduced-motion: reduce) {
  .cn-ring, .cn-float, .cn-beat, .cn-ecg { animation: none; }
  .cn-ring { opacity: 0; }
}
`;

function HeroAnimation() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto aspect-square w-full max-w-md"
    >
      <style>{styles}</style>

      {["0s", "-1.5s"].map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: delay }}
          className="cn-ring border-primary absolute inset-[16%] rounded-full border-2"
        />
      ))}

      <svg viewBox="0 0 1024 1024" className="absolute inset-[16%] size-[68%]">
        <circle cx="512" cy="512" r="510" className="fill-primary" />
        <g
          fill="none"
          strokeLinecap="round"
          className="stroke-primary-foreground"
          strokeWidth="30"
        >
          <path d="M322 214C268 222 240 254 240 305C240 355 262 428 290 484" />
          <path d="M555 214C602 222 626 255 626 305C626 355 603 428 578 484" />
          <path d="M284 488C318 552 368 595 434 595S548 552 580 488" />
          <path d="M436 610V692C436 770 498 834 578 834S721 770 721 692V612" />
          <circle cx="721" cy="547" r="64" />
        </g>
        <g className="fill-primary-foreground">
          <ellipse cx="342" cy="209" rx="30" ry="28" />
          <ellipse cx="524" cy="209" rx="30" ry="28" />
          <circle cx="721" cy="547" r="27" className="cn-beat" />
          <g className="cn-beat">
            <rect x="402" y="299" width="63" height="186" rx="8" />
            <rect x="341" y="361" width="186" height="62" rx="8" />
          </g>
        </g>
      </svg>

      <svg
        viewBox="0 0 400 60"
        className="absolute inset-x-0 bottom-[2%] w-full"
      >
        <path
          d="M0 30H140L155 18L170 30L182 5L198 55L212 30H250L265 20L280 30H400"
          pathLength="100"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="cn-ecg stroke-accent"
        />
      </svg>

      {chips.map(({ label, icon: Icon, position, delay }) => (
        <div
          key={label}
          style={{ animationDelay: delay }}
          className={`cn-float border-border bg-card text-card-foreground absolute flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium shadow-lg sm:text-sm ${position}`}
        >
          <Icon className="text-accent size-4" />
          {label}
        </div>
      ))}
    </div>
  );
}

export function HeroSection() {
  const router = useRouter();

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const search = String(formData.get("search") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const params = new URLSearchParams();

    if (search) {
      params.set("search", search);
    }
    if (city) {
      params.set("city", city);
    }

    const queryString = params.toString();
    router.push(queryString ? `/doctors?${queryString}` : "/doctors");
  };

  return (
    <section aria-labelledby="hero-heading" className="bg-background">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
        <div className="min-w-0">
          <h1
            id="hero-heading"
            className="font-heading text-primary text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            Find the right doctor, right when you need care.
          </h1>
          <p className="text-muted-foreground mt-5 mb-8 max-w-xl text-base leading-7 sm:text-lg sm:leading-8">
            Connect with verified doctors and specialists through secure
            consultations or book an in-person visit with a care team that puts
            you first.
          </p>

          <form
            aria-label="Find a doctor"
            onSubmit={handleSearchSubmit}
            className="border-border bg-card shadow-primary/10 grid gap-2 rounded-2xl border p-2 shadow-xl sm:grid-cols-2"
          >
            <div className="relative">
              <label htmlFor="specialty" className="sr-only">
                Specialty
              </label>
              <Stethoscope
                aria-hidden="true"
                className={cn(iconClass, "text-primary left-4")}
              />
              <select
                id="specialty"
                name="search"
                defaultValue=""
                className={selectClass}
              >
                <option value="">All specialties</option>
                {specialties.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className={cn(iconClass, "text-muted-foreground right-3")}
              />
            </div>

            <div className="border-border relative sm:border-l sm:pl-2">
              <label htmlFor="city" className="sr-only">
                City
              </label>
              <MapPin
                aria-hidden="true"
                className={cn(iconClass, "text-primary left-4 sm:left-6")}
              />
              <select
                id="city"
                name="city"
                defaultValue=""
                className={selectClass}
              >
                <option value="">All cities</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className={cn(iconClass, "text-muted-foreground right-3")}
              />
            </div>

            <Button
              type="submit"
              className="h-14 w-full rounded-xl px-7 text-base sm:col-span-2"
            >
              <Search aria-hidden="true" />
              Find a Doctor
            </Button>
          </form>

          <ul className="text-muted-foreground mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {trustPoints.map(({ label, icon: Icon }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon
                  aria-hidden="true"
                  className="text-accent size-4 shrink-0"
                />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <HeroAnimation />
      </div>
    </section>
  );
}
