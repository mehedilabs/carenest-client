"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CreditCard,
  Database,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { CareNestLogo } from "@/components/layout/carenest-logo";
import { authClient } from "@/lib/auth-client";
import {
  ADMIN_ROUTE_PATHS,
  getAdminPageTitle,
} from "@/lib/admin-routes";
import { cn } from "@/lib/utils";

interface AdminNavItem {
  label: string;
  hint: string;
  href: string;
  icon: LucideIcon;
}

const ADMIN_NAV_GROUPS: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        hint: "Platform pulse",
        href: ADMIN_ROUTE_PATHS.overview,
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Governance",
    items: [
      {
        label: "Doctor verification",
        hint: "Credential queue",
        href: ADMIN_ROUTE_PATHS.verification,
        icon: UserCheck,
      },
      {
        label: "Users & access",
        hint: "Roles & safety",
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
        hint: "Consultation ledger",
        href: ADMIN_ROUTE_PATHS.appointments,
        icon: CalendarCheck,
      },
      {
        label: "Transactions",
        hint: "Payment records",
        href: ADMIN_ROUTE_PATHS.transactions,
        icon: CreditCard,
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
    <span className="bg-admin-mint text-admin-moss ring-admin-line/80 relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl text-xs font-bold ring-1">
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

export function AdminShell({
  user,
  children,
}: {
  user: {
    name: string;
    email: string;
    image?: string | null;
  };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  const currentPageTitle = getAdminPageTitle(pathname);
  const firstName = user.name.trim().split(/\s+/)[0] || "Admin";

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
    <div className="bg-admin-ink flex h-full flex-col text-white">
      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 px-5">
        <CareNestLogo inverted onClick={() => setIsMobileSidebarOpen(false)} />
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-label="Close admin navigation"
          className="hover:bg-white/10 focus-visible:ring-admin-gold/60 rounded-xl p-2 text-white/70 transition-colors outline-none focus-visible:ring-3 lg:hidden"
        >
          <X aria-hidden="true" className="size-4.5" />
        </button>
      </div>

      <div className="px-5 pt-5 pb-1">
        <div className="flex items-center gap-2.5">
          <span className="bg-admin-gold/15 text-admin-gold ring-admin-gold/20 flex size-8 items-center justify-center rounded-xl ring-1">
            <ShieldCheck aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-[0.2em] text-white/45 uppercase">
              Admin command
            </p>
            <p className="mt-0.5 truncate text-xs font-semibold text-white/85">
              CareNest operations
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Admin dashboard navigation"
        className="admin-sheet-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-4"
      >
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[10px] font-bold tracking-[0.2em] text-white/35 uppercase">
              {group.label}
            </p>
            <div className="mt-2 space-y-1">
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
                      "group focus-visible:ring-admin-gold/60 relative flex items-center gap-3 rounded-2xl px-3 py-2.5 outline-none transition-[background-color,color,box-shadow] focus-visible:ring-3",
                      active
                        ? "bg-white/[0.11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-white/10"
                        : "text-white/65 hover:bg-white/[0.06] hover:text-white",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors",
                        active
                          ? "bg-admin-gold text-admin-ink"
                          : "bg-white/[0.06] text-white/60 group-hover:text-white",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {item.label}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block truncate text-[10px]",
                          active ? "text-white/55" : "text-white/35",
                        )}
                      >
                        {item.hint}
                      </span>
                    </span>
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="bg-admin-gold size-1.5 shrink-0 rounded-full"
                      />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-3 border-t border-white/10 p-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-3.5">
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.16em] text-white/40 uppercase">
            <Database aria-hidden="true" className="size-3.5" />
            Live workspace
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-white/55">
            Metrics and ledgers read directly from CareNest MongoDB records.
          </p>
        </div>

        <Link
          href="/"
          onClick={() => setIsMobileSidebarOpen(false)}
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          <span>Back to Home</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#f0a896] transition-colors hover:bg-[#cf6848]/15 hover:text-[#ffd2c5] disabled:pointer-events-none disabled:opacity-60"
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
      <aside className="hidden w-[272px] shrink-0 overflow-hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {isMobileSidebarOpen ? (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="admin-overlay-enter bg-admin-ink/60 fixed inset-0 cursor-default backdrop-blur-[2px]"
          />
          <aside
            aria-label="Mobile admin navigation"
            className="admin-sheet-enter relative z-10 flex h-full w-[280px] max-w-[86vw] flex-col overflow-hidden shadow-2xl"
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-admin-line/80 bg-admin-paper/90 supports-[backdrop-filter]:bg-admin-paper/80 sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open admin navigation"
              aria-expanded={isMobileSidebarOpen}
              className="border-admin-line bg-admin-surface text-admin-ink hover:bg-[#f3efe4] focus-visible:ring-admin-moss/40 inline-flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors outline-none focus-visible:ring-3 lg:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <div className="min-w-0">
              <p className="text-admin-coral hidden text-[10px] font-bold tracking-[0.2em] uppercase sm:block">
                Administration
              </p>
              <p className="font-heading text-admin-ink truncate text-base font-bold tracking-[-0.02em] sm:text-lg">
                {currentPageTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <span className="border-admin-line bg-admin-surface text-admin-ink hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold sm:inline-flex">
              <ShieldCheck
                aria-hidden="true"
                className="text-admin-moss size-3.5"
              />
              Administrator
            </span>

            <div className="border-admin-line bg-admin-surface flex items-center gap-2 rounded-2xl border py-1 pr-3 pl-1">
              <AdminShellAvatar name={user.name} image={user.image} />
              <div className="hidden min-w-0 sm:block">
                <p className="text-admin-ink max-w-32 truncate text-xs font-semibold">
                  {user.name}
                </p>
                <p className="text-admin-muted max-w-32 truncate text-[10px]">
                  {firstName} · Admin
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isSigningOut}
              aria-label="Logout"
              className="border-admin-line bg-admin-surface text-admin-ink hover:bg-[#f3efe4] focus-visible:ring-admin-moss/40 inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 disabled:opacity-60"
            >
              {isSigningOut ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <LogOut aria-hidden="true" className="size-4" />
              )}
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
