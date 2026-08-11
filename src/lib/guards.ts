import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "@/lib/auth";

// Route handler'larda kullanılır. Girişli değilse 401 döndürür.
export async function requireSession(): Promise<
  { session: SessionPayload } | { error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Giriş gerekli" }, { status: 401 }) };
  }
  return { session };
}

// Admin değilse 403 döndürür.
export async function requireAdmin(): Promise<
  { session: SessionPayload } | { error: NextResponse }
> {
  const result = await requireSession();
  if ("error" in result) return result;
  if (result.session.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Yetki yok" }, { status: 403 }) };
  }
  return result;
}
