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
    return "/dashboard/admin?section=settings";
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
        { label: "Admin Dashboard", href: "/dashboard/admin" },
        { label: "Doctor Verification", href: "/dashboard/admin?section=verification" },
        { label: "Users", href: "/dashboard/admin?section=users" },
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
