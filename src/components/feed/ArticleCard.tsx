import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { PostActionBar } from "@/components/feed/PostActionBar";
import { getExcerpt, formatRelativeTime } from "@/lib/posts";
import type { Post, Viewer } from "@/lib/types";

export const ArticleCard = memo(function ArticleCard({
  post,
  viewer,
}: {
  post: Post;
  viewer: Viewer | null;
}) {
  const authorName = post.author?.full_name ?? post.author?.username ?? "Penulis";

  return (
    <article className="px-4 py-5 transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.025]">
      <div className="mb-2.5 flex items-center justify-between gap-3">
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
        <div className="flex shrink-0 items-center gap-1">
          <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-xs text-[var(--muted)] dark:bg-white/[0.08]">
            {post.reading_time_minutes} mnt baca
          </span>
          <PostActionBar post={post} viewer={viewer} menuOnly />
        </div>
      </div>
      <Link className="group block" href={`/post/${post.slug}`}>
        <h2 className="mb-1.5 font-serif text-2xl font-semibold leading-snug text-[var(--ink)] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
          {post.title || "Tanpa judul"}
        </h2>
        <p className="mb-3.5 line-clamp-3 text-base leading-7 text-[var(--muted)]">
          {post.excerpt || getExcerpt(post.content)}
        </p>
        {post.banner_url ? (
          <div className="relative mb-3.5 aspect-[2/1] w-full overflow-hidden rounded-xl border border-[var(--line)] bg-black/[0.04]">
            <Image
              alt={post.title ? `Banner: ${post.title}` : "Banner tulisan"}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              fill
              sizes="(max-width: 640px) 100vw, 640px"
              src={post.banner_url}
            />
          </div>
        ) : null}
      </Link>
      <PostActionBar post={post} showMenu={false} viewer={viewer} />
    </article>
  );
});
