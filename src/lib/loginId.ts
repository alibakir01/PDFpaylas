import { prisma } from "@/lib/prisma";

// Admin'in girdiği 10 haneli ID: format doğru mu ve başkası kullanıyor mu?
// Sorunsuzsa null, sorunluysa hata mesajı döner.
export async function validateLoginId(
  loginId: string,
  excludeUserId?: number,
): Promise<string | null> {
  if (!/^\d{10}$/.test(loginId)) {
    return "Kullanıcı ID 10 haneli bir sayı olmalı";
  }
  const existing = await prisma.user.findUnique({ where: { loginId } });
  if (existing && existing.id !== excludeUserId) {
    return "Bu kullanıcı ID zaten kullanımda";
  }
  return null;
}
