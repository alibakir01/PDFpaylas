/* Kullanıcı panelinde sol profil barı: fotoğraf, ad soyad, e-posta ve
   admin tarafından eklenen web sitesi bağlantısı — alt alta. */
export default function ProfileSidebar({
  name,
  email,
  loginId,
  website,
  hasAvatar,
}: {
  name: string | null;
  email: string;
  loginId: string | null;
  website: string | null;
  hasAvatar: boolean;
}) {
  const initial = (name || email).trim().charAt(0).toUpperCase() || "?";
  // website'i kısa/temiz göstermek için protokolü ve sondaki / işaretini at
  const websiteLabel = website
    ? website.replace(/^https?:\/\//i, "").replace(/\/$/, "")
    : null;

  return (
    <aside className="w-full shrink-0 md:w-64">
      <div className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
        {/* Fotoğraf */}
        {hasAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/api/me/avatar"
            alt={name || email}
            className="mx-auto h-24 w-24 rounded-full object-cover ring-2 ring-gray-100 dark:ring-neutral-800"
          />
        ) : (
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 text-2xl font-semibold text-gray-500 dark:bg-neutral-800 dark:text-neutral-300">
            {initial}
          </div>
        )}

        {/* Ad soyad, e-posta, link — alt alta */}
        <div className="mt-4 space-y-1">
          <p className="font-semibold text-gray-900 dark:text-neutral-100">
            {name || "—"}
          </p>
          <p className="break-all text-sm text-gray-500 dark:text-neutral-400">
            {email}
          </p>
          {loginId && (
            <p className="text-sm text-gray-500 dark:text-neutral-400">
              ID: <span className="font-mono font-medium text-gray-700 dark:text-neutral-200">{loginId}</span>
            </p>
          )}
          {website && (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="block break-all text-sm font-medium text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
            >
              {websiteLabel}
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}
