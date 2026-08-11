"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type DocType = "PDF" | "IMAGE" | "TEXT";

type Doc = {
  id: number;
  title: string;
  description: string | null;
  type: DocType;
  originalName: string | null;
  sizeBytes: number | null;
  createdAt: string;
  sharedUserIds: number[];
};

type UserRow = {
  id: number;
  email: string;
  loginId: string | null;
  name: string | null;
  website: string | null;
  hasAvatar: boolean;
  createdAt: string;
};

function formatSize(bytes: number | null): string {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

const typeLabel: Record<DocType, string> = {
  PDF: "PDF",
  IMAGE: "Resim",
  TEXT: "Yazı",
};

export default function AdminClient({
  initialDocuments,
  initialUsers,
}: {
  initialDocuments: Doc[];
  initialUsers: UserRow[];
}) {
  const [tab, setTab] = useState<"docs" | "users">("docs");

  return (
    <div>
      <div className="mb-6 flex gap-2">
        <TabButton active={tab === "docs"} onClick={() => setTab("docs")}>
          Dokümanlar ({initialDocuments.length})
        </TabButton>
        <TabButton active={tab === "users"} onClick={() => setTab("users")}>
          Kullanıcılar ({initialUsers.length})
        </TabButton>
      </div>

      {tab === "docs" ? (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <UploadForm />
          <DocumentsList documents={initialDocuments} users={initialUsers} />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <CreateUserForm />
          <UsersList users={initialUsers} />
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-4 py-2 text-sm font-medium ${
        active
          ? "bg-gray-900 text-white dark:bg-white dark:text-neutral-900"
          : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700 dark:hover:bg-neutral-700"
      }`}
    >
      {children}
    </button>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
      {children}
    </div>
  );
}

/* ---------------- Doküman yükleme ---------------- */
function UploadForm() {
  const router = useRouter();
  const [type, setType] = useState<DocType>("PDF");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [textContent, setTextContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("title", title);
      fd.set("description", description);
      fd.set("type", type);
      if (type === "TEXT") {
        fd.set("textContent", textContent);
      } else {
        if (!file) {
          setError("Lütfen bir dosya seçin");
          setBusy(false);
          return;
        }
        fd.set("file", file);
      }
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Yükleme başarısız");
        return;
      }
      setOk("Doküman yüklendi.");
      setTitle("");
      setDescription("");
      setTextContent("");
      setFile(null);
      (document.getElementById("file-input") as HTMLInputElement | null)?.value &&
        ((document.getElementById("file-input") as HTMLInputElement).value = "");
      router.refresh();
    } catch {
      setError("Bağlantı hatası");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-base font-semibold text-gray-900 dark:text-neutral-100">Yeni Doküman</h2>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">Tip</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as DocType)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="PDF">PDF</option>
            <option value="IMAGE">Resim</option>
            <option value="TEXT">Yazı</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Başlık</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Örn. Kullanım Kılavuzu"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Açıklama (opsiyonel)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        {type === "TEXT" ? (
          <div>
            <label className="block text-sm font-medium text-gray-700">Metin</label>
            <textarea
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              required
              rows={6}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Paylaşmak istediğin yazıyı buraya gir…"
            />
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Dosya ({type === "PDF" ? "PDF" : "resim"})
            </label>
            <input
              id="file-input"
              type="file"
              accept={type === "PDF" ? "application/pdf" : "image/*"}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full text-sm"
            />
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        {ok && <p className="text-sm text-green-600">{ok}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {busy ? "Yükleniyor…" : "Yükle"}
        </button>
      </form>
    </Card>
  );
}

/* ---------------- Doküman listesi + paylaşım ---------------- */
function DocumentsList({ documents, users }: { documents: Doc[]; users: UserRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | DocType>("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((d) => {
      if (filter !== "ALL" && d.type !== filter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [documents, query, filter]);

  if (documents.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500 dark:text-neutral-400">
          Henüz doküman yok. Soldan bir tane yükle.
        </p>
      </Card>
    );
  }

  const filters: { key: "ALL" | DocType; label: string }[] = [
    { key: "ALL", label: "Hepsi" },
    { key: "PDF", label: "PDF" },
    { key: "IMAGE", label: "Resim" },
    { key: "TEXT", label: "Yazı" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
        <Card>
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            Aramanla eşleşen doküman yok.
          </p>
        </Card>
      ) : (
        filtered.map((doc) => (
          <DocumentRow
            key={`${doc.id}:${doc.sharedUserIds.join(",")}`}
            doc={doc}
            users={users}
          />
        ))
      )}
    </div>
  );
}

function DocumentRow({ doc, users }: { doc: Doc; users: UserRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>(doc.sharedUserIds);
  const [busy, setBusy] = useState(false);

  function toggle(userId: number) {
    setSelected((prev) =>
      prev.includes(userId) ? prev.filter((x) => x !== userId) : [...prev, userId],
    );
  }

  async function saveShares() {
    setBusy(true);
    try {
      const toAdd = selected.filter((id) => !doc.sharedUserIds.includes(id));
      const toRemove = doc.sharedUserIds.filter((id) => !selected.includes(id));
      if (toAdd.length > 0) {
        await fetch("/api/shares", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentId: doc.id, userIds: toAdd }),
        });
      }
      for (const userId of toRemove) {
        await fetch("/api/shares", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentId: doc.id, userId }),
        });
      }
      setOpen(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(`"${doc.title}" dokümanı silinsin mi? Bu işlem geri alınamaz.`)) return;
    setBusy(true);
    await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-neutral-800 dark:text-neutral-300">
              {typeLabel[doc.type]}
            </span>
            <h3 className="truncate font-medium text-gray-900 dark:text-neutral-100">
              {doc.title}
            </h3>
          </div>
          {doc.description && (
            <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
              {doc.description}
            </p>
          )}
          <p className="mt-1 text-xs text-gray-400 dark:text-neutral-500">
            {doc.originalName ? `${doc.originalName} · ` : ""}
            {formatSize(doc.sizeBytes)} · {doc.sharedUserIds.length} kullanıcıyla paylaşıldı
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/viewer/${doc.id}`}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            Görüntüle
          </Link>
          <button
            onClick={() => setOpen((o) => !o)}
            className="rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Paylaş
          </button>
          <button
            onClick={remove}
            disabled={busy}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            Sil
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-gray-100 pt-4 dark:border-neutral-800">
          {users.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-neutral-400">
              Önce &quot;Kullanıcılar&quot; sekmesinden kullanıcı oluştur.
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm font-medium text-gray-700 dark:text-neutral-300">
                Kimlerle paylaşılsın?
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {users.map((u) => (
                  <label
                    key={u.id}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-neutral-700 dark:text-neutral-200"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(u.id)}
                      onChange={() => toggle(u.id)}
                    />
                    <span className="truncate">
                      {u.name ? `${u.name} · ` : ""}
                      {u.email}
                    </span>
                  </label>
                ))}
              </div>
              <button
                onClick={saveShares}
                disabled={busy}
                className="mt-3 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                {busy ? "Kaydediliyor…" : "Paylaşımı Kaydet"}
              </button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/* ---------------- Kullanıcı oluşturma ---------------- */
function CreateUserForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginId, setLoginId] = useState("");
  const [website, setWebsite] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("name", name);
      fd.set("email", email);
      fd.set("password", password);
      fd.set("loginId", loginId);
      fd.set("website", website);
      if (photo) fd.set("photo", photo);

      const res = await fetch("/api/users", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Oluşturulamadı");
        return;
      }
      setOk(
        data.user?.loginId
          ? `Kullanıcı oluşturuldu. Giriş ID'si: ${data.user.loginId}`
          : "Kullanıcı oluşturuldu.",
      );
      setName("");
      setEmail("");
      setPassword("");
      setLoginId("");
      setWebsite("");
      setPhoto(null);
      const photoInput = document.getElementById("user-photo-input") as HTMLInputElement | null;
      if (photoInput) photoInput.value = "";
      router.refresh();
    } catch {
      setError("Bağlantı hatası");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-base font-semibold text-gray-900 dark:text-neutral-100">Yeni Kullanıcı</h2>
      <p className="mt-1 text-xs text-gray-500 dark:text-neutral-400">
        Kullanıcılar e-posta ya da bu ID ve şifreyle giriş yapar.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">İsim</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">E-posta</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Kullanıcı ID (10 haneli)
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={loginId}
            onChange={(e) => setLoginId(e.target.value.replace(/\D/g, "").slice(0, 10))}
            required
            pattern="\d{10}"
            title="10 haneli bir sayı girin"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Örn. 1234567890"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Şifre</label>
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="En az 8 karakter, harf ve rakam içermeli"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Web sitesi (opsiyonel)
          </label>
          <input
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="ornek.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Profil fotoğrafı (opsiyonel)
          </label>
          <input
            id="user-photo-input"
            type="file"
            accept="image/*"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="mt-1 w-full text-sm"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {ok && <p className="text-sm text-green-600">{ok}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {busy ? "Oluşturuluyor…" : "Kullanıcı Oluştur"}
        </button>
      </form>
    </Card>
  );
}

function UsersList({ users }: { users: UserRow[] }) {
  if (users.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500 dark:text-neutral-400">Henüz kullanıcı yok.</p>
      </Card>
    );
  }
  return (
    <Card>
      <h2 className="mb-3 text-base font-semibold text-gray-900 dark:text-neutral-100">
        Kullanıcılar
      </h2>
      <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
        {users.map((u) => (
          <UserRowItem key={`${u.id}:${u.name}:${u.website}:${u.hasAvatar}`} user={u} />
        ))}
      </ul>
    </Card>
  );
}

function UserRowItem({ user }: { user: UserRow }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (
      !confirm(
        `"${user.name || user.email}" kullanıcısı silinsin mi?\nBu kullanıcıyla yapılan paylaşımlar da kaldırılır. Bu işlem geri alınamaz.`,
      )
    )
      return;
    setBusy(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Silinemedi");
        return;
      }
      router.refresh();
    } catch {
      alert("Bağlantı hatası");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {user.hasAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/users/${user.id}/avatar`}
              alt={user.name || user.email}
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-gray-200 dark:ring-neutral-700"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-500 dark:bg-neutral-800 dark:text-neutral-300">
              {(user.name || user.email).trim().charAt(0).toUpperCase() || "?"}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-900 dark:text-neutral-100">
              {user.name || "—"}
            </p>
            <p className="truncate text-xs text-gray-500 dark:text-neutral-400">{user.email}</p>
            {user.loginId && (
              <p className="truncate text-xs font-medium text-gray-400 dark:text-neutral-500">
                ID: {user.loginId}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setEditing((e) => !e)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            {editing ? "Kapat" : "Düzenle"}
          </button>
          <button
            onClick={remove}
            disabled={busy}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-900/50 dark:bg-neutral-800 dark:hover:bg-red-950/40"
          >
            Sil
          </button>
        </div>
      </div>

      {editing && (
        <EditUserForm user={user} onDone={() => setEditing(false)} />
      )}
    </li>
  );
}

function EditUserForm({ user, onDone }: { user: UserRow; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [loginId, setLoginId] = useState(user.loginId ?? "");
  const [website, setWebsite] = useState(user.website ?? "");
  const [password, setPassword] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("name", name);
      fd.set("loginId", loginId);
      fd.set("website", website);
      fd.set("password", password); // boşsa değişmez
      if (photo) fd.set("photo", photo);
      if (removePhoto) fd.set("removePhoto", "1");

      const res = await fetch(`/api/users/${user.id}`, { method: "PATCH", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Güncellenemedi");
        return;
      }
      setOk("Kaydedildi.");
      setPassword("");
      setPhoto(null);
      setRemovePhoto(false);
      router.refresh();
      setTimeout(onDone, 600);
    } catch {
      setError("Bağlantı hatası");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-neutral-800 dark:bg-neutral-800/40"
    >
      <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-neutral-400">
          Kullanıcı ID (10 haneli)
        </label>
        <input
          type="text"
          inputMode="numeric"
          value={loginId}
          onChange={(e) => setLoginId(e.target.value.replace(/\D/g, "").slice(0, 10))}
          required
          pattern="\d{10}"
          title="10 haneli bir sayı girin"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
          placeholder="Örn. 1234567890"
        />
        <p className="mt-1 text-[11px] text-gray-400 dark:text-neutral-500">
          Kullanıcı e-posta ya da bu ID ile giriş yapabilir.
        </p>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-neutral-400">İsim</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-neutral-400">
          Web sitesi
        </label>
        <input
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="ornek.com (boş bırakırsan kaldırılır)"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-neutral-400">
          Yeni şifre
        </label>
        <input
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Değiştirmek istemiyorsan boş bırak"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 dark:text-neutral-400">
          Profil fotoğrafı {user.hasAvatar ? "(değiştir)" : "(ekle)"}
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            setPhoto(e.target.files?.[0] ?? null);
            if (e.target.files?.[0]) setRemovePhoto(false);
          }}
          className="mt-1 w-full text-sm"
        />
        {user.hasAvatar && (
          <label className="mt-2 flex items-center gap-2 text-xs text-gray-600 dark:text-neutral-400">
            <input
              type="checkbox"
              checked={removePhoto}
              onChange={(e) => {
                setRemovePhoto(e.target.checked);
                if (e.target.checked) setPhoto(null);
              }}
            />
            Mevcut fotoğrafı kaldır
          </label>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {ok && <p className="text-sm text-green-600">{ok}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {busy ? "Kaydediliyor…" : "Kaydet"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
        >
          Vazgeç
        </button>
      </div>
    </form>
  );
}
