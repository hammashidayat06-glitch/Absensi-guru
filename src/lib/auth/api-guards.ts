import { NextResponse } from "next/server";
import { hasAnyRole } from "./rbac";
import { getCurrentUser } from "./session";
import type { AuthUser, UserRole } from "./types";

export async function requireApiAuth(): Promise<
  | { user: AuthUser; error: null }
  | { user: null; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      ),
    };
  }
  return { user, error: null };
}

export async function requireApiRoles(
  allowedRoles: readonly UserRole[]
): Promise<
  | { user: AuthUser; error: null }
  | { user: null; error: NextResponse }
> {
  const auth = await requireApiAuth();
  if (auth.error) return auth;

  if (!hasAnyRole(auth.user.roles, allowedRoles)) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Anda tidak memiliki hak akses untuk tindakan ini." },
        { status: 403 }
      ),
    };
  }

  return auth;
}
