import { redirect } from "next/navigation";
import { hasAnyRole } from "./rbac";
import { getCurrentUser } from "./session";
import type { AuthUser, UserRole } from "./types";

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireActiveAuth(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.mustChangePassword) {
    redirect("/change-password");
  }
  return user;
}

export async function requireAnyRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthUser> {
  const user = await requireActiveAuth();
  if (!hasAnyRole(user.roles, allowedRoles)) {
    redirect("/forbidden");
  }
  return user;
}
