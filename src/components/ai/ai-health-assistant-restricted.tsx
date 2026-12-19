import Link from "next/link";
import {
  ArrowRight,
  HeartPulse,
  Home,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getDashboardPathForRole, type UserRole } from "@/lib/role-routes";
import { cn } from "@/lib/utils";

export function AiHealthAssistantRestricted({
  role,
}: {
  role: Exclude<UserRole, "USER">;
}) {
  const isDoctor = role === "OPERATOR";
  const dashboardHref = getDashboardPathForRole(role);
  const Icon = isDoctor ? Stethoscope : ShieldCheck;

  return (
    <section className="bg-muted/50 h-[calc(100dvh-4rem)] overflow-hidden px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex h-full max-w-4xl items-center justify-center">
        <div className="border-border bg-card w-full overflow-hidden rounded-3xl border shadow-sm">
          <div className="bg-primary px-5 py-6 text-primary-foreground sm:px-8 sm:py-8">
            <div className="flex items-start gap-4">
              <div className="bg-primary-foreground/10 flex size-12 shrink-0 items-center justify-center rounded-2xl sm:size-14">
                <Icon aria-hidden="true" className="size-6 sm:size-7" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/70">
                  Patient-focused care
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                  {isDoctor
                    ? "A patient-first health assistant"
                    : "A patient-focused CareNest feature"}
                </h1>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8">
            <div className="flex gap-3">
              <div className="bg-secondary text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                <HeartPulse aria-hidden="true" className="size-5" />
              </div>
              <div>
                <h2 className="text-primary text-lg font-semibold">
                  {isDoctor
                    ? "Designed for patients to begin their care journey"
                    : "Designed to support patient health questions"}
                </h2>
                <p className="text-muted-foreground mt-2 text-sm leading-6">
                  {isDoctor
                    ? "The AI Health Assistant helps patients understand preliminary health concerns and find suitable specialists. Continue using your Operator Dashboard for patient care, appointments, and clinical workflows."
                    : "The AI Health Assistant is available for patient accounts to receive general health guidance and discover verified specialists. Administrative accounts can continue managing CareNest from the Admin Dashboard."}
                </p>
              </div>
            </div>

            <div className="bg-secondary/60 mt-5 rounded-2xl p-4">
              <p className="text-primary text-sm font-semibold">
                What patients can use it for
              </p>
              <ul className="text-muted-foreground mt-2 space-y-1.5 text-sm leading-5">
                <li>Understand general symptoms and next steps.</li>
                <li>Explore relevant medical departments.</li>
                <li>Discover verified CareNest specialists.</li>
              </ul>
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link
                href={dashboardHref}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-11 w-full sm:w-auto",
                )}
              >
                <LayoutDashboard aria-hidden="true" />
                Go to My Dashboard
                <ArrowRight aria-hidden="true" />
              </Link>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 w-full sm:w-auto",
                )}
              >
                <Home aria-hidden="true" />
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
