"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// PDF.js worker'ı public/ içinden yüklenir (scripts/copy-pdf-worker.mjs kopyalar).
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

// Sabit — her render'da yeniden oluşmasın (gereksiz yeniden yüklemeyi önler).
const PDF_OPTIONS = {
  cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/cmaps/`,
  standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/standard_fonts/`,
};

// HTML kaçışı — metin katmanına ham HTML enjekte etmeden önce güvenlik için.
function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;",
  );
}

export default function PdfViewer({ id }: { id: number }) {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [error, setError] = useState<string | null>(null);
  const [pageInput, setPageInput] = useState("1");

  // --- Arama durumu ---
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [matchPages, setMatchPages] = useState<number[]>([]); // eşleşme içeren sayfalar
  const [totalMatches, setTotalMatches] = useState(0);
  const [activeMatch, setActiveMatch] = useState(0); // matchPages içindeki indeks

  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const pageTextsRef = useRef<string[] | null>(null); // sayfa metinleri önbelleği

  // file'ı sabit string tut (her render'da yeniden yükleme olmasın)
  const file = useMemo(() => `/api/files/${id}`, [id]);

  function goTo(n: number) {
    const clamped = Math.min(Math.max(1, n), numPages || 1);
    setPageNumber(clamped);
    setPageInput(String(clamped));
  }

  function clearSearch() {
    setQuery("");
    setMatchPages([]);
    setTotalMatches(0);
    setActiveMatch(0);
  }

  // Tüm sayfalardan metni (bir kez) çıkarıp önbelleğe alır.
  async function ensurePageTexts(pdf: PDFDocumentProxy): Promise<string[]> {
    if (pageTextsRef.current) return pageTextsRef.current;
    const texts: string[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const str = tc.items
        .map((it) => ("str" in it ? it.str : ""))
        .join(" ");
      texts.push(str);
    }
    pageTextsRef.current = texts;
    return texts;
  }

  async function runSearch(q: string) {
    const term = q.trim();
    const pdf = pdfRef.current;
    if (!pdf || !term) {
      setMatchPages([]);
      setTotalMatches(0);
      return;
    }
    setSearching(true);
    try {
      const texts = await ensurePageTexts(pdf);
      const ql = term.toLowerCase();
      const pages: number[] = [];
      let count = 0;
      texts.forEach((t, i) => {
        const lower = t.toLowerCase();
        let idx = lower.indexOf(ql);
        let c = 0;
        while (idx !== -1) {
          c += 1;
          idx = lower.indexOf(ql, idx + ql.length);
        }
        if (c > 0) {
          pages.push(i + 1);
          count += c;
        }
      });
      setMatchPages(pages);
      setTotalMatches(count);
      setActiveMatch(0);
      if (pages.length > 0) goTo(pages[0]!);
    } finally {
      setSearching(false);
    }
  }

  function stepMatch(dir: 1 | -1) {
    if (matchPages.length === 0) return;
    const next = (activeMatch + dir + matchPages.length) % matchPages.length;
    setActiveMatch(next);
    goTo(matchPages[next]!);
  }

  // Metin katmanında eşleşmeleri <mark> ile vurgular (yalnızca arama aktifken).
  const highlightRenderer = useCallback(
    ({ str }: { str: string }) => {
      const term = query.trim().toLowerCase();
      if (!term) return escapeHtml(str);
      const lower = str.toLowerCase();
      let out = "";
      let i = 0;
      let idx = lower.indexOf(term, i);
      while (idx !== -1) {
        out += escapeHtml(str.slice(i, idx));
        out += `<mark class="doc-hl">${escapeHtml(str.slice(idx, idx + term.length))}</mark>`;
        i = idx + term.length;
        idx = lower.indexOf(term, i);
      }
      out += escapeHtml(str.slice(i));
      return out;
    },
    [query],
  );

  const hasQuery = query.trim().length > 0;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
      {/* Araç çubuğu */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => goTo(pageNumber - 1)}
            disabled={pageNumber <= 1}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-40"
          >
            ‹ Önceki
          </button>
          <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-neutral-300">
            <input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") goTo(Number(pageInput) || 1);
              }}
              onBlur={() => goTo(Number(pageInput) || 1)}
              className="w-14 rounded-md border border-gray-300 px-2 py-1 text-center"
            />
            <span>/ {numPages || "…"}</span>
          </div>
          <button
            onClick={() => goTo(pageNumber + 1)}
            disabled={numPages > 0 && pageNumber >= numPages}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-40"
          >
            Sonraki ›
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale((s) => Math.max(0.5, +(s - 0.2).toFixed(2)))}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            −
          </button>
          <span className="w-12 text-center text-sm text-gray-600 dark:text-neutral-300">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(3, +(s + 0.2).toFixed(2)))}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            +
          </button>
        </div>
      </div>

      {/* Arama çubuğu */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (matchPages.length > 0 && !e.shiftKey) stepMatch(1);
              else if (matchPages.length > 0 && e.shiftKey) stepMatch(-1);
              else runSearch(query);
            }
            if (e.key === "Escape") clearSearch();
          }}
          placeholder="PDF'te ara…"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm outline-none focus:border-gray-900 dark:border-neutral-700"
        />
        <button
          onClick={() => runSearch(query)}
          disabled={!hasQuery || searching}
          className="rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {searching ? "Aranıyor…" : "Ara"}
        </button>
        <span className="text-sm text-gray-500 dark:text-neutral-400">
          {hasQuery && !searching
            ? totalMatches > 0
              ? `${totalMatches} eşleşme · sayfa ${matchPages[activeMatch]} (${activeMatch + 1}/${matchPages.length})`
              : matchPages.length === 0 && pageTextsRef.current
                ? "eşleşme yok"
                : ""
            : ""}
        </span>
        <button
          onClick={() => stepMatch(-1)}
          disabled={matchPages.length === 0}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          title="Önceki eşleşen sayfa (Shift+Enter)"
        >
          ‹
        </button>
        <button
          onClick={() => stepMatch(1)}
          disabled={matchPages.length === 0}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          title="Sonraki eşleşen sayfa (Enter)"
        >
          ›
        </button>
        {hasQuery && (
          <button
            onClick={clearSearch}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Aramayı temizle"
          >
            Temizle
          </button>
        )}
      </div>

      {error && (
        <p className="py-8 text-center text-sm text-red-600">
          PDF yüklenemedi: {error}
        </p>
      )}

      {/* PDF alanı */}
      <div className="flex max-h-[80vh] justify-center overflow-auto bg-gray-100 p-4 dark:bg-neutral-800">
        <Document
          file={file}
          options={PDF_OPTIONS}
          onLoadSuccess={(pdf) => {
            setNumPages(pdf.numPages);
            pdfRef.current = pdf;
            pageTextsRef.current = null; // yeni belge → önbelleği sıfırla
            setError(null);
          }}
          onLoadError={(e) => setError(e.message)}
          loading={<p className="py-8 text-sm text-gray-500">PDF yükleniyor…</p>}
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            renderTextLayer
            renderAnnotationLayer
            customTextRenderer={hasQuery ? highlightRenderer : undefined}
            loading={<p className="py-8 text-sm text-gray-500">Sayfa yükleniyor…</p>}
          />
        </Document>
      </div>
    </div>
  );
}
