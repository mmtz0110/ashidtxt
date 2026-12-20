"use client";

import { X } from "lucide-react";
import { getStoryMusicEmbedUrl } from "@/components/post/StoryMusicPlayer";
import type { Post } from "@/lib/types";

export function FeedStoryMusicDock({
  post,
  onClose,
}: {
  post: Post;
  onClose: () => void;
}) {
  const embedUrl = getStoryMusicEmbedUrl(post);
  if (!embedUrl) return null;

  const provider = post.music_provider === "spotify" ? "Spotify" : "YouTube";

  return (
    <aside
      aria-label={`Pemutar lagu ${post.music_title || "Shidstory"}`}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--line)] bg-[var(--page)]/95 p-3 shadow-[0_-8px_32px_rgba(0,0,0,0.16)] backdrop-blur-md sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[min(25rem,calc(100vw-2rem))] sm:rounded-2xl sm:border"
    >
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{post.music_title || "Lagu Shidstory"}</p>
          <p className="text-xs text-[var(--muted)]">{provider} · tetap diputar saat scroll</p>
        </div>
        <button
          aria-label="Tutup pemutar lagu"
          className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
          onClick={onClose}
          type="button"
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      <iframe
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share"
        className="block w-full rounded-xl"
        height={post.music_provider === "spotify" ? 152 : 180}
        src={embedUrl}
        title={`Pemutar lagu ${post.music_title || "Shidstory"} dari ${provider}`}
      />
    </aside>
  );
}
