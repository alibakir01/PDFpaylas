import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createToken, setSessionCookie } from "@/lib/auth";
import { isRateLimited, registerAttempt, resetRateLimit, clientIp } from "@/lib/rateLimit";
import { logger } from "@/lib/logger";

const schema = z.object({
  // E-posta ya da kullanıcı ID'si olabilir
  email: z.string().trim().min(1, "E-posta veya kullanıcı ID gerekli"),
  password: z.string().min(1, "Şifre gerekli"),
});

// Üst üste en fazla 4 hatalı deneme; 5.'de engelle. Başarılı girişte sıfırlanır.
const MAX_FAILED = 4;
const WINDOW_MS = 15 * 60 * 1000; // 15 dakika

// Kullanıcı bulunamadığında da bcrypt karşılaştırması çalıştırmak için sabit
// bir "dummy" hash. Böylece yanıt süresi kullanıcı var/yok fark etmeksizin
// benzer kalır — zamanlama farkından e-posta/ID sızıntısı (timing attack) önlenir.
const DUMMY_HASH = "$2b$10$Jju.HDIWIoGf9YzT6eWVr.DJQgbc3VOFDdt8cNMAjP1B7qWFKMu8a";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const key = `login:${ip}`;

  // Önce engel kontrolü — limit aşıldıysa hiç şifre denemeden 429 dön.
  const limit = isRateLimited(key, MAX_FAILED);
  if (limit.blocked) {
    logger.warn("Giriş hız sınırı aşıldı", { ip, retryAfterSec: limit.retryAfterSec });
    const dakika = Math.ceil(limit.retryAfterSec / 60);
    return NextResponse.json(
      { error: `Çok fazla hatalı deneme. Lütfen ${dakika} dakika sonra tekrar dene.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz istek" },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  const identifier = email.trim();

  // Girdi e-posta ya da kullanıcı ID'si olabilir; ikisiyle de eşleştir.
  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { loginId: identifier }] },
  });

  // Kullanıcı bulunamasa bile bcrypt'i sabit hash ile çalıştır — yanıt süresi
  // sabit kalsın, kullanıcı var/yok bilgisi zamanlamadan sızmasın.
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  // Kullanıcı yoksa da aynı hatayı ver (kullanıcı sayımı sızmasın)
  if (!user || !passwordOk) {
    registerAttempt(key, WINDOW_MS); // hatalı denemeyi say
    return NextResponse.json({ error: "E-posta/ID veya şifre hatalı" }, { status: 401 });
  }

  // Başarılı giriş: hatalı deneme sayacını sıfırla
  resetRateLimit(key);

  const token = await createToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    tokenVersion: user.tokenVersion,
  });
  await setSessionCookie(token);

  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
}
