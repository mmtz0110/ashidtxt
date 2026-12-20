"use client";

import { memo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Music2, Play } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { PostActionBar } from "@/components/feed/PostActionBar";
import { MarkdownRenderer } from "@/components/post/MarkdownRenderer";
import { formatRelativeTime } from "@/lib/posts";
import type { Post, Viewer } from "@/lib/types";

export const YappingCard = memo(function YappingCard({
  post,
  viewer,
  onPlayMusic,
}: {
  post: Post;
  viewer: Viewer | null;
  onPlayMusic?: (post: Post) => void;
}) {
  const router = useRouter();
  const authorName = post.author?.full_name ?? post.author?.username ?? "Penulis";

  return (
    <article className="px-4 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {post.author?.username ? (
            <Link className="flex min-w-0 items-center gap-3 rounded-full hover:text-[var(--accent)]" href={`/profile/${post.author.username}`}>
              <Avatar imageUrl={post.author.avatar_url} name={authorName} size={36} />
              <span className="truncate text-base font-semibold">{authorName}</span>
            </Link>
          ) : (
            <><Avatar imageUrl={post.author?.avatar_url} name={authorName} size={36} /><span className="truncate text-base font-semibold">{authorName}</span></>
          )}
          <span aria-hidden="true" className="text-[var(--muted)]">·</span>
          <time
            className="shrink-0 text-sm text-[var(--muted)]"
            dateTime={post.created_at}
            title={new Date(post.created_at).toLocaleString("id-ID")}
          >
            {formatRelativeTime(post.created_at)}
          </time>
        </div>
        <PostActionBar post={post} viewer={viewer} menuOnly />
      </div>
      <div
        className="group cursor-pointer rounded-sm text-lg leading-8 text-[var(--ink)]"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a, button")) return;
          router.push(`/post/${post.slug}`);
        }}
      >
        {post.music_url && onPlayMusic ? (
          <button
            aria-label={`Putar ${post.music_title || "lagu Shidstory"}`}
            className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold leading-5 text-[var(--muted)] hover:text-[var(--ink)]"
            onClick={() => onPlayMusic?.(post)}
            type="button"
          >
            <Play aria-hidden="true" className="shrink-0 text-[var(--accent)]" size={14} />
            <Music2 aria-hidden="true" className="shrink-0 text-[var(--accent)]" size={15} />
            <span className="truncate">Putar · {post.music_title || `Lagu ${post.music_provider === "spotify" ? "Spotify" : "YouTube"}`}</span>
          </button>
        ) : post.music_url ? (
          <span className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold leading-5 text-[var(--muted)]">
            <Music2 aria-hidden="true" className="shrink-0 text-[var(--accent)]" size={15} />
            <span className="truncate">{post.music_title || `Ada lagu · ${post.music_provider === "spotify" ? "Spotify" : "YouTube"}`}</span>
          </span>
        ) : null}
        <MarkdownRenderer content={post.content} />
        {post.banner_url ? (
          <span className="relative mt-3 block aspect-[2/1] overflow-hidden rounded-xl border border-[var(--line)]">
          <Image alt="Lampiran Shidstory" className="object-cover" fill sizes="(max-width: 640px) 100vw, 640px" src={post.banner_url} />
          </span>
        ) : null}
        <Link
          className="sr-only rounded-sm text-sm font-semibold text-[var(--accent)] focus:not-sr-only focus:inline-flex focus:min-h-11 focus:items-center focus:underline"
          href={`/post/${post.slug}`}
        >
          Buka catatan lengkap
        </Link>
      </div>
      <PostActionBar post={post} showMenu={false} viewer={viewer} />
    </article>
  );
});
