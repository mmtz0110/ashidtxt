import { redirect } from "next/navigation";
import { EmailAuthForm } from "@/components/EmailAuthForm";
import { safeRedirectPath } from "@/lib/access";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const nextPath = safeRedirectPath(next);
  const viewer = await getViewer();
  if (viewer) redirect(nextPath);

  return (
    <main
      className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-[640px] items-center justify-center px-4 py-12"
      id="main-content"
    >
      <section className="w-full max-w-sm">
        <p className="text-sm font-semibold text-[var(--accent)]">ashidtxt</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight">
          Masuk untuk ikut berbincang.
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          Masuk atau buat akun dengan alamat email.
        </p>
        {error ? (
          <p
            aria-live="polite"
            className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
            role="alert"
          >
            Autentikasi belum berhasil. Periksa email dan kata sandi, lalu coba lagi.
          </p>
        ) : null}
        <EmailAuthForm nextPath={nextPath} />
      </section>
    </main>
  );
}
