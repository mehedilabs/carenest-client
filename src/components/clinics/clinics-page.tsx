import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Baby,
  Bone,
  BrainCircuit,
  Building2,
  HeartPulse,
  ScanFace,
  Stethoscope,
} from "lucide-react";

interface Department {
  name: string;
  description: string;
  icon: LucideIcon;
}

const departments: Department[] = [
  {
    name: "Cardiology",
    description:
      "Blood pressure, heart rhythm, ECG review and preventive heart care.",
    icon: HeartPulse,
  },
  {
    name: "Dermatology",
    description: "Skin allergies, eczema, acne, and hair and scalp concerns.",
    icon: ScanFace,
  },
  {
    name: "General Medicine",
    description:
      "Everyday illness, long-term conditions and routine health checks.",
    icon: Stethoscope,
  },
  {
    name: "Neurology",
    description:
      "Migraine, nerve disorders, epilepsy and recovery after stroke.",
    icon: BrainCircuit,
  },
  {
    name: "Orthopedics",
    description: "Joint and spine pain, sports injuries and rehabilitation.",
    icon: Bone,
  },
  {
    name: "Pediatrics",
    description: "Care for babies to teenagers, including growth and vaccines.",
    icon: Baby,
  },
];

function departmentHref(name: string): string {
  return `/doctors?department=${encodeURIComponent(name)}`;
}

function DepartmentCard({ department }: { department: Department }) {
  const Icon = department.icon;

  return (
    <Link
      href={departmentHref(department.name)}
      className="group flex flex-col rounded-xl border border-border bg-card p-4 transition-colors duration-200 hover:border-accent/40 hover:bg-secondary/40 focus-visible:border-accent/40 focus-visible:bg-secondary/40 focus-visible:outline-none"
    >
      <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-accent transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-primary group-focus-visible:text-primary-foreground">
        <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
      </span>

      <h3 className="font-heading mt-3 text-sm font-semibold tracking-tight text-foreground">
        {department.name}
      </h3>

      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        {department.description}
      </p>

      <span className="mt-3 flex items-center gap-1 text-xs font-medium text-accent">
        View specialists
        <ArrowRight
          aria-hidden="true"
          className="size-3 transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </span>
    </Link>
  );
}

function PartnerClinicsSection() {
  return (
    <section
      aria-labelledby="partner-clinics-heading"
      className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8"
    >
      <div className="rounded-2xl border border-border bg-secondary px-5 py-8 sm:px-8 sm:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-accent">
              <Building2 className="size-3" />
              Coming soon
            </span>
            <h2
              id="partner-clinics-heading"
              className="font-heading mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
            >
              Partner clinics are on the way
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              We are working on a network of clinics you can trust. You can
              already find a doctor and book your visit today.
            </p>
            <Link
              href="/doctors"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Find a doctor
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          <div aria-hidden="true" className="mx-auto w-full max-w-xs space-y-2">
            {["ml-0", "ml-4", "ml-8"].map((offset) => (
              <div
                key={offset}
                className={`${offset} mr-auto flex items-center gap-3 rounded-lg border border-border bg-card p-3`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary">
                  <Building2 className="size-4 text-accent" />
                </span>
                <span className="flex-1 space-y-1.5">
                  <span className="block h-1.5 w-3/4 rounded-full bg-muted-foreground/25" />
                  <span className="block h-1.5 w-1/2 rounded-full bg-muted-foreground/15" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ClinicsPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background">
      {/* Hero */}
      <section
        aria-labelledby="clinics-heading"
        className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl bg-primary px-5 py-8 text-primary-foreground sm:px-8 sm:py-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground/90">
            Our departments
          </span>
          <h1
            id="clinics-heading"
            className="font-heading mt-3 max-w-2xl text-xl font-semibold leading-snug tracking-tight sm:text-3xl"
          >
            Clinics &amp; Medical Departments
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-6 text-primary-foreground/70">
            The right specialist, in person or on an HD video call. Start by
            choosing the care you need.
          </p>
        </div>
      </section>

      {/* Departments grid */}
      <section
        aria-labelledby="departments-heading"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
              Browse by specialty
            </span>
            <h2
              id="departments-heading"
              className="font-heading mt-1 text-lg font-semibold leading-snug tracking-tight text-foreground sm:text-2xl"
            >
              Care for every need
            </h2>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => (
            <DepartmentCard key={department.name} department={department} />
          ))}
        </div>

        {/* All departments CTA */}
        <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-secondary/50 px-4 py-3 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Looking for something else? Browse the full list of specialties.
          </p>
          <Link
            href="/doctors"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            All departments
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </section>

      <PartnerClinicsSection />
    </div>
  );
}
