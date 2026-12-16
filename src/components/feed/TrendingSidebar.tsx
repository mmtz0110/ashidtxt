import Link from "next/link";
import { ArrowUpRight, Flame, Hash } from "lucide-react";
import { formatRelativeTime } from "@/lib/posts";
import type { Post } from "@/lib/types";

export function TrendingSidebar({ posts }: { posts: Post[] }) {
  const topicCounts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags) topicCounts.set(tag, (topicCounts.get(tag) ?? 0) + 1);
  }
  const topics = [...topicCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <aside aria-label="Sedang ramai" className="sticky top-20 space-y-5">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-2">
          <Flame aria-hidden="true" className="text-[var(--accent)]" size={18} />
          <h2 className="font-serif text-xl font-semibold">Sedang ramai</h2>
        </div>
        <p className="mt-1 text-xs text-[var(--muted)]">Deepshid dan Shidstory yang banyak dibaca dan dibicarakan.</p>
        {posts.length ? (
          <ol className="mt-3 divide-y divide-[var(--line)]">
            {posts.map((post, index) => (
              <li className="py-3 first:pt-2 last:pb-0" key={post.id}>
                <Link className="group block" href={`/post/${post.slug}`}>
                  <span className="flex items-start gap-3">
                    <span aria-hidden="true" className="pt-0.5 font-serif text-lg text-[var(--muted)]">0{index + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 block text-sm font-semibold leading-5 group-hover:text-[var(--accent)]">{post.title ?? post.content.slice(0, 90)}</span>
                      <span className="mt-1 block truncate text-xs text-[var(--muted)]">{post.author?.full_name ?? post.author?.username ?? "ashidtxt"} · {formatRelativeTime(post.created_at)}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" size={15} />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 rounded-xl bg-[var(--page)] px-3 py-4 text-sm leading-6 text-[var(--muted)]">Tulisan yang ramai akan muncul di sini setelah mulai ada interaksi.</p>
        )}
      </section>

      {topics.length ? (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
          <div className="flex items-center gap-2">
            <Hash aria-hidden="true" className="text-[var(--muted)]" size={17} />
            <h2 className="font-serif text-lg font-semibold">Topik yang sering muncul</h2>
          </div>
          <ul className="mt-3 space-y-1">
            {topics.map(([topic, count]) => (
              <li className="flex items-center justify-between gap-3 rounded-lg py-2 text-sm" key={topic}>
                <span className="font-medium">#{topic}</span>
                <span className="text-xs text-[var(--muted)]">{count} tulisan ramai</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="px-2 text-xs leading-5 text-[var(--muted)]">Temukan tulisan yang menarik, lalu ikut berbincang di kolom komentar.</p>
    </aside>
  );
}
