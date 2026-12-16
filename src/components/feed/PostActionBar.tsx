"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Flag,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { getPostedImagePath } from "@/lib/supabase/storage-path";
import { hasPublishingRole } from "@/lib/access";
import type { Post, Viewer } from "@/lib/types";

const reportReasons = [
  "Spam",
  "Konten menyesatkan",
  "Pelanggaran hak cipta",
  "Lainnya",
];

export function PostActionBar({
  post,
  viewer,
  menuOnly = false,
  showMenu = true,
}: {
  post: Post;
  viewer: Viewer | null;
  menuOnly?: boolean;
  showMenu?: boolean;
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const reportDialogRef = useRef<HTMLDialogElement>(null);
  const [liked, setLiked] = useState(post.liked_by_viewer);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [bookmarked, setBookmarked] = useState(post.bookmarked_by_viewer);
  const [reportReason, setReportReason] = useState(reportReasons[0]);
  const [sendingReport, setSendingReport] = useState(false);

  async function toggleLike() {
    if (!viewer) {
      toast("Masuk untuk menyukai tulisan ini", {
        action: { label: "Masuk", onClick: () => router.push("/login") },
      });
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((count) => count + (nextLiked ? 1 : -1));

    const result = nextLiked
      ? await supabase.from("likes").insert({ user_id: viewer.id, post_id: post.id })
      : await supabase
          .from("likes")
          .delete()
          .eq("user_id", viewer.id)
          .eq("post_id", post.id);

    if (result.error) {
      setLiked(!nextLiked);
      setLikeCount((count) => count + (nextLiked ? -1 : 1));
      toast.error("Like belum tersimpan. Coba lagi.");
    }
  }

  async function toggleBookmark() {
    if (!viewer) return;
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    const nextBookmarked = !bookmarked;
    setBookmarked(nextBookmarked);
    const result = nextBookmarked
      ? await supabase
          .from("bookmarks")
          .insert({ user_id: viewer.id, post_id: post.id })
      : await supabase
          .from("bookmarks")
          .delete()
          .eq("user_id", viewer.id)
          .eq("post_id", post.id);

    if (result.error) {
      setBookmarked(!nextBookmarked);
      toast.error("Bookmark belum tersimpan. Coba lagi.");
    } else {
      toast.success(nextBookmarked ? "Disimpan" : "Dihapus dari simpanan");
    }
  }

  async function copyLink() {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    try {
      await navigator.clipboard.writeText(
        `${baseUrl.replace(/\/$/, "")}/post/${encodeURIComponent(post.slug)}`,
      );
      toast.success("Tautan disalin");
    } catch {
      toast.error("Tautan belum bisa disalin dari browser ini.");
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    setSendingReport(true);
    const { error } = await supabase.from("reports").insert({
      post_id: post.id,
      reporter_id: viewer?.id ?? null,
      reason: reportReason,
    });
    setSendingReport(false);

    if (error) {
      toast.error("Laporan belum terkirim. Coba lagi.");
      return;
    }

    reportDialogRef.current?.close();
    toast.success("Laporan diterima");
  }

  async function deletePost() {
    menuRef.current?.removeAttribute("open");
    if (!window.confirm("Hapus tulisan ini? Tindakan ini tidak bisa dibatalkan.")) {
      return;
    }

    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) {
      toast.error("Tulisan belum bisa dihapus.");
      return;
    }

    const bannerPath = getPostedImagePath(post.banner_url);
    const { error: storageError } = bannerPath
      ? await supabase.storage.from("posted_image").remove([bannerPath])
      : { error: null };
    if (storageError) {
      toast.error("Tulisan dihapus, tetapi banner lama belum terhapus dari Storage.");
    } else {
      toast.success("Tulisan dihapus");
    }
    router.refresh();
  }

  return (
    <div
      className={`flex items-center justify-between text-[var(--muted)] ${menuOnly ? "" : "pt-1"}`}
    >
      {menuOnly ? <span /> : (
        <div className="flex items-center gap-3 sm:gap-6">
          <button
            aria-label={liked ? "Batal menyukai" : "Sukai tulisan"}
            aria-pressed={liked}
            className={`-m-1 flex min-h-12 items-center gap-2 rounded-full p-2.5 text-base transition-colors hover:text-rose-600 active:scale-95 ${liked ? "text-rose-600" : ""}`}
            onClick={toggleLike}
            type="button"
          >
            <Heart aria-hidden="true" fill={liked ? "currentColor" : "none"} size={27} />
            <span>{likeCount}</span>
          </button>
          <Link
            aria-label={`${post.comment_count} komentar`}
            className="-m-1 flex min-h-12 items-center gap-2 rounded-full p-2.5 text-base transition-colors hover:text-blue-600 dark:hover:text-blue-400 active:scale-95"
            href={`/post/${post.slug}#comments`}
          >
            <MessageCircle aria-hidden="true" size={27} />
            <span>{post.comment_count}</span>
          </Link>
          <button
            aria-label="Salin tautan"
            className="-m-1 grid size-12 place-items-center rounded-full transition-colors hover:text-[var(--ink)] active:scale-95"
            onClick={copyLink}
            type="button"
          >
            <Link2 aria-hidden="true" size={27} />
          </button>
        </div>
      )}
      <div className="flex items-center gap-1">
        {!menuOnly && viewer ? (
          <button
            aria-label={bookmarked ? "Hapus dari simpanan" : "Simpan tulisan"}
            aria-pressed={bookmarked}
            className="-m-1 grid size-12 place-items-center rounded-full transition-colors hover:text-[var(--ink)] active:scale-95"
            onClick={toggleBookmark}
            type="button"
          >
            <Bookmark aria-hidden="true" fill={bookmarked ? "currentColor" : "none"} size={27} />
          </button>
        ) : null}
        {showMenu ? (
          <details className="relative" ref={menuRef}>
            <summary
              aria-label="Menu tulisan"
              className="-m-1 grid size-12 list-none place-items-center rounded-full transition-colors hover:bg-black/5 hover:text-[var(--ink)] active:scale-95 dark:hover:bg-white/10 [&::-webkit-details-marker]:hidden"
            >
              <MoreHorizontal aria-hidden="true" size={30} />
            </summary>
            <div className="absolute right-0 top-full z-40 mt-1 w-44 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 text-sm text-[var(--ink)] shadow-lg">
              <button
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
                onClick={() => {
                  void copyLink();
                  menuRef.current?.removeAttribute("open");
                }}
                type="button"
              >
                <Link2 aria-hidden="true" size={16} /> Salin tautan
              </button>
              <button
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left hover:bg-black/5 dark:hover:bg-white/10"
                onClick={() => {
                  menuRef.current?.removeAttribute("open");
                  reportDialogRef.current?.showModal();
                }}
                type="button"
              >
                <Flag aria-hidden="true" size={16} /> Laporkan tulisan
              </button>
              {viewer && hasPublishingRole(viewer.role) && (viewer.role === "admin" || post.author_id === viewer.id) ? (
                <>
                  <div aria-hidden="true" className="my-1 border-t border-[var(--line)]" />
                  <Link
                    className="flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-black/5 dark:hover:bg-white/10"
                    href={`/write?edit=${post.id}`}
                    onClick={() => menuRef.current?.removeAttribute("open")}
                  >
                    <Pencil aria-hidden="true" size={16} /> Edit tulisan
                  </Link>
                  <button
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                    onClick={deletePost}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={16} /> Hapus
                  </button>
                </>
              ) : null}
            </div>
          </details>
        ) : null}
      </div>
      {showMenu ? <dialog
        aria-labelledby={`report-title-${post.id}`}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/50"
        ref={reportDialogRef}
      >
        <form className="p-5" onSubmit={submitReport}>
          <h2 className="font-serif text-xl font-semibold" id={`report-title-${post.id}`}>
            Laporkan tulisan
          </h2>
          <fieldset className="mt-4 space-y-3">
            <legend className="mb-2 text-sm text-[var(--muted)]">
              Pilih alasan laporan
            </legend>
            {reportReasons.map((reason) => (
              <label className="flex min-h-11 items-center gap-3 text-sm" key={reason}>
                <input
                  checked={reportReason === reason}
                  name={`reason-${post.id}`}
                  onChange={() => setReportReason(reason)}
                  type="radio"
                  value={reason}
                />
                {reason}
              </label>
            ))}
          </fieldset>
          <div className="mt-5 flex justify-end gap-2">
            <button
              className="min-h-11 rounded-full px-4 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10"
              onClick={() => reportDialogRef.current?.close()}
              type="button"
            >
              Batal
            </button>
            <button
              className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] disabled:opacity-50"
              disabled={sendingReport}
              type="submit"
            >
              {sendingReport ? "Mengirim..." : "Kirim laporan"}
            </button>
          </div>
        </form>
      </dialog> : null}
    </div>
  );
}
