"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import { createClient } from "@/lib/supabase/client";
import type { AuthorApplication } from "@/lib/types";

export function AdminApplicationQueue({ applications }: { applications: AuthorApplication[] }) {
  const router = useRouter();
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  async function review(applicationId: string, approve: boolean) {
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }
    setReviewingId(applicationId);
    const { error } = await supabase.rpc("review_author_application", {
      p_application_id: applicationId,
      p_approve: approve,
    });
    setReviewingId(null);
    if (error) {
      toast.error("Permintaan belum bisa diproses.");
      return;
    }
    toast.success(approve ? "Pengguna sekarang menjadi Author." : "Permintaan ditolak.");
    router.refresh();
  }

  return (
    <section className="mt-10">
      <h2 className="mb-3 font-serif text-xl font-semibold">Permintaan Author</h2>
      {applications.length ? (
        <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)]">
          {applications.map((application) => {
            const name = application.applicant?.full_name ?? application.applicant?.username ?? "Reader";
            return (
              <article className="p-4" key={application.id}>
                <div className="flex items-center gap-3">
                  <Avatar imageUrl={application.applicant?.avatar_url} name={name} size={36} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="text-xs text-[var(--muted)]">@{application.applicant?.username}</p>
                  </div>
                </div>
                {application.message ? <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{application.message}</p> : null}
                <div className="mt-4 flex justify-end gap-2">
                  <button className="min-h-11 rounded-full border border-rose-300 px-4 text-sm font-semibold text-rose-700 disabled:opacity-60 dark:border-rose-900 dark:text-rose-300" disabled={reviewingId === application.id} onClick={() => void review(application.id, false)} type="button">
                    Tolak
                  </button>
                  <button className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] disabled:opacity-60" disabled={reviewingId === application.id} onClick={() => void review(application.id, true)} type="button">
                    {reviewingId === application.id ? "Memproses..." : "Terima sebagai Author"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[var(--line)] px-4 py-6 text-sm text-[var(--muted)]">Belum ada permintaan yang menunggu.</p>
      )}
    </section>
  );
}
