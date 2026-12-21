export const ADMIN_ROUTE_PATHS = {
  overview: "/dashboard/admin",
  verification: "/dashboard/admin/verification",
  users: "/dashboard/admin/users",
  appointments: "/dashboard/admin/appointments",
  transactions: "/dashboard/admin/transactions",
  reviews: "/dashboard/admin/reviews",
  supportTickets: "/dashboard/admin/support-tickets",
  profile: "/dashboard/admin/profile",
} as const;

export type AdminRouteKey = keyof typeof ADMIN_ROUTE_PATHS;

export const ADMIN_ROUTE_TITLES: Record<AdminRouteKey, string> = {
  overview: "Overview",
  verification: "Doctor Verification",
  users: "Users & Access",
  appointments: "Appointments",
  transactions: "Transactions",
  reviews: "Website Reviews",
  supportTickets: "Support Tickets",
  profile: "My Profile",
};

export function getAdminPageTitle(pathname: string): string {
  if (
    pathname === ADMIN_ROUTE_PATHS.verification ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.verification}/`)
  ) {
    return ADMIN_ROUTE_TITLES.verification;
  }

  if (
    pathname === ADMIN_ROUTE_PATHS.users ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.users}/`)
  ) {
    return ADMIN_ROUTE_TITLES.users;
  }

  if (
    pathname === ADMIN_ROUTE_PATHS.appointments ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.appointments}/`)
  ) {
    return ADMIN_ROUTE_TITLES.appointments;
  }

  if (
    pathname === ADMIN_ROUTE_PATHS.transactions ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.transactions}/`)
  ) {
    return ADMIN_ROUTE_TITLES.transactions;
  }

  if (
    pathname === ADMIN_ROUTE_PATHS.reviews ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.reviews}/`)
  ) {
    return ADMIN_ROUTE_TITLES.reviews;
  }

  if (
    pathname === ADMIN_ROUTE_PATHS.supportTickets ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.supportTickets}/`)
  ) {
    return ADMIN_ROUTE_TITLES.supportTickets;
  }

  if (
    pathname === ADMIN_ROUTE_PATHS.profile ||
    pathname.startsWith(`${ADMIN_ROUTE_PATHS.profile}/`)
  ) {
    return ADMIN_ROUTE_TITLES.profile;
  }

  return ADMIN_ROUTE_TITLES.overview;
}
