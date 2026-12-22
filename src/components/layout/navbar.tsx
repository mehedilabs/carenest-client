"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { CareNestLogo } from "@/components/layout/carenest-logo";
import { authClient } from "@/lib/auth-client";
import {
  getDashboardPathForRole,
  getProfileSettingsPath,
  getRoleLabel,
  getRoleNavLinks,
  normalizeUserRole,
} from "@/lib/role-routes";
import { cn } from "@/lib/utils";

const navLinks: readonly {
  id: string;
  label: string;
  href: string | null;
}[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "find-specialists", label: "Find Specialists", href: "/doctors" },
  {
    id: "clinics-and-departments",
    label: "Clinics & Departments",
    href: "/#browse-departments-heading",
  },
  {
    id: "how-it-works",
    label: "How It Works",
    href: "/#how-carenest-works-heading",
  },
  {
    id: "ai-health-assistant",
    label: "AI Health Assistant",
    href: "/ai-health-assistant",
  },
] as const;

/**
 * Fallback map: navbar-এর hash id যদি DOM-এ না থাকে,
 * তাহলে সমতুল্য বিকল্প id খোঁজা হবে।
 */
const HASH_ID_FALLBACKS: Record<string, string[]> = {
  "browse-departments-heading": [
    "browse-departments-heading",
    "home-find-specialists-heading",
    "home-find-specialists",
  ],
  "how-carenest-works-heading": [
    "how-carenest-works-heading",
    "how-carenest-works",
  ],
};

function resolveHashTarget(id: string): HTMLElement | null {
  const candidates = HASH_ID_FALLBACKS[id] ?? [id];

  for (const candidate of candidates) {
    const el = document.getElementById(candidate);
    if (el) {
      return el;
    }
  }

  return null;
}

function UserAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image?: string | null;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = image?.trim() ?? "";
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;
  const initial = name.trim().charAt(0).toUpperCase() || "U";

  return (
    <span
      className={cn(
        "bg-secondary text-primary relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold",
        className,
      )}
    >
      {showImage ? (
        <Image
          src={imageSrc}
          alt=""
          width={64}
          height={64}
          unoptimized
          onError={() => setFailedSrc(imageSrc)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);
  const signingOutRef = useRef(false);

  const isDashboardRoute = pathname.startsWith("/dashboard");

  const user = session?.user;
  const fullName = user?.name?.trim() || "Account";
  const firstName = fullName.split(/\s+/)[0] || "Account";
  const role = normalizeUserRole(user?.role);
  const roleLabel = getRoleLabel(role);
  const dashboardHref = getDashboardPathForRole(role);
  const profileHref = getProfileSettingsPath(role);
  const roleNavLinks = getRoleNavLinks(role);
  const isVerificationPending = role === "OPERATOR" && !user?.operatorVerified;

  const closeMenu = useCallback(() => {
    if (
      document.activeElement &&
      mobileMenuRef.current?.contains(document.activeElement)
    ) {
      mobileMenuToggleRef.current?.focus();
    }

    setIsMenuOpen(false);
  }, []);

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : href.startsWith("/#")
        ? false
        : pathname === href || pathname.startsWith(`${href}/`);

  /**
   * Hash-based nav (e.g. "/#how-carenest-works-heading"):
   * Next.js soft navigation doesn't perform native anchor scrolling,
   * so we handle it manually with scrollIntoView + sticky-nav offset
   * (the offset is handled via `scroll-mt-*` on the target section).
   *
   * Double requestAnimationFrame ensures Framer Motion's `whileInView`
   * layout shift settles before we scroll, so the target lands correctly.
   */
  const handleHashNavigation = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!href.startsWith("/#")) {
        return;
      }

      const id = href.slice(2);
      const target = resolveHashTarget(id);

      // If target isn't on the current page, let Next.js navigate normally.
      if (!target) {
        return;
      }

      event.preventDefault();
      closeMenu();

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      window.history.replaceState(null, "", href);

      // Wait two frames: first for any pending layout/paint,
      // second for Framer Motion's whileInView entry animation to settle.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          target.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "start",
          });
        });
      });
    },
    [closeMenu],
  );

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !mobileMenuRef.current?.contains(target) &&
        !mobileMenuToggleRef.current?.contains(target)
      ) {
        closeMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeMenu, isMenuOpen]);

  useEffect(() => {
    startTransition(() => {
      closeMenu();
      setIsAccountMenuOpen(false);
    });
  }, [closeMenu, pathname]);

  useEffect(() => {
    if (!isAccountMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target;

      if (
        accountMenuRef.current &&
        target instanceof Node &&
        !accountMenuRef.current.contains(target)
      ) {
        setIsAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAccountMenuOpen]);

  async function handleLogout() {
    if (signingOutRef.current) {
      return;
    }

    signingOutRef.current = true;
    setIsSigningOut(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error("Logout failed!", {
          description: "We couldn't log you out right now. Please try again.",
        });
        return;
      }

      setIsLogoutDialogOpen(false);
      setIsAccountMenuOpen(false);
      setIsMenuOpen(false);
      toast.success("Logged out successfully!", {
        description: "You've been signed out of CareNest.",
      });
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Logout failed!", {
        description: "We couldn't log you out right now. Please try again.",
      });
    } finally {
      signingOutRef.current = false;
      setIsSigningOut(false);
    }
  }

  if (isDashboardRoute) {
    return null;
  }

  return (
    <AlertDialog
      open={isLogoutDialogOpen}
      onOpenChange={(open) => {
        if (!isSigningOut) {
          setIsLogoutDialogOpen(open);
        }
      }}
    >
      <header className="border-border/80 bg-background/95 supports-[backdrop-filter]:bg-background/85 sticky top-0 z-50 w-full border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <CareNestLogo
            onClick={(event) => {
              closeMenu();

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

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
          >
            {navLinks.map((link) => {
              const href = link.href;
              const active = href ? isActive(href) : false;

              if (!href) {
                return (
                  <span
                    key={link.id}
                    aria-disabled="true"
                    title="AI Health Assistant is not available yet"
                    className="text-muted-foreground/70 cursor-not-allowed rounded-lg px-3 py-2 text-sm font-medium"
                  >
                    {link.label}
                  </span>
                );
              }

              return (
                <Link
                  key={link.id}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => {
                    closeMenu();
                    handleHashNavigation(event, href);
                  }}
                  className={cn(
                    "focus-visible:ring-ring/50 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3",
                    active
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-primary",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isPending ? (
              <div
                aria-hidden="true"
                className="bg-muted hidden h-10 w-28 animate-pulse rounded-full lg:block"
              />
            ) : user ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  aria-label={`Account menu for ${fullName}`}
                  aria-haspopup="menu"
                  aria-expanded={isAccountMenuOpen}
                  aria-controls="account-menu"
                  onClick={() => {
                    closeMenu();
                    setIsAccountMenuOpen((isOpen) => !isOpen);
                  }}
                  className="border-border bg-background hover:bg-muted focus-visible:ring-ring/50 aria-expanded:bg-muted hidden h-10 items-center gap-1.5 rounded-full border py-1 pr-2 pl-1 transition-colors outline-none focus-visible:ring-3 lg:inline-flex"
                >
                  <UserAvatar
                    name={fullName}
                    image={user.image}
                    className="size-8 text-xs"
                  />
                  <span className="text-primary max-w-16 truncate text-sm font-semibold sm:max-w-28">
                    {firstName}
                  </span>
                  <span className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                    {role === "OPERATOR" ? (
                      <Stethoscope aria-hidden="true" className="size-3" />
                    ) : role === "ADMIN" ? (
                      <ShieldCheck aria-hidden="true" className="size-3" />
                    ) : (
                      <UserRound aria-hidden="true" className="size-3" />
                    )}
                    {roleLabel}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "text-muted-foreground size-4 transition-transform duration-200 motion-reduce:transition-none",
                      isAccountMenuOpen && "rotate-180",
                    )}
                  />
                </button>

                <button
                  type="button"
                  aria-label={`Account menu for ${fullName}`}
                  aria-haspopup="menu"
                  aria-expanded={isAccountMenuOpen}
                  aria-controls="account-menu"
                  onClick={() => {
                    closeMenu();
                    setIsAccountMenuOpen((isOpen) => !isOpen);
                  }}
                  className="border-border bg-background hover:bg-muted focus-visible:ring-ring/50 aria-expanded:bg-muted inline-flex h-10 items-center justify-center rounded-full border px-1.5 transition-colors outline-none focus-visible:ring-3 lg:hidden"
                >
                  {user.image?.trim() ? (
                    <UserAvatar
                      name={fullName}
                      image={user.image}
                      className="size-8 text-xs"
                    />
                  ) : (
                    <span className="text-primary max-w-24 truncate px-1 text-sm font-semibold">
                      {fullName}
                    </span>
                  )}
                </button>

                {isAccountMenuOpen ? (
                  <div
                    id="account-menu"
                    role="menu"
                    aria-label="Account menu"
                    className="border-border bg-card shadow-primary/10 absolute top-full right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border shadow-xl"
                  >
                    <div className="flex items-center gap-3 p-3">
                      <UserAvatar
                        name={fullName}
                        image={user.image}
                        className="size-10 text-sm"
                      />
                      <div className="min-w-0">
                        <p className="text-primary truncate text-sm font-semibold">
                          {fullName}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div className="border-border flex flex-wrap items-center gap-1.5 border-t px-3 py-2.5">
                      <span className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                        {role === "OPERATOR" ? (
                          <Stethoscope aria-hidden="true" className="size-3" />
                        ) : role === "ADMIN" ? (
                          <ShieldCheck aria-hidden="true" className="size-3" />
                        ) : (
                          <UserRound aria-hidden="true" className="size-3" />
                        )}
                        {roleLabel}
                      </span>
                      {isVerificationPending ? (
                        <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium">
                          Verification pending
                        </span>
                      ) : null}
                    </div>

                    <div className="border-border border-t p-1">
                      <Link
                        href={dashboardHref}
                        role="menuitem"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="text-primary hover:bg-secondary focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3"
                      >
                        <LayoutDashboard
                          aria-hidden="true"
                          className="size-4"
                        />
                        Dashboard
                      </Link>
                      {roleNavLinks.slice(1).map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          role="menuitem"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="text-foreground hover:bg-muted focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-3"
                        >
                          <span
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          {item.label}
                        </Link>
                      ))}
                      <Link
                        href={profileHref}
                        role="menuitem"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="text-foreground hover:bg-muted focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3"
                      >
                        <Settings aria-hidden="true" className="size-4" />
                        Profile Settings
                      </Link>
                    </div>

                    <div className="border-border border-t p-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          setIsLogoutDialogOpen(true);
                        }}
                        disabled={isSigningOut}
                        className="text-destructive hover:bg-destructive/10 focus-visible:ring-destructive/30 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-60"
                      >
                        {isSigningOut ? (
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-4 animate-spin motion-reduce:animate-none"
                          />
                        ) : (
                          <LogOut aria-hidden="true" className="size-4" />
                        )}
                        {isSigningOut ? "Logging out..." : "Logout"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "lg" }),
                    "text-primary bg-primary/10 hover:bg-primary/15 hover:text-primary rounded-full h-10 px-4 sm:px-5 lg:hidden",
                  )}
                >
                  Login
                </Link>
                <div className="hidden items-center gap-2 lg:flex">
                  <Link
                    href="/login"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "lg" }),
                      "text-primary hover:bg-secondary hover:text-primary h-10 px-4",
                    )}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "h-10 px-4 shadow-sm",
                    )}
                  >
                    Register
                  </Link>
                </div>
              </>
            )}

            <button
              ref={mobileMenuToggleRef}
              type="button"
              aria-label={
                isMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => {
                setIsAccountMenuOpen(false);
                if (isMenuOpen) {
                  closeMenu();
                } else {
                  setIsMenuOpen(true);
                }
              }}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-lg" }),
                "text-primary hover:bg-secondary size-10 lg:hidden",
              )}
            >
              {isMenuOpen ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>
        </div>

        <nav
          ref={mobileMenuRef}
          id="mobile-navigation"
          aria-label="Mobile primary"
          aria-hidden={!isMenuOpen}
          inert={!isMenuOpen}
          className={cn(
            "border-border bg-background absolute top-full right-0 left-0 border-t shadow-lg transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none lg:hidden",
            isMenuOpen
              ? "visible translate-y-0 opacity-100"
              : "invisible -translate-y-2 opacity-0",
          )}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6">
            {navLinks.map((link) => {
              const href = link.href;
              const active = href ? isActive(href) : false;

              if (!href) {
                return (
                  <span
                    key={link.id}
                    aria-disabled="true"
                    title="AI Health Assistant is not available yet"
                    className="text-muted-foreground/70 flex h-11 cursor-not-allowed items-center rounded-lg px-3 text-base font-medium"
                  >
                    {link.label}
                  </span>
                );
              }

              return (
                <Link
                  key={link.id}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => {
                    closeMenu();
                    handleHashNavigation(event, href);
                  }}
                  className={cn(
                    "focus-visible:ring-ring/50 flex h-11 items-center rounded-lg px-3 text-base font-medium transition-colors outline-none focus-visible:ring-3",
                    active
                      ? "bg-secondary text-primary"
                      : "text-foreground hover:bg-muted hover:text-primary",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="border-border mt-3 border-t pt-4">
              {isPending ? (
                <div
                  aria-hidden="true"
                  className="bg-muted h-16 animate-pulse rounded-xl"
                />
              ) : user ? null : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={closeMenu}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-11 w-full px-4",
                    )}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMenu}
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "h-11 w-full px-4",
                    )}
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      </header>

      <AlertDialogContent className="font-sans">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <LogOut aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>Sign out?</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to sign out of your CareNest account?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSigningOut}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            onClick={handleLogout}
          >
            {isSigningOut ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <LogOut aria-hidden="true" className="size-4" />
            )}
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
