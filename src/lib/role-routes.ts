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
    return ADMIN_ROUTE_PATHS.overview;
  }
  return `${ROLE_DASHBOARD_PATHS[normalized]}?section=profile`;
}

export interface RoleNavLink {
  label: string;
  href: string;
}

export function getRoleNavLinks(role?: string | null): RoleNavLink[] {
  switch (normalizeUserRole(role)) {
    case "OPERATOR":
      return [
        { label: "Doctor Dashboard", href: "/dashboard/operator" },
        { label: "Manage Schedule", href: "/dashboard/operator?section=schedule" },
        { label: "Patient Queue", href: "/dashboard/operator?section=queue" },
      ];
    case "ADMIN":
      return [
        { label: "Admin Dashboard", href: ADMIN_ROUTE_PATHS.overview },
        { label: "Doctor Verification", href: ADMIN_ROUTE_PATHS.verification },
        { label: "Users & Access", href: ADMIN_ROUTE_PATHS.users },
        { label: "Appointments", href: ADMIN_ROUTE_PATHS.appointments },
        { label: "Transactions", href: ADMIN_ROUTE_PATHS.transactions },
      ];
    case "USER":
    default:
      return [
        { label: "Patient Dashboard", href: "/dashboard/patient" },
        { label: "Find Specialists", href: "/doctors" },
        { label: "My Appointments", href: "/dashboard/patient?section=appointments" },
      ];
  }
}
