import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { saveUploadedFile } from "@/lib/storage";
import type { DocType } from "@/generated/prisma/enums";

// Tüm dokümanları listele (admin) — paylaşım sayısıyla birlikte
export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const documents = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      createdAt: true,
      shares: { select: { userId: true } },
    },
  });
  return NextResponse.json({ documents });
}

const ALLOWED_PDF = ["application/pdf"];
const ALLOWED_IMAGE = ["image/png", "image/jpeg", "image/webp", "image/gif"];

// Yeni doküman yükle (admin). multipart/form-data.
export async function POST(req: Request) {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Geçersiz form verisi" }, { status: 400 });
  }

  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim() || null;
  const type = String(form.get("type") ?? "").trim() as DocType;

  if (!title) {
    return NextResponse.json({ error: "Başlık gerekli" }, { status: 400 });
  }
  if (title.length > 200) {
    return NextResponse.json({ error: "Başlık çok uzun (maks 200 karakter)" }, { status: 400 });
  }
  if (description && description.length > 2000) {
    return NextResponse.json({ error: "Açıklama çok uzun (maks 2000 karakter)" }, { status: 400 });
  }
  if (!["PDF", "IMAGE", "TEXT"].includes(type)) {
    return NextResponse.json({ error: "Geçersiz doküman tipi" }, { status: 400 });
  }

  // TEXT tipi: doğrudan metin
  if (type === "TEXT") {
    const textContent = String(form.get("textContent") ?? "").trim();
    if (!textContent) {
      return NextResponse.json({ error: "Metin içeriği boş olamaz" }, { status: 400 });
    }
    const doc = await prisma.document.create({
      data: {
        title,
        description,
        type,
        textContent,
        uploadedById: guard.session.userId,
      },
      select: { id: true },
    });
    return NextResponse.json({ id: doc.id }, { status: 201 });
  }

  // PDF / IMAGE tipi: dosya
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Dosya seçilmedi" }, { status: 400 });
  }

  const allowed = type === "PDF" ? ALLOWED_PDF : ALLOWED_IMAGE;
  if (!allowed.includes(file.type)) {
    return NextResponse.json(
      { error: `Bu tip için uygun bir dosya değil (${file.type || "bilinmiyor"})` },
      { status: 400 },
    );
  }

  const MAX_BYTES = 200 * 1024 * 1024; // 200 MB
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Dosya çok büyük (maks 200 MB)" }, { status: 413 });
  }

  const { relativePath, sizeBytes } = await saveUploadedFile(file);

  const doc = await prisma.document.create({
    data: {
      title,
      description,
      type,
      filePath: relativePath,
      originalName: file.name,
      mimeType: file.type,
      sizeBytes,
      uploadedById: guard.session.userId,
    },
    select: { id: true },
  });

  return NextResponse.json({ id: doc.id }, { status: 201 });
}
