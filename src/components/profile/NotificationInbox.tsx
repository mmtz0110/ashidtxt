"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Notification } from "@/lib/types";

export function NotificationInbox({
  notifications,
}: {
  notifications: Notification[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const unread = notifications.some((notification) => !notification.read_at);

  async function markAllRead() {
    const supabase = createClient();
    if (!supabase) return;
    setPending(true);
    const { error } = await supabase.rpc("mark_own_notifications_read");
    setPending(false);
    if (error) {
      toast.error("Notifikasi belum bisa diperbarui.");
      return;
    }
    router.refresh();
  }

  return (
    <section aria-label="Notifikasi akun" className="mt-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold">Aktivitas akun</h2>
        {unread ? (
          <button className="min-h-10 rounded-full px-3 text-xs font-semibold text-[var(--accent)] hover:bg-black/[0.04] disabled:opacity-60 dark:hover:bg-white/[0.05]" disabled={pending} onClick={() => void markAllRead()} type="button">
            {pending ? "Menyimpan..." : "Tandai semua dibaca"}
          </button>
        ) : null}
      </div>
      {notifications.length ? (
        <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)]">
          {notifications.map((notification) => (
            <li className={`px-4 py-4 ${notification.read_at ? "" : "bg-[var(--accent-soft)]/40"}`} key={notification.id}>
              <p className="text-sm font-semibold">{notification.title}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--muted)]">{notification.body}</p>
              <time className="mt-2 block text-xs text-[var(--muted)]" dateTime={notification.created_at}>
                {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.created_at))}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-[var(--line)] px-4 py-8 text-center text-sm text-[var(--muted)]">Belum ada notifikasi.</p>
      )}
    </section>
  );
}
