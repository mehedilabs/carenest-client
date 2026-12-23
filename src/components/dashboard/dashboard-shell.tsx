"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  Home,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  MessageSquareText,
  NotebookPen,
  Search,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { CareNestLogo } from "@/components/layout/carenest-logo";
import { AdminShell } from "@/components/dashboard/admin/admin-shell";
import { authClient } from "@/lib/auth-client";
import { SupportTicketUnread } from "@/components/dashboard/support-ticket-unread";
import { getRoleLabel, type UserRole } from "@/lib/role-routes";
import { cn } from "@/lib/utils";

export interface DashboardUser {
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  operatorVerified: boolean;
  isDemoAdmin?: boolean;
}

interface SidebarNavItem {
  label: string;
  href: string;
  sectionKey: string | null;
  activeSections?: string[];
  icon: LucideIcon;
}

interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

const PATIENT_SECTIONS = [
  "specialists",
  "appointments",
  "payments",
  "prescriptions",
  "notes",
  "profile",
  "support-tickets",
];

const DOCTOR_SECTIONS = [
  "schedule",
  "appointments",
  "queue",
  "payments",
  "analytics",
  "prescriptions",
  "notes",
  "profile",
  "support-tickets",
];

const SIDEBAR_GROUPS_BY_ROLE: Record<
  Exclude<UserRole, "ADMIN">,
  SidebarNavGroup[]
> = {
  USER: [
    {
      label: "Care",
      items: [
        {
          label: "Overview",
          href: "/dashboard/patient",
          sectionKey: null,
          icon: LayoutDashboard,
        },
        {
          label: "Find Specialists",
          href: "/dashboard/patient?section=specialists",
          sectionKey: "specialists",
          icon: Search,
        },
        {
          label: "My Appointments",
          href: "/dashboard/patient?section=appointments",
          sectionKey: "appointments",
          icon: CalendarCheck,
        },
      ],
    },
    {
      label: "Health records",
      items: [
        {
          label: "Prescriptions",
          href: "/dashboard/patient?section=prescriptions",
          sectionKey: "prescriptions",
          icon: FileText,
        },
        {
          label: "Consultation Notes",
          href: "/dashboard/patient?section=notes",
          sectionKey: "notes",
          icon: NotebookPen,
        },
        {
          label: "Payment History",
          href: "/dashboard/patient?section=payments",
          sectionKey: "payments",
          icon: CreditCard,
        },
      ],
    },
    {
      label: "Account",
      items: [
        {
          label: "My Profile",
          href: "/dashboard/patient?section=profile",
          sectionKey: "profile",
          icon: UserRound,
        },
        {
          label: "My Support Tickets",
          href: "/dashboard/patient?section=support-tickets",
          sectionKey: "support-tickets",
          icon: MessageSquareText,
        },
      ],
    },
  ],
  OPERATOR: [
    {
      label: "Practice",
      items: [
        {
          label: "Overview",
          href: "/dashboard/operator",
          sectionKey: null,
          icon: LayoutDashboard,
        },
        {
          label: "Manage Schedule",
          href: "/dashboard/operator?section=schedule",
          sectionKey: "schedule",
          icon: CalendarClock,
        },
        {
          label: "Appointments",
          href: "/dashboard/operator?section=appointments",
          sectionKey: "appointments",
          icon: CalendarCheck,
        },
        {
          label: "Patient Records & Queue",
          href: "/dashboard/operator?section=queue",
          sectionKey: "queue",
          icon: ClipboardList,
        },
      ],
    },
    {
      label: "Clinical records",
      items: [
        {
          label: "Prescriptions",
          href: "/dashboard/operator?section=prescriptions",
          sectionKey: "prescriptions",
          icon: FileText,
        },
        {
          label: "Consultation Notes",
          href: "/dashboard/operator?section=notes",
          sectionKey: "notes",
          icon: NotebookPen,
        },
      ],
    },
    {
      label: "Insights",
      items: [
        {
          label: "Analytics & Earnings",
          href: "/dashboard/operator?section=analytics",
          sectionKey: "analytics",
          activeSections: ["payments"],
          icon: BarChart3,
        },
      ],
    },
    {
      label: "Account",
      items: [
        {
          label: "My Profile",
          href: "/dashboard/operator?section=profile",
          sectionKey: "profile",
          icon: UserRound,
        },
        {
          label: "My Support Tickets",
          href: "/dashboard/operator?section=support-tickets",
          sectionKey: "support-tickets",
          icon: MessageSquareText,
        },
      ],
    },
  ],
};

const PORTAL_TITLE_BY_ROLE: Record<UserRole, string> = {
  USER: "Patient Portal",
  OPERATOR: "Doctor / Clinic Portal",
  ADMIN: "Admin Portal",
};

function DashboardAvatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = image?.trim() ?? "";
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;
  const initial = name.trim().charAt(0).toUpperCase() || "U";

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

export function DashboardShell({
  user,
  children,
}: {
  user: DashboardUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signingOutRef = useRef(false);

  const activeSection = searchParams.get("section");
  const roleLabel = getRoleLabel(user.role);
  const portalTitle = PORTAL_TITLE_BY_ROLE[user.role];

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

  if (user.role === "ADMIN") {
    return (
      <AdminShell
        user={{
          name: user.name,
          email: user.email,
          image: user.image ?? null,
          isDemoAdmin: Boolean(user.isDemoAdmin),
        }}
      >
        {children}
      </AdminShell>
    );
  }

  const navGroups = SIDEBAR_GROUPS_BY_ROLE[user.role];
  const knownSections =
    user.role === "OPERATOR" ? DOCTOR_SECTIONS : PATIENT_SECTIONS;
  const currentSection =
    activeSection && knownSections.includes(activeSection)
      ? activeSection
      : null;
  const PortalIcon = user.role === "OPERATOR" ? Stethoscope : UserRound;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-sidebar-border flex h-16 shrink-0 items-center justify-between border-b px-4">
        <CareNestLogo onClick={() => setIsMobileSidebarOpen(false)} />
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="text-muted-foreground hover:bg-secondary hover:text-primary rounded-lg p-1.5 transition-colors lg:hidden"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-1">
        <div className="flex items-center gap-2.5">
          <span className="bg-secondary text-primary flex size-7 shrink-0 items-center justify-center rounded-lg">
            <PortalIcon aria-hidden="true" className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-muted-foreground text-[10px] font-semibold tracking-[0.14em] uppercase">
              {portalTitle}
            </p>
            <p className="text-primary truncate text-xs font-semibold">
              {roleLabel}
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Dashboard navigation"
        className="admin-sheet-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3"
      >
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="text-muted-foreground/80 px-3 pb-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const basePath = item.href.split("?")[0];
                const isItemActive =
                  pathname === basePath &&
                  (item.sectionKey === null
                    ? currentSection === null
                    : currentSection === item.sectionKey ||
                      Boolean(
                        item.activeSections?.includes(currentSection ?? ""),
                      ));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileSidebarOpen(false)}
                    aria-current={isItemActive ? "page" : undefined}
                    className={cn(
                      "focus-visible:ring-ring/50 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3",
                      isItemActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-foreground/75 hover:bg-secondary hover:text-primary",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.sectionKey === "support-tickets" ? (
                      <SupportTicketUnread role={user.role} />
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
          <Home aria-hidden="true" className="size-4 shrink-0" />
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
    <div className="dash-canvas flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="bg-sidebar border-sidebar-border hidden w-64 shrink-0 border-r lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="bg-primary/40 fixed inset-0 backdrop-blur-xs"
          />
          <aside
            aria-label="Mobile dashboard sidebar"
            className="bg-sidebar border-sidebar-border relative z-10 flex h-full w-72 max-w-[86vw] flex-col border-r shadow-xl"
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border bg-background/95 supports-[backdrop-filter]:bg-background/85 sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open dashboard menu"
              aria-expanded={isMobileSidebarOpen}
              className="text-primary hover:bg-secondary focus-visible:ring-ring/50 inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors outline-none focus-visible:ring-3 lg:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
            <div className="min-w-0">
              <p className="text-primary truncate text-sm font-semibold sm:text-base">
                {portalTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <span className="bg-secondary text-primary hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold md:inline-flex">
              <PortalIcon aria-hidden="true" className="size-3.5" />
              {roleLabel}
            </span>

            {user.role === "OPERATOR" && !user.operatorVerified ? (
              <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 lg:inline-flex">
                Pending Approval
              </span>
            ) : null}

            <div className="border-border bg-background flex items-center gap-2 rounded-full border p-1 sm:pr-3">
              <DashboardAvatar name={user.name} image={user.image} />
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

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
