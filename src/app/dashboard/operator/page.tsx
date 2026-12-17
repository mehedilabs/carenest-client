import { requireServerRole } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function OperatorDashboardPage() {
  const session = await requireServerRole("OPERATOR");

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-border bg-card rounded-2xl border p-6 shadow-xs">
        <p className="text-accent text-xs font-semibold tracking-wide uppercase">
          Doctor / Clinic Portal
        </p>
        <h1 className="font-heading text-primary mt-1 text-2xl font-bold">
          Welcome, {session.user.name}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Protected Doctor Dashboard route verified for role{" "}
          <span className="text-primary font-semibold">{session.user.role}</span>.
          {!session.user.operatorVerified
            ? " Verification status: Pending Approval."
            : ""}
        </p>
      </div>
    </section>
  );
}
