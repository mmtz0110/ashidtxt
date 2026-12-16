"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function GoogleLoginButton({ nextPath }: { nextPath: string }) {
  const [pending, setPending] = useState(false);

  async function signIn() {
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung. Isi konfigurasi lingkungan aplikasi.");
      return;
    }

    setPending(true);
    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", nextPath);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl.toString() },
    });

    if (error) {
      setPending(false);
      toast.error("Belum bisa membuka login Google. Coba lagi.");
    }
  }

  return (
    <button
      className="mt-7 flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 text-sm font-semibold transition-colors hover:bg-black/[0.03] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-white/[0.05]"
      disabled={pending}
      onClick={signIn}
      type="button"
    >
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center rounded-full border border-[var(--line)] font-serif font-bold text-[var(--accent)]"
      >
        G
      </span>
      {pending ? "Membuka Google..." : "Lanjutkan dengan Google"}
    </button>
  );
}