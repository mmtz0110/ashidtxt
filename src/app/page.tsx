import { Suspense } from "react";
import { FeedTabs } from "@/components/feed/FeedTabs";
import { getPublishedPosts } from "@/lib/supabase/posts";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

function FeedLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-5 px-4 py-6">
      <p className="text-sm text-[var(--muted)]">Memuat tulisan...</p>
      <div aria-hidden="true" className="animate-pulse space-y-5">
        <div className="h-4 w-36 rounded bg-black/10 dark:bg-white/10" />
        <div className="h-24 rounded bg-black/5 dark:bg-white/5" />
        <div className="h-px bg-[var(--line)]" />
        <div className="h-24 rounded bg-black/5 dark:bg-white/5" />
      </div>
    </div>
  );
}

async function FeedContent() {
  const viewer = await getViewer();
  const result = await getPublishedPosts(viewer?.id ?? null);

  return (
    <FeedTabs
      hasMore={result.hasMore}
      posts={result.posts}
      state={result.state}
      viewer={viewer}
    />
  );
}

export default function HomePage() {
  return (
    <main
      className="mx-auto min-h-screen max-w-[640px] border-x border-transparent sm:border-[var(--line)]"
      id="main-content"
    >
      <header className="px-4 pb-4 pt-7">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
          Ruang baca
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold leading-tight">
          Catatan terbaru
        </h1>
      </header>
      <Suspense fallback={<FeedLoading />}>
        <FeedContent />
      </Suspense>
      <footer className="px-4 py-8 text-xs text-[var(--muted)]">
        ashidtxt
      </footer>
    </main>
  );
}
