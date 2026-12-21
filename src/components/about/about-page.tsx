import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  HeartHandshake,
  LockKeyhole,
  ShieldCheck,
  Stethoscope,
  UsersRound,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const standards = [
  {
    icon: ShieldCheck,
    title: "Verified specialist information",
    description:
      "CareNest presents specialist profiles and professional details with verification and review at the center of the experience.",
  },
  {
    icon: HeartHandshake,
    title: "Responsible healthcare guidance",
    description:
      "Platform information is designed to help patients navigate care responsibly without replacing a qualified medical professional.",
  },
  {
    icon: LockKeyhole,
    title: "Patient privacy",
    description:
      "Privacy and secure handling of personal and clinical information are core expectations for every CareNest workflow.",
  },
  {
    icon: CheckCircle2,
    title: "Trustworthy healthcare services",
    description:
      "Clear information, protected account access, and accountable platform processes support a dependable care journey.",
  },
] as const;

export function AboutPage() {
  return (
    <div className="bg-background">
      <section className="border-border/70 border-b bg-[linear-gradient(135deg,var(--secondary)_0%,var(--background)_55%,var(--secondary)_100%)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-primary text-sm font-semibold tracking-wider uppercase">
              About CareNest
            </p>
            <h1 className="text-primary mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Healthcare access should feel clear, personal, and trustworthy.
            </h1>
            <p className="text-muted-foreground mt-5 max-w-2xl text-base leading-7 sm:text-lg">
              CareNest brings specialist discovery, appointment booking, and
              healthcare guidance into one thoughtful digital experience.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/doctors"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-11",
                )}
              >
                Find a specialist
              </Link>
              <Link
                href="/contact"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11",
                )}
              >
                Contact CareNest
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <article className="border-border bg-card rounded-3xl border p-6 shadow-sm sm:p-8">
            <div className="bg-secondary text-primary flex size-11 items-center justify-center rounded-2xl">
              <Stethoscope aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-primary mt-5 text-2xl font-bold">
              Platform vision
            </h2>
            <p className="text-muted-foreground mt-3 leading-7">
              Our vision is a healthcare experience where specialist care is
              easier to discover, appointments are simpler to arrange, and
              patients can move forward with greater confidence. CareNest aims
              to make quality healthcare feel more accessible, convenient, and
              trustworthy for every patient.
            </p>
          </article>

          <article className="border-border bg-card rounded-3xl border p-6 shadow-sm sm:p-8">
            <div className="bg-secondary text-primary flex size-11 items-center justify-center rounded-2xl">
              <HeartHandshake aria-hidden="true" className="size-5" />
            </div>
            <h2 className="text-primary mt-5 text-2xl font-bold">
              Our mission
            </h2>
            <p className="text-muted-foreground mt-3 leading-7">
              CareNest connects patients with verified medical specialists and
              simplifies healthcare discovery and appointment booking. The
              platform organizes relevant specialist information into a clear
              journey, helping patients find appropriate care without
              unnecessary complexity.
            </p>
          </article>
        </div>
      </section>

      <section className="bg-muted/50 border-y border-border/70">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-primary text-sm font-semibold uppercase tracking-wider">
                Healthcare advisory team
              </p>
              <h2 className="text-primary mt-3 text-3xl font-bold tracking-tight">
                Clinical guidance strengthens patient trust.
              </h2>
              <p className="text-muted-foreground mt-4 leading-7">
                CareNest values the role of healthcare professionals in
                maintaining service quality. Clinical guidance helps shape
                responsible information, appropriate specialist pathways, and
                clear patient-facing expectations.
              </p>
            </div>
            <div className="border-border bg-card rounded-3xl border p-6 shadow-sm">
              <div className="flex gap-4">
                <div className="bg-secondary text-primary flex size-12 shrink-0 items-center justify-center rounded-2xl">
                  <UsersRound aria-hidden="true" className="size-6" />
                </div>
                <div>
                  <h3 className="text-primary font-semibold">
                    Professional expertise, not invented credentials
                  </h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-6">
                    CareNest does not present fictional advisory members or
                    unverified qualifications. The platform&apos;s commitment is
                    to involve qualified healthcare professionals as the service
                    and clinical standards evolve.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="bg-primary rounded-3xl p-6 text-primary-foreground sm:p-8">
            <Building2 aria-hidden="true" className="size-8" />
            <h2 className="mt-5 text-3xl font-bold">
              Partner medical centers
            </h2>
            <p className="mt-3 leading-7 text-primary-foreground/75">
              CareNest is designed to support meaningful collaboration with
              medical centers and clinics that share a commitment to reliable,
              patient-focused care.
            </p>
          </div>
          <div className="border-border bg-card rounded-3xl border p-6 sm:p-8">
            <h3 className="text-primary text-xl font-semibold">
              Partnership without fabricated claims
            </h3>
            <p className="text-muted-foreground mt-3 leading-7">
              The platform does not currently claim any specific partner
              organization or medical center. As verified partnerships are
              established, CareNest can present those relationships with clear
              names, locations, and documented credentials.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-border/70 bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-primary text-sm font-semibold uppercase tracking-wider">
              Core clinical standards
            </p>
            <h2 className="text-primary mt-3 text-3xl font-bold tracking-tight">
              Trust is built into every care pathway.
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {standards.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="border-border bg-card rounded-2xl border p-5"
              >
                <Icon aria-hidden="true" className="text-primary size-5" />
                <h3 className="text-primary mt-3 font-semibold">{title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-6">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
