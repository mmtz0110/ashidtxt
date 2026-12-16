"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ onSignOut }: { onSignOut?: () => void }) {
  const router = useRouter();

  async function signOut() {
    onSignOut?.();
    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Belum berhasil keluar. Coba lagi.");
      return;
    }

    router.refresh();
  }

  return (
    <button
      aria-label="Keluar"
      className="grid size-11 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
      onClick={signOut}
      title="Keluar"
      type="button"
    >
      <LogOut aria-hidden="true" size={18} />
    </button>
  );
}
