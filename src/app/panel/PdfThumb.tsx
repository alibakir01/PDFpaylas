"use client";

import { Document, Page, pdfjs } from "react-pdf";

// Worker public/ içinden yüklenir (PdfViewer ile aynı).
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

// Yalnızca ilk sayfayı küçük görsel olarak render eder (metin/annotasyon katmanı yok → hızlı).
export default function PdfThumb({ id, width }: { id: number; width: number }) {
  return (
    <Document
      file={`/api/files/${id}`}
      loading={<div className="h-full w-full animate-pulse bg-gray-100" />}
      error={<div className="p-4 text-xs text-gray-400">Önizleme yok</div>}
    >
      <Page
        pageNumber={1}
        width={width}
        renderTextLayer={false}
        renderAnnotationLayer={false}
        loading={<div className="h-full w-full animate-pulse bg-gray-100" />}
      />
    </Document>
  );
}
