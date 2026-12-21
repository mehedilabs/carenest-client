"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Inter } from "next/font/google";
import { House, RefreshCw } from "lucide-react";

import { ErrorScene } from "@/components/errors/error-scene";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./globals.css";

// This boundary replaces the root layout, so it loads the CareNest font and
// global design tokens itself instead of relying on the root layout's setup.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Diagnostics stay in the console; no error details are shown to users.
    console.error("CareNest root error:", error);
  }, [error]);

  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="bg-background text-foreground min-h-full font-sans">
        <main className="flex min-h-screen flex-col">
          <ErrorScene
            headingId="global-error-heading"
            eyebrow="CareNest · Unexpected error"
            title="Something Went Wrong"
            description="Something went wrong while loading CareNest. Please try again."
            note="If this keeps happening, please try again later."
            variant="error"
            standalone
          >
            <button
              type="button"
              onClick={reset}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 px-5 text-sm font-semibold",
              )}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Try Again
            </button>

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
        </main>
      </body>
    </html>
  );
}
