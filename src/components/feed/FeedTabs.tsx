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
  { value: "article", label: "Karya" },
  { value: "yapping", label: "Yapping" },
];

export function FeedTabs({
  posts,
  state,
  viewer,
}: FeedResult & { viewer: Viewer | null }) {
  const [filter, setFilter] = useState<FeedFilter>("all");
  const filteredPosts = posts.filter(
    (post) => filter === "all" || post.type === filter,
  );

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
        ) : posts.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <h2 className="font-serif text-xl font-semibold">Belum ada tulisan</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Karya dan catatan yang terbit akan muncul di sini.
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
      </section>
    </>
  );
}