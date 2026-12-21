import Link from "next/link";
import { House, Stethoscope } from "lucide-react";

import { ErrorScene } from "@/components/errors/error-scene";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <ErrorScene
      headingId="not-found-heading"
      eyebrow="404 · Page not found"
      title="Oops! Page Not Found"
      description="The page you're looking for doesn't exist or may have been moved."
      note="Your care journey is still right here whenever you're ready."
      variant="not-found"
    >
      <Link
        href="/"
        className={cn(
          buttonVariants({ size: "lg" }),
          "h-11 px-5 text-sm font-semibold"
        )}
      >
        <House aria-hidden="true" className="size-4" />
        Back to Home
      </Link>

      <Link
        href="/doctors"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "border-border bg-card/80 hover:bg-secondary h-11 px-5 text-sm font-semibold",
        )}
      >
        <Stethoscope aria-hidden="true" className="size-4" />
        Find Specialists
      </Link>
    </ErrorScene>
  );
}
