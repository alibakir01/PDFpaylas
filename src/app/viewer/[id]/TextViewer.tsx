"use client";

import { useEffect, useMemo, useRef, useState } from "react";

// Metni sorguya göre parçalara böler: her parça eşleşme mi değil mi işaretlenir.
type Segment = { text: string; match: boolean };

function splitByQuery(text: string, query: string): Segment[] {
  if (!query) return [{ text, match: false }];
  const q = query.toLowerCase();
  const lower = text.toLowerCase();
  const segments: Segment[] = [];
  let i = 0;
  let idx = lower.indexOf(q, i);
  while (idx !== -1) {
    if (idx > i) segments.push({ text: text.slice(i, idx), match: false });
    segments.push({ text: text.slice(idx, idx + q.length), match: true });
    i = idx + q.length;
    idx = lower.indexOf(q, i);
  }
  if (i < text.length) segments.push({ text: text.slice(i), match: false });
  return segments;
}

export default function TextViewer({ textContent }: { textContent: string }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0); // kaçıncı eşleşme aktif
  const containerRef = useRef<HTMLDivElement>(null);

  const segments = useMemo(() => splitByQuery(textContent, query), [textContent, query]);
  const total = useMemo(() => segments.filter((s) => s.match).length, [segments]);

  // Sorgu değişince aktif eşleşmeyi başa al
  useEffect(() => {
    setActive(0);
  }, [query]);

  // Aktif eşleşmeyi görünür alana kaydır
  useEffect(() => {
    if (total === 0) return;
    const el = containerRef.current?.querySelector<HTMLElement>(`[data-match="${active}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [active, total, query]);

  function step(dir: 1 | -1) {
    if (total === 0) return;
    setActive((a) => (a + dir + total) % total);
  }

  // Eşleşmelere sırayla index ver (aktif olanı ayrı renklendirmek için)
  let matchIndex = -1;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
      {/* Arama çubuğu */}
      <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3 dark:border-neutral-800">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") step(e.shiftKey ? -1 : 1);
          }}
          placeholder="Yazıda ara…"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm outline-none focus:border-gray-900 dark:border-neutral-700"
        />
        <span className="text-sm text-gray-500 dark:text-neutral-400">
          {query ? (total > 0 ? `${active + 1} / ${total}` : "eşleşme yok") : ""}
        </span>
        <button
          onClick={() => step(-1)}
          disabled={total === 0}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          title="Önceki eşleşme (Shift+Enter)"
        >
          ‹
        </button>
        <button
          onClick={() => step(1)}
          disabled={total === 0}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          title="Sonraki eşleşme (Enter)"
        >
          ›
        </button>
      </div>

      {/* Metin */}
      <div ref={containerRef} className="max-h-[75vh] overflow-auto">
        <pre className="whitespace-pre-wrap break-words font-sans text-sm text-gray-800 dark:text-neutral-200">
          {segments.map((seg, i) => {
            if (!seg.match) return <span key={i}>{seg.text}</span>;
            matchIndex += 1;
            const isActive = matchIndex === active;
            return (
              <mark
                key={i}
                data-match={matchIndex}
                className={isActive ? "doc-hl doc-hl-active" : "doc-hl"}
              >
                {seg.text}
              </mark>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
