import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { PostActionBar } from "@/components/feed/PostActionBar";
import { MarkdownRenderer } from "@/components/post/MarkdownRenderer";
import { formatRelativeTime } from "@/lib/posts";
import type { Post, Viewer } from "@/lib/types";

export function YappingCard({
  post,
  viewer,
}: {
  post: Post;
  viewer: Viewer | null;
}) {
  const authorName = post.author?.full_name ?? post.author?.username ?? "Penulis";

  return (
    <article className="px-4 py-4 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar imageUrl={post.author?.avatar_url} name={authorName} size={24} />
          <span className="truncate text-sm font-semibold">{authorName}</span>
          <span aria-hidden="true" className="text-[var(--muted)]">·</span>
          <time
            className="shrink-0 text-xs text-[var(--muted)]"
            dateTime={post.created_at}
            title={new Date(post.created_at).toLocaleString("id-ID")}
          >
            {formatRelativeTime(post.created_at)}
          </time>
        </div>
        <PostActionBar post={post} viewer={viewer} menuOnly />
      </div>
      <Link
        aria-label="Buka catatan"
        className="group block rounded-sm text-[15px] leading-7 text-[var(--ink)] focus-visible:outline-offset-2"
        href={`/post/${post.slug}`}
      >
        <MarkdownRenderer content={post.content} linksActive={false} />
      </Link>
      <PostActionBar post={post} showMenu={false} viewer={viewer} />
    </article>
  );
}