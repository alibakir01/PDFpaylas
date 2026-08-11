import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { hashPassword } from "@/lib/auth";
import { validateLoginId } from "@/lib/loginId";
import { saveUploadedFile, deleteStoredFile } from "@/lib/storage";
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from "@/lib/password";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

// "example.com" gibi girdileri güvenli bir bağlantıya çevirir; boşsa null döner.
function normalizeWebsite(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

const updateSchema = z.object({
  name: z.string().trim().min(1, "İsim gerekli").max(120),
  loginId: z.string().trim().regex(/^\d{10}$/, "Kullanıcı ID 10 haneli bir sayı olmalı"),
  website: z.string().trim().max(300).optional(),
  // boşsa şifre değişmez; doluysa politika şartlarını sağlamalı
  password: z
    .string()
    .refine((v) => v === "" || isStrongPassword(v), PASSWORD_POLICY_MESSAGE)
    .optional(),
});

// Kullanıcıyı güncelle (sadece admin).
// FormData: name, website (ops.), password (ops.), photo (ops.), removePhoto ("1" → foto sil).
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse({
    name: form.get("name"),
    loginId: form.get("loginId") ?? "",
    website: form.get("website") ?? undefined,
    password: form.get("password") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz istek" },
      { status: 400 },
    );
  }

  // Kullanıcı ID: format + benzersizlik (kendisi hariç) kontrolü
  const idError = await validateLoginId(parsed.data.loginId, userId);
  if (idError) {
    return NextResponse.json({ error: idError }, { status: 409 });
  }

  const data: {
    name: string;
    loginId: string;
    website: string | null;
    passwordHash?: string;
    avatarPath?: string | null;
    tokenVersion?: { increment: number };
  } = {
    name: parsed.data.name,
    loginId: parsed.data.loginId,
    website: normalizeWebsite(parsed.data.website),
  };

  // Şifre yalnızca doluysa güncellenir
  if (parsed.data.password && parsed.data.password.length > 0) {
    data.passwordHash = await hashPassword(parsed.data.password);
    // Şifre değişti → tokenVersion +1 ile kullanıcının eski oturumlarını geçersiz kıl
    data.tokenVersion = { increment: 1 };
  }

  // Fotoğraf: yeni yükleme, silme, ya da dokunma
  const removePhoto = form.get("removePhoto") === "1";
  const photo = form.get("photo");
  let oldAvatarToDelete: string | null = null;

  if (photo instanceof File && photo.size > 0) {
    if (!photo.type.startsWith("image/")) {
      return NextResponse.json({ error: "Fotoğraf bir resim dosyası olmalı" }, { status: 400 });
    }
    if (photo.size > MAX_AVATAR_BYTES) {
      return NextResponse.json({ error: "Fotoğraf en fazla 5 MB olabilir" }, { status: 400 });
    }
    const saved = await saveUploadedFile(photo);
    data.avatarPath = saved.relativePath;
    oldAvatarToDelete = existing.avatarPath;
  } else if (removePhoto) {
    data.avatarPath = null;
    oldAvatarToDelete = existing.avatarPath;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      loginId: true,
      name: true,
      website: true,
      avatarPath: true,
      createdAt: true,
    },
  });

  // Eski fotoğrafı diskten sil (yerine yenisi geldiyse ya da silindiyse)
  if (oldAvatarToDelete) await deleteStoredFile(oldAvatarToDelete);

  return NextResponse.json({ user });
}

// Kullanıcıyı sil (sadece admin).
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  // Admin kendini silemesin
  if (userId === guard.session.userId) {
    return NextResponse.json({ error: "Kendi hesabını silemezsin" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { avatarPath: true, _count: { select: { uploadedDocuments: true } } },
  });
  if (!user) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  // Doküman yüklemiş bir hesap silinemez (dokümanlar sahipsiz kalmasın)
  if (user._count.uploadedDocuments > 0) {
    return NextResponse.json(
      { error: "Bu kullanıcı doküman yüklemiş; önce dokümanlarını sil." },
      { status: 409 },
    );
  }

  // Paylaşımlar ve şifre-sıfırlama kayıtları şema cascade ile otomatik silinir
  await prisma.user.delete({ where: { id: userId } });
  if (user.avatarPath) await deleteStoredFile(user.avatarPath);

  return NextResponse.json({ ok: true });
}
