import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, requireAdmin } from "@/lib/guards";
import { deleteStoredFile } from "@/lib/storage";

// Doküman detayını getir. Admin her şeyi görür; kullanıcı yalnızca kendisiyle
// paylaşılmışsa görür. TEXT içeriği burada döner.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireSession();
  if ("error" in guard) return guard.error;
  const { id } = await params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  const doc = await prisma.document.findUnique({
    where: { id: docId },
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      textContent: true,
      createdAt: true,
      shares: { select: { userId: true } },
    },
  });
  if (!doc) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });

  const isAdmin = guard.session.role === "ADMIN";
  const isShared = doc.shares.some((s) => s.userId === guard.session.userId);
  if (!isAdmin && !isShared) {
    return NextResponse.json({ error: "Erişim yok" }, { status: 403 });
  }

  const { shares, ...rest } = doc;
  return NextResponse.json({ document: rest, canAccess: true });
}

// Dokümanı sil (admin) — dosyayı diskten de kaldırır.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;
  const { id } = await params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  const doc = await prisma.document.findUnique({ where: { id: docId } });
  if (!doc) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });

  // Share kayıtları onDelete: Cascade ile otomatik silinir.
  await prisma.document.delete({ where: { id: docId } });
  if (doc.filePath) await deleteStoredFile(doc.filePath);

  return NextResponse.json({ ok: true });
}
