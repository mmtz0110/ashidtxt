"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import { formatRelativeTime } from "@/lib/posts";
import { createClient } from "@/lib/supabase/client";
import type { Comment, Viewer } from "@/lib/types";

export function CommentSection({
  slug,
  postId,
  comments,
  count,
  hasMore: initialHasMore,
  viewer,
}: {
  slug: string;
  postId: string;
  comments: Comment[];
  count: number;
  hasMore: boolean;
  viewer: Viewer | null;
}) {
  const router = useRouter();
  const [visibleComments, setVisibleComments] = useState(comments);
  const [visibleCount, setVisibleCount] = useState(count);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const [loadError, setLoadError] = useState(false);
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);
  const commentsListRef = useRef<HTMLDivElement>(null);
  const [commentsListTop, setCommentsListTop] = useState(0);
  const commentsVirtualizer = useWindowVirtualizer({
    count: visibleComments.length + (hasMore ? 1 : 0),
    estimateSize: (index) => index === visibleComments.length ? 84 : 128,
    getItemKey: (index) => visibleComments[index]?.id ?? "comments-load-more",
    initialRect: { width: 1024, height: 768 },
    overscan: 4,
    scrollMargin: commentsListTop,
  });

  useEffect(() => {
    const element = commentsListRef.current;
    if (!element) return;
    const updateListTop = () => setCommentsListTop(element.getBoundingClientRect().top + window.scrollY);
    updateListTop();
    window.addEventListener("resize", updateListTop);
    return () => window.removeEventListener("resize", updateListTop);
  }, [visibleComments.length]);

  async function loadMore() {
    if (loadingMoreRef.current || !hasMore) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadError(false);
    try {
      const response = await fetch(
        `/api/post-comments?slug=${encodeURIComponent(slug)}&offset=${visibleComments.length}`,
        { signal: AbortSignal.timeout(12_000) },
      );
      if (!response.ok) throw new Error("Comment request failed");
      const result = (await response.json()) as {
        comments: Comment[];
        hasMore: boolean;
      };
      setVisibleComments((current) => {
        const ids = new Set(current.map((comment) => comment.id));
        return [...current, ...result.comments.filter((comment) => !ids.has(comment.id))];
      });
      setHasMore(result.hasMore);
    } catch {
      setLoadError(true);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = content.trim();
    if (!text || !viewer) return;

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    const createdAt = new Date().toISOString();
    const optimisticComment: Comment = {
      id: `pending-${crypto.randomUUID()}`,
      post_id: postId,
      user_id: viewer.id,
      content: text,
      created_at: createdAt,
      author: {
        id: viewer.id,
        username: viewer.username ?? "",
        full_name: viewer.fullName,
        avatar_url: viewer.avatarUrl,
      },
    };
    setVisibleComments((current) => [optimisticComment, ...current]);
    setVisibleCount((current) => current + 1);
    setContent("");
    setPending(true);
    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      user_id: viewer.id,
      content: text,
    });
    setPending(false);

    if (error) {
      setVisibleComments((current) => current.filter((comment) => comment.id !== optimisticComment.id));
      setVisibleCount((current) => Math.max(0, current - 1));
      setContent(text);
      toast.error("Komentar belum terkirim. Coba lagi.");
      return;
    }

    toast.success("Komentar terkirim");
    router.refresh();
  }

  return (
    <section className="mt-12 scroll-mt-20" id="comments">
      <h2 className="mb-4 text-2xl font-bold">Komentar ({visibleCount})</h2>
      {viewer ? (
        <form className="flex gap-3" onSubmit={submitComment}>
          <Avatar imageUrl={viewer.avatarUrl} name={viewer.fullName} size={48} />
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="comment-content">
              Tulis komentar
            </label>
            <textarea
              className="min-h-28 w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-base leading-7 placeholder:text-[var(--muted)] focus-visible:border-[var(--accent)]"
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
            href={{
              pathname: "/login",
              query: { next: `/post/${slug}#comments` },
            }}
          >
            Masuk untuk berkomentar
          </Link>
        </div>
      )}
      <div className="mt-5">
        {visibleComments.length > 0 ? (
          <div className="relative" ref={commentsListRef} style={{ height: commentsVirtualizer.getTotalSize() }}>
            {commentsVirtualizer.getVirtualItems().map((virtualItem) => {
              const comment = visibleComments[virtualItem.index];
              return (
                <div
                  className="absolute left-0 top-0 w-full border-b border-[var(--line)]"
                  data-index={virtualItem.index}
                  key={virtualItem.key}
                  ref={commentsVirtualizer.measureElement}
                  style={{ transform: `translateY(${virtualItem.start - commentsListTop}px)` }}
                >
                  {comment ? (() => {
                    const name = comment.author?.full_name ?? comment.author?.username ?? "Pembaca";
                    return (
                      <article className="flex gap-3 py-4">
                        {comment.author?.username ? (
                          <Link aria-label={`Profil ${name}`} className="self-start rounded-full" href={`/profile/${comment.author.username}`}>
                            <Avatar imageUrl={comment.author.avatar_url} name={name} size={48} />
                          </Link>
                        ) : <Avatar imageUrl={comment.author?.avatar_url} name={name} size={48} />}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            {comment.author?.username ? <Link className="text-base font-semibold hover:text-[var(--accent)]" href={`/profile/${comment.author.username}`}>{name}</Link> : <span className="text-base font-semibold">{name}</span>}
                            <time className="text-sm text-[var(--muted)]" dateTime={comment.created_at}>{formatRelativeTime(comment.created_at)}</time>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-base leading-7">{comment.content}</p>
                        </div>
                      </article>
                    );
                  })() : (
                    <div className="flex flex-col items-center gap-2 py-4">
                      {loadError ? <p className="text-sm text-rose-700 dark:text-rose-300" role="alert">Komentar berikutnya belum bisa dimuat.</p> : null}
                      <button className="min-h-11 rounded-full border border-[var(--line)] px-5 text-sm font-semibold transition-colors hover:bg-black/[0.03] disabled:opacity-60 dark:hover:bg-white/[0.05]" disabled={loadingMore} onClick={() => void loadMore()} type="button">
                        {loadingMore ? "Memuat..." : loadError ? "Coba lagi" : "Muat komentar lainnya"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : visibleCount > 0 ? (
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
