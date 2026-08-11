// pdfjs-dist worker dosyasını public/ altına kopyalar.
// react-pdf ile birebir aynı sürümün worker'ı gerekir.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
const destDir = join(root, "public");
const dest = join(destDir, "pdf.worker.min.mjs");

try {
  mkdirSync(destDir, { recursive: true });
  copyFileSync(src, dest);
  console.log("✔ pdf.worker.min.mjs public/ altına kopyalandı");
} catch (e) {
  console.warn("PDF worker kopyalanamadı:", e.message);
}
