"use client";

import dynamic from "next/dynamic";
import TextViewer from "./TextViewer";

// react-pdf yalnızca tarayıcıda çalışır — SSR kapalı yükleniyor.
const PdfViewer = dynamic(() => import("./PdfViewer"), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">PDF görüntüleyici yükleniyor…</p>,
});

type DocType = "PDF" | "IMAGE" | "TEXT";

export default function DocViewer({
  id,
  type,
  title,
  textContent,
}: {
  id: number;
  type: DocType;
  title: string;
  textContent: string | null;
}) {
  if (type === "TEXT") {
    return <TextViewer textContent={textContent ?? ""} />;
  }

  if (type === "IMAGE") {
    return (
      <div className="flex justify-center rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/files/${id}`}
          alt={title}
          className="max-h-[80vh] w-auto max-w-full rounded-lg"
        />
      </div>
    );
  }

  return <PdfViewer id={id} />;
}
