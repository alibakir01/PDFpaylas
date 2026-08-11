import { Suspense } from "react";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-neutral-100">Giriş Yap</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
          Hesabınla giriş yaparak paylaşılan dokümanlara ulaş.
        </p>
        <Suspense fallback={<div className="mt-6 text-sm text-gray-400">Yükleniyor…</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
