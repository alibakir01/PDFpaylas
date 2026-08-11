import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TopBar from "@/components/TopBar";
import PanelGrid from "./PanelGrid";
import ProfileSidebar from "./ProfileSidebar";

export const dynamic = "force-dynamic";

export default async function PanelPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const profile = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { name: true, email: true, loginId: true, website: true, avatarPath: true },
  });

  const shares = await prisma.share.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    select: {
      document: {
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          textContent: true,
        },
      },
    },
  });

  const docs = shares.map((s) => ({
    id: s.document.id,
    title: s.document.title,
    description: s.document.description,
    type: s.document.type,
    // TEXT için kısa önizleme; diğerlerinde içerik gönderilmez
    textPreview:
      s.document.type === "TEXT" && s.document.textContent
        ? s.document.textContent.slice(0, 300)
        : null,
  }));

  return (
    <div className="min-h-screen">
      <TopBar title="Dokümanlarım" userLabel={session.name || session.email} />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row">
        <ProfileSidebar
          name={profile?.name ?? session.name}
          email={profile?.email ?? session.email}
          loginId={profile?.loginId ?? null}
          website={profile?.website ?? null}
          hasAvatar={Boolean(profile?.avatarPath)}
        />
        <main className="min-w-0 flex-1">
          {docs.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
              <p className="text-gray-500 dark:text-neutral-400">
                Henüz seninle paylaşılmış bir doküman yok.
              </p>
            </div>
          ) : (
            <PanelGrid docs={docs} />
          )}
        </main>
      </div>
    </div>
  );
}
