import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log In | CareNest",
  description:
    "Log in to your CareNest patient or Doctor / Clinic account securely.",
};

function sanitizeRedirectPath(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;
  const redirectTo = sanitizeRedirectPath(
    resolvedParams.redirect ?? resolvedParams.callbackUrl,
  );

  return (
    <section aria-labelledby="login-heading" className="bg-muted/70">
      <div className="mx-auto max-w-lg px-4 py-5 sm:px-6 lg:py-6">
        <header className="mb-3 text-center">
          <p className="text-accent text-xs font-semibold sm:text-sm">
            Welcome back
          </p>
          <h1
            id="login-heading"
            className="font-heading text-primary mt-1 text-xl font-bold tracking-tight sm:text-2xl"
          >
            Your care, one sign-in away.
          </h1>
          <p className="text-muted-foreground mx-auto mt-1.5 max-w-md text-xs leading-5 sm:text-sm">
            Log in to manage appointments and connect with specialists.
          </p>
        </header>

        <LoginForm redirectTo={redirectTo} />

        <p className="text-muted-foreground mt-3 flex items-start justify-center gap-1.5 text-[11px] leading-4 sm:text-xs">
          <ShieldCheck
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
          <span>
            Patients and providers use the same secure, role-based sign-in.
          </span>
        </p>
      </div>
    </section>
  );
}
