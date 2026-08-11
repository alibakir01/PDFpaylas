import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const encoder = new TextEncoder();

async function readSession(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, encoder.encode(process.env.JWT_SECRET), {
      algorithms: ["HS256"],
    });
    return payload as { userId: number; role: string };
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await readSession(req);

  // Girişli kullanıcı login sayfasına giderse uygun panele yönlendir
  if (pathname === "/login" && session) {
    const url = req.nextUrl.clone();
    url.pathname = session.role === "ADMIN" ? "/admin" : "/panel";
    return NextResponse.redirect(url);
  }

  const isAdminPath = pathname.startsWith("/admin");
  const isProtected =
    isAdminPath || pathname.startsWith("/panel") || pathname.startsWith("/viewer");

  if (isProtected && !session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Admin olmayan admin paneline giremez
  if (isAdminPath && session && session.role !== "ADMIN") {
    const url = req.nextUrl.clone();
    url.pathname = "/panel";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/admin/:path*", "/panel/:path*", "/viewer/:path*"],
};
