import dns from 'node:dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";
import {
  getDashboardPathForRole,
  normalizeUserRole,
  type UserRole,
} from "@/lib/role-routes";

const ROLE_DASHBOARD_PREFIXES: Record<UserRole, string> = {
  ADMIN: "/dashboard/admin",
  OPERATOR: "/dashboard/operator",
  USER: "/dashboard/patient",
};

function isExactRouteOrChild(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function getRequestedDashboardRole(pathname: string): UserRole | null {
  for (const role of ["ADMIN", "OPERATOR", "USER"] as const) {
    if (isExactRouteOrChild(pathname, ROLE_DASHBOARD_PREFIXES[role])) {
      return role;
    }
  }

  return null;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isGuestRoute = pathname === "/login" || pathname === "/register";
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  if (!isGuestRoute && !isDashboardRoute) {
    return NextResponse.next();
  }

  let session;

  try {
    session = await auth.api.getSession({
      headers: request.headers,
    });
  } catch (error) {
    console.error("[CareNest] Proxy session lookup failed", {
      errorName: error instanceof Error ? error.name : typeof error,
    });

    if (isDashboardRoute) {
      return new NextResponse("Authentication service unavailable", {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    return NextResponse.next();
  }

  const user = session?.user;

  if (!user || user.suspended) {
    if (isDashboardRoute) {
      const destination =
        user?.suspended ? "/login?error=suspended" : "/login";
      return NextResponse.redirect(new URL(destination, request.url));
    }

    return NextResponse.next();
  }

  const role = normalizeUserRole(user.role);
  const ownDashboard = getDashboardPathForRole(role);

  if (isGuestRoute || pathname === "/dashboard") {
    return NextResponse.redirect(new URL(ownDashboard, request.url));
  }

  const requestedRole = getRequestedDashboardRole(pathname);

  if (requestedRole !== role) {
    return NextResponse.redirect(new URL(ownDashboard, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/register", "/dashboard", "/dashboard/:path*"],
};
