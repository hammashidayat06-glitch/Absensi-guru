import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { AuthUser, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "absensi_session";

function getSessionTtlMs(): number {
  const rawDays = Number(process.env.SESSION_TTL_DAYS ?? "7");
  const days = Number.isFinite(rawDays) && rawDays > 0 ? rawDays : 7;
  return days * 24 * 60 * 60 * 1000;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface SessionMeta {
  userAgent?: string | null;
  ipAddress?: string | null;
}

export async function createSession(userId: string, meta?: SessionMeta) {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + getSessionTtlMs());

  const session = await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      userAgent: meta?.userAgent?.slice(0, 500) ?? null,
      ipAddress: meta?.ipAddress?.slice(0, 100) ?? null,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { session, tokenHash };
}

export async function getCurrentSessionContext(): Promise<{
  user: AuthUser;
  tokenHash: string;
} | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawToken) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          roles: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt <= new Date() || !session.user.isActive) {
    // Delete expired or deactivated user's session cleanly
    await prisma.session.delete({ where: { id: session.id } }).catch(() => null);
    return null;
  }

  const authUser: AuthUser = {
    id: session.user.id,
    username: session.user.username,
    email: session.user.email,
    fullName: session.user.fullName,
    isActive: session.user.isActive,
    mustChangePassword: session.user.mustChangePassword,
    passwordChangedAt: session.user.passwordChangedAt?.toISOString() ?? null,
    lastLoginAt: session.user.lastLoginAt?.toISOString() ?? null,
    roles: session.user.roles.map((r) => r.role as UserRole),
  };

  return { user: authUser, tokenHash };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const context = await getCurrentSessionContext();
  return context?.user ?? null;
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}

export async function revokeOtherUserSessions(
  userId: string,
  currentTokenHash: string
): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: {
      userId,
      NOT: {
        tokenHash: currentTokenHash,
      },
    },
  });
  return result.count;
}

export async function revokeAllUserSessions(userId: string): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { userId },
  });
  return result.count;
}

export function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
