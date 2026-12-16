"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import { formatRelativeTime } from "@/lib/posts";
import { createClient } from "@/lib/supabase/client";
import type { Comment, Viewer } from "@/lib/types";

export function CommentSection({
  postId,
  comments,
  count,
  viewer,
}: {
  postId: string;
  comments: Comment[];
  count: number;
  viewer: Viewer | null;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = content.trim();
    if (!text || !viewer) return;

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    setPending(true);
    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      user_id: viewer.id,
      content: text,
    });
    setPending(false);

    if (error) {
      toast.error("Komentar belum terkirim. Coba lagi.");
      return;
    }

    setContent("");
    toast.success("Komentar terkirim");
    router.refresh();
  }

  return (
    <section className="mt-12 scroll-mt-20" id="comments">
      <h2 className="mb-4 text-lg font-bold">Komentar ({count})</h2>
      {viewer ? (
        <form className="flex gap-3" onSubmit={submitComment}>
          <Avatar imageUrl={viewer.avatarUrl} name={viewer.fullName} size={32} />
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="comment-content">
              Tulis komentar
            </label>
            <textarea
              className="min-h-24 w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-sm leading-6 placeholder:text-[var(--muted)] focus-visible:border-[var(--accent)]"
              id="comment-content"
              maxLength={3000}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Tulis tanggapanmu..."
              required
              rows={3}
              value={content}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--muted)]">
                {content.length}/3000
              </span>
              <button
                className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
                disabled={pending || !content.trim()}
                type="submit"
              >
                {pending ? "Mengirim..." : "Kirim Komentar"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-black/[0.02] p-5 text-center dark:bg-white/[0.025]">
          <p className="text-sm text-[var(--muted)]">
            Punya tanggapan atau catatan tambahan?
          </p>
          <Link
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)]"
            href="/login"
          >
            Masuk dengan Google untuk berkomentar
          </Link>
        </div>
      )}
      <div className="mt-5 divide-y divide-[var(--line)]">
        {comments.length > 0 ? (
          comments.map((comment) => {
            const name =
              comment.author?.full_name ?? comment.author?.username ?? "Pembaca";
            return (
              <article className="flex gap-3 py-4" key={comment.id}>
                <Avatar
                  imageUrl={comment.author?.avatar_url}
                  name={name}
                  size={32}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold">{name}</span>
                    <time
                      className="text-xs text-[var(--muted)]"
                      dateTime={comment.created_at}
                    >
                      {formatRelativeTime(comment.created_at)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">
                    {comment.content}
                  </p>
                </div>
              </article>
            );
          })
        ) : count > 0 ? (
          <p className="py-4 text-sm text-[var(--muted)]">
            Komentar belum bisa dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <p className="py-4 text-sm text-[var(--muted)]">
            Belum ada komentar. Jadilah yang pertama menanggapi.
          </p>
        )}
      </div>
    </section>
  );
}