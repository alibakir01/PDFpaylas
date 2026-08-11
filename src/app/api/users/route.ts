import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { hashPassword } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from "@/lib/password";

// "example.com" gibi girdileri güvenli bir bağlantıya çevirir; boşsa null döner.
function normalizeWebsite(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

// Kullanıcıları listele (admin)
export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      _count: { select: { shares: true } },
    },
  });
  return NextResponse.json({ users });
}

const createSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().refine(isStrongPassword, PASSWORD_POLICY_MESSAGE),
  name: z.string().trim().min(1, "İsim gerekli").max(120),
  loginId: z.string().trim().regex(/^\d{10}$/, "Kullanıcı ID 10 haneli bir sayı olmalı"),
  website: z.string().trim().max(300).optional(),
});

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

// Yeni kullanıcı oluştur (sadece admin). Rol her zaman USER.
// FormData bekler: name, email, password, website (ops.), photo (ops. resim dosyası).
export async function POST(req: Request) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }

  const parsed = createSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
    name: form.get("name"),
    loginId: form.get("loginId") ?? "",
    website: form.get("website") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz istek" },
      { status: 400 },
    );
  }

  const { email, password, name, loginId } = parsed.data;
  const website = normalizeWebsite(parsed.data.website);

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ error: "Bu e-posta zaten kayıtlı" }, { status: 409 });
  }

  // Admin'in girdiği ID başkasında var mı?
  const idTaken = await prisma.user.findUnique({ where: { loginId } });
  if (idTaken) {
    return NextResponse.json({ error: "Bu kullanıcı ID zaten kullanımda" }, { status: 409 });
  }

  // Profil fotoğrafı (opsiyonel)
  let avatarPath: string | null = null;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (!photo.type.startsWith("image/")) {
      return NextResponse.json({ error: "Fotoğraf bir resim dosyası olmalı" }, { status: 400 });
    }
    if (photo.size > MAX_AVATAR_BYTES) {
      return NextResponse.json({ error: "Fotoğraf en fazla 5 MB olabilir" }, { status: 400 });
    }
    const saved = await saveUploadedFile(photo);
    avatarPath = saved.relativePath;
  }

  const user = await prisma.user.create({
    data: {
      email,
      loginId,
      name,
      website,
      avatarPath,
      passwordHash: await hashPassword(password),
      role: "USER",
      emailVerified: true, // admin oluşturduğu için doğrulama gerekmez
    },
    select: { id: true, email: true, loginId: true, name: true, role: true, createdAt: true },
  });
  return NextResponse.json({ user }, { status: 201 });
}
