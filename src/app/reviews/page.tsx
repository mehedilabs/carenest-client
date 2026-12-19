import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { WebsiteReviewForm } from "@/components/reviews/website-review-form";
import { normalizeUserRole } from "@/lib/role-routes";
import { getServerSession } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Share Your Experience | CareNest",
  description:
    "Share your feedback about the CareNest telehealth and specialist booking platform.",
};

export default async function WebsiteReviewsPage() {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login?redirect=/reviews");
  }

  if (session.user.suspended) {
    redirect("/login?error=suspended");
  }

  const role = normalizeUserRole(session.user.role);

  return (
    <section
      aria-labelledby="website-review-heading"
      className="bg-muted/50 min-h-[calc(100vh-4rem)] py-10 sm:py-14"
    >
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <WebsiteReviewForm
          user={{
            name: session.user.name?.trim() || "CareNest Member",
            image: session.user.image ?? null,
            role,
          }}
        />
      </div>
    </section>
  );
}
