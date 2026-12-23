"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Heart, Plus } from "lucide-react";
import { toast } from "sonner";
import { CareNestLogo } from "./carenest-logo";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/doctors" },
  { label: "Patient Reviews", href: "/reviews" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "Login", href: "/login" },
  { label: "Create Account", href: "/register" },
];

const healthLinks = [
  { label: "Browse Doctors", href: "/doctors" },
  { label: "Book an Appointment", href: "/doctors" },
  { label: "Share Your Experience", href: "/reviews" },
];

const socialLinks = [
  { name: "Facebook", type: "facebook" },
  { name: "Instagram", type: "instagram" },
  { name: "LinkedIn", type: "linkedin" },
  { name: "YouTube", type: "youtube" },
  { name: "X", type: "x" },
];

function SocialIcon({ type }: { type: string }) {
  const common = {
    viewBox: "0 0 24 24",
    className:
      "size-[18px] transition-transform duration-300 group-hover:scale-110",
    fill: "currentColor",
    "aria-hidden": true as const,
  };

  switch (type) {
    case "facebook":
      return (
        <svg {...common}>
          <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V21h3.4Z" />
        </svg>
      );

    case "instagram":
      return (
        <svg
          {...common}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );

    case "linkedin":
      return (
        <svg {...common}>
          <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8.3 18H5.7V9.5h2.6V18ZM7 8.3a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM18.3 18h-2.6v-4.1c0-1-.02-2.2-1.35-2.2s-1.56 1.05-1.56 2.13V18h-2.6V9.5h2.5v1.16h.04a2.75 2.75 0 0 1 2.47-1.36c2.64 0 3.13 1.74 3.13 4V18Z" />
        </svg>
      );

    case "youtube":
      return (
        <svg {...common}>
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z" />
        </svg>
      );

    case "x":
      return (
        <svg {...common}>
          <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.6 22H2.5l7.3-8.4L1.9 2h6.5l4.5 6.8L18.9 2Zm-1.1 18h1.7L7.4 3.9H5.6L17.8 20Z" />
        </svg>
      );

    default:
      return null;
  }
}

function SocialLinks() {
  const showComingSoon = (platform: string) => {
    toast("Coming Soon!", {
      description: `${platform} will be available soon. Stay tuned!`,
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {socialLinks.map((social) => (
        <button
          key={social.type}
          type="button"
          aria-label={`${social.name} - Coming soon`}
          onClick={() => showComingSoon(social.name)}
          className="group flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-white/60 text-[var(--chart-5)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:bg-primary hover:text-white hover:shadow-lg hover:shadow-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <SocialIcon type={social.type} />
        </button>
      ))}
    </div>
  );
}

function FooterSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="border-b border-primary/15 pb-2.5 md:border-none md:pb-0">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between py-1.5 text-left md:mb-5 md:cursor-default md:py-0"
      >
        <h3 className="text-[13px] font-semibold tracking-wide text-primary sm:text-sm">
          {title}
        </h3>

        <span className="flex size-6 items-center justify-center rounded-lg bg-primary/10 text-[var(--chart-5)] md:hidden">
          <Plus
            className={`footer-plus-icon size-3.5 transition-transform duration-300 ${
              isOpen ? "rotate-45" : ""
            }`}
          />
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out md:grid-rows-[1fr] md:opacity-100 ${
          isOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0 md:opacity-100"
        }`}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-2.5 pt-1.5 md:gap-3 md:pt-0">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex w-fit items-center gap-1 text-[13px] text-[var(--chart-5)] transition-colors duration-200 hover:text-primary"
    >
      {children}
      <ArrowUpRight className="size-3 -translate-y-0.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
    </Link>
  );
}

export function Footer() {
  const pathname = usePathname();

  const hiddenRoutes = ["/dashboard"];

  const shouldHide = hiddenRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (shouldHide) return null;

  return (
    <footer className="relative border-t-1 mt-auto overflow-hidden bg-[var( --brand-white)] text-[var(--chart-5)]">
      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-32 -top-40 size-96 rounded-full bg-primary/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 size-96 rounded-full bg-emerald-400/10 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Main footer */}
        <div className="grid grid-cols-1 gap-5 py-10 md:grid-cols-2 md:gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:gap-10 lg:py-16">
          {/* Brand */}
          <div className="max-w-sm">
            <div className="origin-left scale-90 sm:scale-100">
              <CareNestLogo
                onClick={(event) => {
                  if (pathname === "/") {
                    event.preventDefault();

                    const prefersReducedMotion = window.matchMedia(
                      "(prefers-reduced-motion: reduce)",
                    ).matches;

                    window.scrollTo({
                      top: 0,
                      behavior: prefersReducedMotion ? "auto" : "smooth",
                    });
                  }
                }}
              />
            </div>

            <p className="mt-3 max-w-xs text-[13px] leading-6 text-[var(--chart-5)] sm:mt-5 sm:text-sm sm:leading-7">
              Your trusted partner in finding the right healthcare
              professionals. Making quality healthcare more accessible,
              convenient, and connected.
            </p>

            <div className="mt-4 rounded-xl border border-primary/15 bg-white/60 p-3 sm:mt-6 sm:p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-primary sm:mb-2 sm:gap-2 sm:text-sm">
                <Heart className="size-3.5 fill-primary text-primary sm:size-4" />
                Health Disclaimer
              </div>

              <p className="text-[11px] leading-5 text-[var(--chart-5)]/80 sm:text-xs sm:leading-6">
                CareNest is a healthcare appointment platform, not an emergency
                medical service. Information provided on this platform is not a
                substitute for professional medical advice, diagnosis, or
                treatment. In an emergency, contact your local emergency
                service.
              </p>
            </div>
          </div>

          {/* Quick links */}
          <FooterSection title="Quick Links">
            {quickLinks.map((link) => (
              <FooterLink key={link.href + link.label} href={link.href}>
                {link.label}
              </FooterLink>
            ))}
          </FooterSection>

          {/* Healthcare */}
          <FooterSection title="Healthcare">
            {healthLinks.map((link) => (
              <FooterLink key={link.label} href={link.href}>
                {link.label}
              </FooterLink>
            ))}
          </FooterSection>

          <FooterSection title="Connect With Us">
            <p className="mb-2 max-w-xs text-[13px] leading-6 text-[var(--chart-5)]">
              Follow CareNest for healthcare updates, platform news, and helpful
              information.
            </p>

            <SocialLinks />

            <div className="mt-4 border-t border-primary/15 pt-4">
              <p className="text-xs leading-6 text-[var(--chart-5)]/80">
                Have questions or feedback?
              </p>

              <Link
                href="/reviews"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--chart-5)] transition-colors hover:text-primary"
              >
                Share your experience
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </FooterSection>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-3 border-t border-primary/15 py-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p className="text-xs text-[var(--chart-5)]/80">
            © {new Date().getFullYear()} CareNest. All rights reserved.
          </p>

          <p className="text-xs text-[var(--chart-5)]/80">
            Made with{" "}
            <Heart className="mx-0.5 inline size-3 fill-primary text-primary" />{" "}
            for better healthcare.
          </p>
        </div>
      </div>
    </footer>
  );
}
