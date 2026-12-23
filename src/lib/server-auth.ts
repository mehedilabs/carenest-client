import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  getDashboardPathForRole,
  normalizeUserRole,
  type UserRole,
} from "@/lib/role-routes";

export async function getServerSession() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    return session ?? null;
  } catch (error) {
    console.error("[CareNest] Server session lookup failed", {
      errorName: error instanceof Error ? error.name : typeof error,
    });
    throw error;
  }
}

export async function requireServerSession() {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.suspended) {
    redirect("/login?error=suspended");
  }

  return session;
}

export async function requireServerRole(allowedRoles: UserRole | UserRole[]) {
  const session = await requireServerSession();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  const userRole = normalizeUserRole(session.user.role);

  if (!roles.includes(userRole)) {
    redirect(getDashboardPathForRole(userRole));
  }

  return {
    ...session,
    user: {
      ...session.user,
      role: userRole,
      operatorVerified: Boolean(session.user.operatorVerified),
      isDemoAdmin:
        userRole === "ADMIN" &&
        Boolean((session.user as { isDemoAdmin?: unknown }).isDemoAdmin),
    },
  };
}
