import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateResetToken, hashToken } from "@/lib/auth";
import { sendPasswordResetLink } from "@/lib/mail";
import { isRateLimited, registerAttempt, clientIp } from "@/lib/rateLimit";
import { logger } from "@/lib/logger";

const schema = z.object({ email: z.string().email() });
const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 saat

// Aynı pencerede en fazla 2 mail isteği; 3.'yü engelle (mail bombardımanına karşı).
const MAX_REQUESTS = 2;
const WINDOW_MS = 15 * 60 * 1000; // 15 dakika

export async function POST(req: Request) {
  const ip = clientIp(req);
  const key = `forgot:${ip}`;

  // Limit aşıldıysa hiç mail göndermeden 429 dön.
  const limit = isRateLimited(key, MAX_REQUESTS);
  if (limit.blocked) {
    logger.warn("Şifre sıfırlama hız sınırı aşıldı", { ip, retryAfterSec: limit.retryAfterSec });
    const dakika = Math.ceil(limit.retryAfterSec / 60);
    return NextResponse.json(
      { error: `Çok fazla istek. Lütfen ${dakika} dakika sonra tekrar dene.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
  const { email } = parsed.data;

  // Bu isteği say (var olsun olmasın; IP başına bombardımanı engellemek için).
  registerAttempt(key, WINDOW_MS);

  const user = await prisma.user.findUnique({ where: { email } });

  // Kullanıcı varsa bağlantı gönder. Yoksa da "ok" dön
  // (bir e-postanın kayıtlı olup olmadığı sızmasın).
  if (user) {
    // Önceki kullanılmamış token'ları temizle
    await prisma.passwordReset.deleteMany({ where: { userId: user.id, usedAt: null } });

    const token = generateResetToken();
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    });

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const link = `${appUrl}/reset-password?token=${token}`;
    await sendPasswordResetLink(email, link);
  }

  return NextResponse.json({ ok: true });
}
