import Link from "next/link";
import type { MouseEventHandler } from "react";
import { cn } from "@/lib/utils";

type CareNestLogoProps = {
  className?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  inverted?: boolean;
};

export function CareNestLogo({
  className,
  onClick,
  inverted = false,
}: CareNestLogoProps) {
  return (
    <Link
      href="/"
      aria-label="CareNest home"
      onClick={onClick}
      className={cn(
        "group inline-flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      {/* Logo SVG Icon */}
      <svg
        viewBox="0 0 1024 1024"
        aria-hidden="true"
        className="size-10 shrink-0 transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none"
      >
        <circle cx="512" cy="512" r="510" fill="#29A391" />
        <g fill="none" stroke="#fff" strokeWidth="30" strokeLinecap="round">
          <path d="M322 214C268 222 240 254 240 305C240 355 262 428 290 484" />
          <path d="M555 214C602 222 626 255 626 305C626 355 603 428 578 484" />
          <path d="M436 625V692C436 770 498 834 578 834S721 770 721 692V612" />
        </g>
        <path
          d="M284 488C318 552 368 595 434 595S548 552 580 488"
          fill="none"
          stroke="#fff"
          strokeWidth="35"
          strokeLinecap="round"
        />
        <path fill="#fff" d="M403 605h62l-7 55q-2 12-13 12h-22q-11 0-13-12z" />
        <ellipse cx="342" cy="209" rx="30" ry="28" fill="#fff" />
        <ellipse cx="524" cy="209" rx="30" ry="28" fill="#fff" />
        <rect x="402" y="299" width="63" height="186" rx="8" fill="#fff" />
        <rect x="341" y="361" width="186" height="62" rx="8" fill="#fff" />
        <circle
          cx="721"
          cy="547"
          r="64"
          fill="none"
          stroke="#fff"
          strokeWidth="28"
        />
        <circle cx="721" cy="547" r="27" fill="#fff" />
      </svg>

      {/* Text Container with Brand Name & Tagline */}
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading text-xl font-bold tracking-tight",
            inverted ? "text-white" : "text-primary",
          )}
        >
          Care
          <span className={inverted ? "text-admin-gold" : "text-accent"}>
            Nest
          </span>
        </span>
        <span
          className={cn(
            "mt-0.5 text-[10px] font-semibold tracking-[0.14em] uppercase",
            inverted ? "text-white/50" : "text-muted-foreground/80",
          )}
        >
          Healthcare Services
        </span>
      </div>
    </Link>
  );
}
