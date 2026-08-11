"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";

const PdfThumb = dynamic(() => import("./PdfThumb"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-gray-100" />,
});

type DocType = "PDF" | "IMAGE" | "TEXT";

type Doc = {
  id: number;
  title: string;
  description: string | null;
  type: DocType;
  textPreview: string | null;
};

const typeLabel: Record<DocType, string> = { PDF: "PDF", IMAGE: "Resim", TEXT: "Yazı" };

// PDF önizlemesini, kartın genişliğini ölçüp o genişlikte render eder.
function PdfThumbBox({ id }: { id: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(Math.round(w));
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className="w-full">
      {width > 0 && <PdfThumb id={id} width={width} />}
    </div>
  );
}

function Thumb({ doc }: { doc: Doc }) {
  if (doc.type === "IMAGE") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/files/${doc.id}`}
        alt={doc.title}
        className="h-full w-full object-cover"
      />
    );
  }
  if (doc.type === "TEXT") {
    return (
      <div className="relative h-full w-full overflow-hidden bg-white p-4 dark:bg-neutral-900">
        <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-gray-600 dark:text-neutral-300">
          {doc.textPreview}
        </p>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent dark:from-neutral-900" />
      </div>
    );
  }
  return <PdfThumbBox id={doc.id} />;
}

export default function PanelGrid({ docs }: { docs: Doc[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | DocType>("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      if (filter !== "ALL" && d.type !== filter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [docs, query, filter]);

  const filters: { key: "ALL" | DocType; label: string }[] = [
    { key: "ALL", label: "Hepsi" },
    { key: "PDF", label: "PDF" },
    { key: "IMAGE", label: "Resim" },
    { key: "TEXT", label: "Yazı" },
  ];

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ara: başlık veya açıklama…"
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-900 sm:max-w-xs"
        />
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                filter === f.key
                  ? "bg-gray-900 text-white dark:bg-white dark:text-neutral-900"
                  : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700 dark:hover:bg-neutral-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:text-neutral-400 dark:ring-neutral-800">
          Aramanla eşleşen doküman yok.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
        <Link
          key={doc.id}
          href={`/viewer/${doc.id}`}
          className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 transition hover:ring-gray-900 dark:bg-neutral-900 dark:ring-neutral-800 dark:hover:ring-neutral-100"
        >
          <div className="flex h-44 items-start justify-center overflow-hidden border-b border-gray-100 bg-gray-100 dark:border-neutral-800 dark:bg-neutral-800">
            <Thumb doc={doc} />
          </div>
          <div className="p-4">
            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
              {typeLabel[doc.type]}
            </span>
            <h3 className="mt-2 font-medium text-gray-900 dark:text-neutral-100">{doc.title}</h3>
            {doc.description && (
              <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-neutral-400">
                {doc.description}
              </p>
            )}
          </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
