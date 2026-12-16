"use client";

import { useState } from "react";
import Link from "next/link";
import { ArticleCard } from "@/components/feed/ArticleCard";
import { YappingCard } from "@/components/feed/YappingCard";
import type { FeedResult } from "@/lib/supabase/posts";
import type { Post, Viewer } from "@/lib/types";

type FeedFilter = "all" | "article" | "yapping";

const tabs: { value: FeedFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "article", label: "Deepshid" },
  { value: "yapping", label: "Shidstory" },
];

export function FeedTabs({
  posts,
  state,
  hasMore: initialHasMore,
  viewer,
}: FeedResult & { viewer: Viewer | null }) {
  const [filter, setFilter] = useState<FeedFilter>("all");
  const [allPosts, setAllPosts] = useState(posts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const filteredPosts = allPosts.filter(
    (post) => filter === "all" || post.type === filter,
  );

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadError(false);
    try {
      const response = await fetch(`/api/posts?offset=${allPosts.length}`);
      if (!response.ok) throw new Error("Feed request failed");
      const result = (await response.json()) as {
        posts: Post[];
        hasMore: boolean;
      };
      setAllPosts((current) => {
        const ids = new Set(current.map((post) => post.id));
        return [...current, ...result.posts.filter((post) => !ids.has(post.id))];
      });
      setHasMore(result.hasMore);
    } catch {
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <>
      <div
        aria-label="Filter feed"
        className="sticky top-14 z-30 grid grid-cols-3 border-b border-[var(--line)] bg-[var(--page)] text-center text-sm font-medium"
        role="tablist"
      >
        {tabs.map((tab) => (
          <button
            aria-controls="feed-panel"
            aria-selected={filter === tab.value}
            className={`relative min-h-12 px-2 text-[var(--muted)] transition-colors hover:text-[var(--ink)] ${filter === tab.value ? "text-[var(--accent)] after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:w-12 after:-translate-x-1/2 after:rounded-full after:bg-[var(--accent)]" : ""}`}
            id={`feed-tab-${tab.value}`}
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <section
        aria-labelledby={`feed-tab-${filter}`}
        className="divide-y divide-[var(--line)]"
        id="feed-panel"
        role="tabpanel"
        tabIndex={0}
      >
        {state === "unconfigured" ? (
          <div className="px-4 py-12 text-center">
            <h2 className="font-serif text-xl font-semibold">Feed belum terhubung</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">
              Tambahkan URL proyek dan publishable key Supabase di lingkungan aplikasi.
            </p>
          </div>
        ) : state === "error" ? (
          <div className="px-4 py-12 text-center">
            <h2 className="font-serif text-xl font-semibold">Tulisan belum bisa dimuat</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Periksa koneksi Supabase, lalu coba muat ulang.
            </p>
            <Link className="mt-4 inline-flex min-h-11 items-center font-semibold text-[var(--accent)] underline underline-offset-4" href="/">
              Muat ulang
            </Link>
          </div>
        ) : allPosts.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <h2 className="font-serif text-xl font-semibold">Belum ada tulisan</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Deepshid dan Shidstory yang terbit akan muncul di sini.
            </p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-[var(--muted)]">
            Belum ada tulisan di kategori ini.
          </div>
        ) : (
          filteredPosts.map((post: Post) =>
            post.type === "article" ? (
              <ArticleCard key={post.id} post={post} viewer={viewer} />
            ) : (
              <YappingCard key={post.id} post={post} viewer={viewer} />
            ),
          )
        )}
        {state === "ready" && allPosts.length > 0 && hasMore ? (
          <div className="flex flex-col items-center gap-2 px-4 py-6">
            {loadError ? (
              <p className="text-sm text-rose-700 dark:text-rose-300" role="alert">
                Tulisan berikutnya belum bisa dimuat.
              </p>
            ) : null}
            <button
              className="min-h-11 rounded-full border border-[var(--line)] px-5 text-sm font-semibold transition-colors hover:bg-black/[0.03] disabled:opacity-60 dark:hover:bg-white/[0.05]"
              disabled={loadingMore}
              onClick={() => void loadMore()}
              type="button"
            >
              {loadingMore ? "Memuat..." : loadError ? "Coba lagi" : "Muat tulisan lainnya"}
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}
