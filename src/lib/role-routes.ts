import { ADMIN_ROUTE_PATHS } from "@/lib/admin-routes";

export const USER_ROLES = ["USER", "OPERATOR", "ADMIN"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  USER: "/dashboard/patient",
  OPERATOR: "/dashboard/operator",
  ADMIN: "/dashboard/admin",
};

export function normalizeUserRole(role?: string | null): UserRole {
  if (role === "OPERATOR" || role === "ADMIN" || role === "USER") {
    return role;
  }

  return "USER";
}

export function getDashboardPathForRole(role?: string | null): string {
  return ROLE_DASHBOARD_PATHS[normalizeUserRole(role)];
}

export function getRoleLabel(role?: string | null): string {
  switch (normalizeUserRole(role)) {
    case "OPERATOR":
      return "Doctor / Specialist";
    case "ADMIN":
      return "Administrator";
    case "USER":
    default:
      return "Patient";
  }
}

export function getProfileSettingsPath(role?: string | null): string {
  const normalized = normalizeUserRole(role);
  if (normalized === "ADMIN") {
    return ADMIN_ROUTE_PATHS.profile;
  }
  return `${ROLE_DASHBOARD_PATHS[normalized]}?section=profile`;
}

export interface RoleNavLink {
  id: string;
  label: string;
  href: string;
}

export function getRoleNavLinks(role?: string | null): RoleNavLink[] {
  switch (normalizeUserRole(role)) {
    case "OPERATOR":
      return [
        {
          id: "dashboard",
          label: "Doctor Dashboard",
          href: "/dashboard/operator",
        },
        {
          id: "schedule-queue",
          label: "Schedule Queue",
          href: "/dashboard/operator?section=queue",
        },
      ];
    case "ADMIN":
      return [
        {
          id: "dashboard",
          label: "Admin Dashboard",
          href: ADMIN_ROUTE_PATHS.overview,
        },
        {
          id: "appointments",
          label: "Appointments",
          href: ADMIN_ROUTE_PATHS.appointments,
        },
      ];
    case "USER":
    default:
      return [
        {
          id: "dashboard",
          label: "Patient Dashboard",
          href: "/dashboard/patient",
        },
        {
          id: "appointments",
          label: "My Appointments",
          href: "/dashboard/patient?section=appointments",
        },
      ];
  }
}
