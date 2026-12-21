"use client";

import { useEffect } from "react";
import Link from "next/link";
import { House, RefreshCw } from "lucide-react";

import { ErrorScene } from "@/components/errors/error-scene";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep diagnostics in the console only. Nothing from the error object is
    // rendered, so stack traces and server details never reach the user.
    console.error("CareNest route error:", error);
  }, [error]);

  return (
    <ErrorScene
      headingId="route-error-heading"
      eyebrow="Unexpected error"
      title="Something Went Wrong"
      description="Something went wrong while loading this page. Please try again."
      note="If this keeps happening, please try again later."
      variant="error"
    >
      <Button
        type="button"
        size="lg"
        onClick={reset}
        className="h-11 px-5 text-sm font-semibold"
      >
        <RefreshCw aria-hidden="true" className="size-4" />
        Try Again
      </Button>

      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "border-border bg-card/80 hover:bg-secondary h-11 px-5 text-sm font-semibold",
        )}
      >
        <House aria-hidden="true" className="size-4" />
        Back to Home
      </Link>
    </ErrorScene>
  );
}
