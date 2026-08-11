import LogoutButton from "./LogoutButton";

export default function TopBar({
  title,
  userLabel,
}: {
  title: string;
  userLabel: string;
}) {
  return (
    <header className="border-b border-gray-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-neutral-100">
          {title}
        </h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 dark:text-neutral-400">{userLabel}</span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
