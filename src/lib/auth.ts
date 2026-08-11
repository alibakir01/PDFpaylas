import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/generated/prisma/enums";

const COOKIE_NAME = "session";
const encoder = new TextEncoder();

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET tanımlı değil (.env)");
  return encoder.encode(secret);
}

export type SessionPayload = {
  userId: number;
  email: string;
  role: Role;
  name: string | null;
  tokenVersion: number;
};

// --- Şifre yardımcıları ---
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// --- Şifre sıfırlama token'ı (bağlantı) ---
// Yüksek entropili token üretir; DB'ye sha256 hash'i kaydedilir.
export function generateResetToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// --- JWT token yardımcıları ---
export async function createToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    return {
      userId: payload.userId as number,
      email: payload.email as string,
      role: payload.role as Role,
      name: (payload.name as string | null) ?? null,
      tokenVersion: (payload.tokenVersion as number | undefined) ?? 0,
    };
  } catch {
    return null;
  }
}

// --- Oturum çerezi yardımcıları (Server Component / Route Handler içinde) ---
export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 gün
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

// Mevcut oturumu döndürür (girişli değilse null). DB'den güncel kullanıcıyı doğrular.
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;

  // Kullanıcı hâlâ var mı kontrol et
  const user = await prisma.user.findUnique({ where: { id: payload.userId } });
  if (!user) return null;

  // Oturum sürümü: şifre değişince tokenVersion +1 olur; eski token'lar geçersiz.
  if (user.tokenVersion !== payload.tokenVersion) return null;

  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    tokenVersion: user.tokenVersion,
  };
}

export { COOKIE_NAME };
