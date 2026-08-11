import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";
import DocViewer from "./DocViewer";

export const dynamic = "force-dynamic";

export default async function ViewerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) notFound();

  const doc = await prisma.document.findUnique({
    where: { id: docId },
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      mimeType: true,
      textContent: true,
      shares: { select: { userId: true } },
    },
  });
  if (!doc) notFound();

  const isAdmin = session.role === "ADMIN";
  const isShared = doc.shares.some((s) => s.userId === session.userId);
  if (!isAdmin && !isShared) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
          <p className="text-gray-700 dark:text-neutral-300">Bu dokümana erişim yetkin yok.</p>
          <Link href="/" className="mt-3 inline-block text-sm text-blue-600 underline">
            Geri dön
          </Link>
        </div>
      </main>
    );
  }

  const backHref = isAdmin ? "/admin" : "/panel";

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={backHref}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              ← Geri
            </Link>
            <h1 className="truncate text-lg font-semibold text-gray-900 dark:text-neutral-100">
              {doc.title}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <a
              href={`/api/files/${doc.id}?download=1`}
              download
              className="rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              İndir
            </a>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {doc.description && (
          <p className="mb-4 text-sm text-gray-500 dark:text-neutral-400">
            {doc.description}
          </p>
        )}
        <DocViewer
          id={doc.id}
          type={doc.type}
          title={doc.title}
          textContent={doc.textContent}
        />
      </main>
    </div>
  );
}
