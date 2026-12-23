"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CreditCard,
  Home,
  Info,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  MessageSquareQuote,
  MessageSquareText,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { CareNestLogo } from "@/components/layout/carenest-logo";
import { authClient } from "@/lib/auth-client";
import { ADMIN_ROUTE_PATHS, getAdminPageTitle } from "@/lib/admin-routes";
import { cn } from "@/lib/utils";
import { SupportTicketUnread } from "@/components/dashboard/support-ticket-unread";

interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const ADMIN_NAV_GROUPS: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: ADMIN_ROUTE_PATHS.overview,
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Management",
    items: [
      {
        label: "Doctor Verification",
        href: ADMIN_ROUTE_PATHS.verification,
        icon: UserCheck,
      },
      {
        label: "Users & Access",
        href: ADMIN_ROUTE_PATHS.users,
        icon: Users,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Appointments",
        href: ADMIN_ROUTE_PATHS.appointments,
        icon: CalendarCheck,
      },
      {
        label: "Transactions",
        href: ADMIN_ROUTE_PATHS.transactions,
        icon: CreditCard,
      },
      {
        label: "Website Reviews",
        href: ADMIN_ROUTE_PATHS.reviews,
        icon: MessageSquareQuote,
      },
      {
        label: "Support Tickets",
        href: ADMIN_ROUTE_PATHS.supportTickets,
        icon: MessageSquareText,
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        label: "My Profile",
        href: ADMIN_ROUTE_PATHS.profile,
        icon: UserRound,
      },
    ],
  },
];

function AdminShellAvatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = image?.trim() ?? "";
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;
  const initial = name.trim().charAt(0).toUpperCase() || "A";

  return (
    <span className="bg-secondary text-primary relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold">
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

function isAdminNavItemActive(pathname: string, href: string): boolean {
  if (href === ADMIN_ROUTE_PATHS.overview) {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

const DemoAdminContext = createContext(false);

export function useIsDemoAdmin(): boolean {
  return useContext(DemoAdminContext);
}

export function notifyDemoAdminReadOnly(): void {
  toast.info("Read-only Demo Admin", {
    description:
      "You are signed in as Demo Admin. Changes cannot be saved in demo mode.",
  });
}

export function AdminShell({
  user,
  children,
}: {
  user: {
    name: string;
    email: string;
    image?: string | null;
    isDemoAdmin?: boolean;
  };
  children: React.ReactNode;
}) {
  const isDemoAdmin = Boolean(user.isDemoAdmin);
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  const currentPageTitle = getAdminPageTitle(pathname);

  useEffect(() => {
    if (!isMobileSidebarOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileSidebarOpen]);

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

      setIsMobileSidebarOpen(false);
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

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-sidebar-border flex h-16 shrink-0 items-center justify-between border-b px-4">
        <CareNestLogo onClick={() => setIsMobileSidebarOpen(false)} />
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-label="Close admin navigation"
          className="text-muted-foreground hover:bg-secondary hover:text-primary rounded-lg p-1.5 transition-colors lg:hidden"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-1">
        <div className="flex items-center gap-2.5">
          <span className="bg-secondary text-primary flex size-7 shrink-0 items-center justify-center rounded-lg">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-muted-foreground text-[10px] font-semibold tracking-[0.14em] uppercase">
              Admin Portal
            </p>
            <p className="text-primary truncate text-xs font-semibold">
              CareNest operations
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Admin dashboard navigation"
        className="admin-sheet-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3"
      >
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="text-muted-foreground/80 px-3 pb-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isAdminNavItemActive(pathname, item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileSidebarOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "focus-visible:ring-ring/50 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-foreground/75 hover:bg-secondary hover:text-primary",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.href === ADMIN_ROUTE_PATHS.supportTickets ? (
                      <SupportTicketUnread role="ADMIN" />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-sidebar-border space-y-1 border-t p-3">
        <Link
          href="/"
          onClick={() => setIsMobileSidebarOpen(false)}
          className="text-foreground/75 hover:bg-secondary hover:text-primary flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
        >
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          <span>Back to Home</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60"
        >
          {isSigningOut ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <LogOut aria-hidden="true" className="size-4 shrink-0" />
          )}
          <span>{isSigningOut ? "Logging out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-canvas flex min-h-screen">
      <aside className="bg-sidebar border-sidebar-border hidden w-64 shrink-0 border-r lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {isMobileSidebarOpen ? (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="bg-primary/40 fixed inset-0 cursor-default backdrop-blur-xs"
          />
          <aside
            aria-label="Mobile admin navigation"
            className="bg-sidebar border-sidebar-border relative z-10 flex h-full w-72 max-w-[86vw] flex-col border-r shadow-xl"
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border bg-background/95 supports-[backdrop-filter]:bg-background/85 sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open admin navigation"
              aria-expanded={isMobileSidebarOpen}
              className="text-primary hover:bg-secondary focus-visible:ring-ring/50 inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors outline-none focus-visible:ring-3 lg:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <div className="min-w-0">
              <p className="text-muted-foreground hidden text-[10px] font-semibold tracking-[0.14em] uppercase sm:block">
                Administration
              </p>
              <p className="font-heading text-primary truncate text-sm font-semibold sm:text-base">
                {currentPageTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {isDemoAdmin ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 md:inline-flex">
                <Info aria-hidden="true" className="size-3.5" />
                Demo Admin (Read-Only)
              </span>
            ) : (
              <span className="bg-secondary text-primary hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold md:inline-flex">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                Administrator
              </span>
            )}

            <div className="border-border bg-background flex items-center gap-2 rounded-full border p-1 sm:pr-3">
              <AdminShellAvatar name={user.name} image={user.image} />
              <p className="text-primary hidden max-w-24 truncate text-xs font-semibold sm:block md:max-w-36 md:text-sm">
                {user.name}
              </p>
            </div>

            <Link
              href="/"
              aria-label="Home"
              className="border-border text-primary hover:bg-secondary focus-visible:ring-ring/40 inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 sm:px-3 sm:text-sm md:hidden"
            >
              <Home aria-hidden="true" className="size-4" />
              <span>Home</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {isDemoAdmin ? (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 shadow-xs sm:text-sm"
            >
              <Info
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-amber-700"
              />
              <div>
                <p className="font-semibold">
                  Demo Admin — Read-Only Mode
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  You can explore every Admin section and inspect live data.
                  Creating, editing, approving, rejecting, or deleting records
                  is disabled for this demo account.
                </p>
              </div>
            </div>
          ) : null}
          <DemoAdminContext.Provider value={isDemoAdmin}>
            {children}
          </DemoAdminContext.Provider>
        </main>
      </div>
    </div>
  );
}
