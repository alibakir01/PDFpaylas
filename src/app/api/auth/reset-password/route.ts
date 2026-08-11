import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashToken } from "@/lib/auth";
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from "@/lib/password";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().refine(isStrongPassword, PASSWORD_POLICY_MESSAGE),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz istek" },
      { status: 400 },
    );
  }
  const { token, password } = parsed.data;

  const record = await prisma.passwordReset.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return NextResponse.json(
      { error: "Bağlantı geçersiz veya süresi dolmuş" },
      { status: 400 },
    );
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      // Şifre değişti → tokenVersion +1 ile tüm eski oturumları geçersiz kıl
      data: { passwordHash: await hashPassword(password), tokenVersion: { increment: 1 } },
    }),
    prisma.passwordReset.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
