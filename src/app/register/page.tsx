import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create an Account | CareNest",
  description:
    "Register as a CareNest Patient or Doctor / Specialist and start using your care account.",
};

export default function RegisterPage() {
  return (
    <section aria-labelledby="register-heading" className="bg-muted/70">
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-14">
        <header className="mb-6 text-center">
          <p className="text-accent text-sm font-semibold">Join CareNest</p>
          <h1
            id="register-heading"
            className="font-heading text-primary mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Care that starts with you.
          </h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6 sm:text-base">
            Patients can book appointments and manage care. Doctors &
            Specialists can register for verification.
          </p>
        </header>

        <RegisterForm />

        <p className="text-muted-foreground mt-5 flex items-start justify-center gap-2 text-xs leading-5">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            Your account is protected with secure, role-based access. Doctor /
            Specialist accounts are reviewed before verification.
          </span>
        </p>
      </div>
    </section>
  );
}
