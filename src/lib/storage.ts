import path from "node:path";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";

// Yüklenen dosyaların tutulduğu kök klasör (proje köküne göre).
export function storageRoot(): string {
  const dir = process.env.STORAGE_DIR || "storage";
  return path.isAbsolute(dir) ? dir : path.join(process.cwd(), dir);
}

export async function ensureStorage(): Promise<string> {
  const root = storageRoot();
  await fs.mkdir(root, { recursive: true });
  return root;
}

// Bir Blob/File'ı diske kaydeder, kaydedilen (kök'e göre) göreli yolu döndürür.
export async function saveUploadedFile(
  file: File,
): Promise<{ relativePath: string; sizeBytes: number }> {
  const root = await ensureStorage();
  const ext = path.extname(file.name) || "";
  const safeExt = ext.replace(/[^.\w]/g, "").slice(0, 12);
  const fileName = `${randomUUID()}${safeExt}`;
  const abs = path.join(root, fileName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(abs, buffer);

  return { relativePath: fileName, sizeBytes: buffer.length };
}

// Göreli yolu, storage kökü içinde kalacak şekilde mutlak yola çevirir (path traversal koruması).
export function resolveStoredFile(relativePath: string): string {
  const root = storageRoot();
  const abs = path.resolve(root, relativePath);
  if (abs !== root && !abs.startsWith(root + path.sep)) {
    throw new Error("Geçersiz dosya yolu");
  }
  return abs;
}

export async function deleteStoredFile(relativePath: string): Promise<void> {
  try {
    const abs = resolveStoredFile(relativePath);
    await fs.unlink(abs);
  } catch {
    // dosya zaten yoksa sessiz geç
  }
}
