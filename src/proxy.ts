import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "absensi_session";
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/change-password",
  "/forbidden",
  "/pengaturan",
  "/master",
  "/kartu-qr",
  "/absen-guru",
  "/absen-kelas",
  "/scan-qr",
  "/notifikasi-wa",
  "/laporan",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(
    request.cookies.get(SESSION_COOKIE_NAME)?.value
  );

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/change-password/:path*",
    "/forbidden/:path*",
    "/pengaturan/:path*",
    "/master/:path*",
    "/kartu-qr/:path*",
    "/absen-guru/:path*",
    "/absen-kelas/:path*",
    "/scan-qr/:path*",
    "/notifikasi-wa/:path*",
    "/laporan/:path*",
  ],
};
