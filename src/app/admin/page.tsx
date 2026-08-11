import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TopBar from "@/components/TopBar";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/panel");

  const [documents, users] = await Promise.all([
    prisma.document.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        originalName: true,
        sizeBytes: true,
        createdAt: true,
        shares: { select: { userId: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        loginId: true,
        name: true,
        website: true,
        avatarPath: true,
        createdAt: true,
      },
    }),
  ]);

  const docs = documents.map((d) => ({
    id: d.id,
    title: d.title,
    description: d.description,
    type: d.type,
    originalName: d.originalName,
    sizeBytes: d.sizeBytes,
    createdAt: d.createdAt.toISOString(),
    sharedUserIds: d.shares.map((s) => s.userId),
  }));

  const userList = users.map((u) => ({
    id: u.id,
    email: u.email,
    loginId: u.loginId,
    name: u.name,
    website: u.website,
    hasAvatar: Boolean(u.avatarPath),
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <div className="min-h-screen">
      <TopBar title="Yönetici Paneli" userLabel={session.name || session.email} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <AdminClient initialDocuments={docs} initialUsers={userList} />
      </main>
    </div>
  );
}
