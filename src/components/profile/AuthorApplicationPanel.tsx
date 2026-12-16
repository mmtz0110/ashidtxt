"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { AuthorApplication } from "@/lib/types";

export function AuthorApplicationPanel({
  userId,
  application,
}: {
  userId: string;
  application: AuthorApplication | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    setPending(true);
    const { error } = await supabase.from("author_applications").insert({
      user_id: userId,
      message: message.trim(),
    });
    setPending(false);
    if (error) {
      toast.error("Permintaan belum terkirim. Mungkin masih ada permintaan yang menunggu.");
      return;
    }

    toast.success("Permintaan Author dikirim ke admin.");
    setOpen(false);
    router.refresh();
  }

  if (application) {
    return (
      <p className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
        Permintaan Author sedang menunggu keputusan admin.
      </p>
    );
  }

  return (
    <>
      <button className="min-h-11 rounded-full border border-[var(--line)] px-4 text-sm font-semibold transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]" onClick={() => setOpen(true)} type="button">
        Daftar sebagai Author
      </button>
      <dialog
        aria-labelledby="author-application-title"
        className="m-auto w-[min(30rem,calc(100%-2rem))] rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-xl backdrop:bg-black/50"
        onClose={() => setOpen(false)}
        ref={dialogRef}
      >
        <form className="space-y-4 p-5" onSubmit={submit}>
          <div>
            <h2 className="font-serif text-2xl font-semibold" id="author-application-title">Daftar sebagai Author</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Ceritakan singkat tulisan seperti apa yang ingin kamu bagikan. Permintaan ini akan masuk ke notifikasi admin.</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="author-application-message">Pesan untuk admin <span className="text-[var(--muted)]">(opsional)</span></label>
            <textarea className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--page)] p-3 text-sm leading-6" id="author-application-message" maxLength={500} onChange={(event) => setMessage(event.target.value)} rows={4} value={message} />
            <p className="mt-1 text-right text-xs text-[var(--muted)]">{message.length}/500</p>
          </div>
          <div className="flex justify-end gap-2">
            <button className="min-h-11 rounded-full px-4 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setOpen(false)} type="button">Batal</button>
            <button className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] disabled:opacity-60" disabled={pending} type="submit">{pending ? "Mengirim..." : "Kirim permintaan"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
