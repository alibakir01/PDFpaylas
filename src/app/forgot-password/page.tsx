import Link from "next/link";
import ForgotForm from "./ForgotForm";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200 dark:bg-neutral-900 dark:ring-neutral-800">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-neutral-100">Şifremi Unuttum</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-neutral-400">
          E-postanı gir; şifre yenileme bağlantısını gönderelim.
        </p>
        <ForgotForm />
        <p className="mt-4 text-center text-sm text-gray-500 dark:text-neutral-400">
          <Link href="/login" className="font-medium text-gray-900 underline dark:text-neutral-100">
            Girişe dön
          </Link>
        </p>
      </div>
    </main>
  );
}
