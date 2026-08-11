import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";

const shareSchema = z.object({
  documentId: z.number().int(),
  userIds: z.array(z.number().int()).min(1, "En az bir kullanıcı seçin"),
});

// Bir dokümanı seçili kullanıcılarla paylaş (admin). Var olanları atlar.
export async function POST(req: Request) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const body = await req.json().catch(() => null);
  const parsed = shareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz istek" },
      { status: 400 },
    );
  }
  const { documentId, userIds } = parsed.data;

  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) return NextResponse.json({ error: "Doküman bulunamadı" }, { status: 404 });

  // Sadece gerçekten var olan USER rollerini paylaş
  const validUsers = await prisma.user.findMany({
    where: { id: { in: userIds }, role: "USER" },
    select: { id: true },
  });

  await prisma.share.createMany({
    data: validUsers.map((u) => ({ documentId, userId: u.id })),
    skipDuplicates: true,
  });

  return NextResponse.json({ ok: true, shared: validUsers.length });
}

const unshareSchema = z.object({
  documentId: z.number().int(),
  userId: z.number().int(),
});

// Bir paylaşımı kaldır (admin).
export async function DELETE(req: Request) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const body = await req.json().catch(() => null);
  const parsed = unshareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
  const { documentId, userId } = parsed.data;

  await prisma.share.deleteMany({ where: { documentId, userId } });
  return NextResponse.json({ ok: true });
}
