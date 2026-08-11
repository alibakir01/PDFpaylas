import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/guards";
import { resolveStoredFile } from "@/lib/storage";

const EXT_BY_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

// Başlıktan güvenli bir dosya adı üretir.
function safeName(title: string, ext: string) {
  const base = title.replace(/[\\/:*?"<>|]+/g, "_").trim() || "dosya";
  return base.endsWith(ext) ? base : base + ext;
}

function disposition(mode: "inline" | "attachment", name: string) {
  return `${mode}; filename*=UTF-8''${encodeURIComponent(name)}`;
}

// Dosyayı yetki kontrolüyle ve Range (parça) desteğiyle akıtır.
// ?download=1 → tarayıcıda açmak yerine indirir. TEXT tipi .txt olarak iner.
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await requireSession();
  if ("error" in guard) return guard.error;
  const { id } = await params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  const download = new URL(req.url).searchParams.get("download") === "1";

  const doc = await prisma.document.findUnique({
    where: { id: docId },
    select: {
      title: true,
      type: true,
      filePath: true,
      mimeType: true,
      originalName: true,
      textContent: true,
      shares: { select: { userId: true } },
    },
  });
  if (!doc) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });

  // Yetki: admin ya da kendisiyle paylaşılmış kullanıcı
  const isAdmin = guard.session.role === "ADMIN";
  const isShared = doc.shares.some((s) => s.userId === guard.session.userId);
  if (!isAdmin && !isShared) {
    return NextResponse.json({ error: "Erişim yok" }, { status: 403 });
  }

  // TEXT tipi: içeriği .txt olarak indir
  if (doc.type === "TEXT") {
    const name = safeName(doc.title, ".txt");
    return new NextResponse(doc.textContent ?? "", {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": disposition("attachment", name),
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (!doc.filePath) {
    return NextResponse.json({ error: "Bu doküman bir dosya içermiyor" }, { status: 400 });
  }

  const absPath = resolveStoredFile(doc.filePath);
  let fileStat;
  try {
    fileStat = await stat(absPath);
  } catch {
    return NextResponse.json({ error: "Dosya diskte bulunamadı" }, { status: 404 });
  }

  const size = fileStat.size;
  const contentType = doc.mimeType || "application/octet-stream";
  const range = req.headers.get("range");

  // İndirme adı: başlık + uygun uzantı
  const ext =
    path.extname(doc.originalName || "") || EXT_BY_MIME[contentType] || "";
  const dlName = safeName(doc.title, ext);

  const baseHeaders: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Content-Disposition": disposition(
      download ? "attachment" : "inline",
      download ? dlName : doc.originalName || dlName,
    ),
    "Cache-Control": "private, no-store",
  };

  // Range isteği: sadece istenen parçayı gönder (206)
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match) {
      let start = match[1] ? parseInt(match[1], 10) : 0;
      let end = match[2] ? parseInt(match[2], 10) : size - 1;
      if (Number.isNaN(start)) start = 0;
      if (Number.isNaN(end) || end >= size) end = size - 1;

      if (start > end || start >= size) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}` },
        });
      }

      const chunkSize = end - start + 1;
      const nodeStream = createReadStream(absPath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream;
      return new NextResponse(webStream, {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": String(chunkSize),
        },
      });
    }
  }

  // Range yoksa tüm dosyayı akıt
  const nodeStream = createReadStream(absPath);
  const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream;
  return new NextResponse(webStream, {
    status: 200,
    headers: { ...baseHeaders, "Content-Length": String(size) },
  });
}
