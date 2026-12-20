import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { PostActionBar } from "@/components/feed/PostActionBar";
import { BackButton } from "@/components/post/BackButton";
import { CommentSection } from "@/components/post/CommentSection";
import { MarkdownRenderer } from "@/components/post/MarkdownRenderer";
import { ReadingProgress } from "@/components/post/ReadingProgress";
import { ShareButton } from "@/components/ShareButton";
import { StoryMusicPlayer } from "@/components/post/StoryMusicPlayer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getExcerpt } from "@/lib/posts";
import {
  getPostActions,
  getPostComments,
  getPublishedPost,
} from "@/lib/supabase/posts";
import { getViewer } from "@/lib/supabase/viewer";
import type { Post } from "@/lib/types";

export const dynamic = "force-dynamic";

type PostPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getPublishedPost(slug);
  if (!post) return { title: "Tulisan tidak ditemukan" };

  const title = post.title ?? "Shidstory";
  const description = post.excerpt || getExcerpt(post.content);
  const image = post.banner_url ? [{ url: post.banner_url, width: 1200, height: 600, alt: title }] : undefined;

  return {
    title,
    description,
    alternates: { canonical: `/post/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/post/${post.slug}`,
      images: image,
      publishedTime: post.created_at,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image?.map((item) => item.url),
    },
  };
}

function PostLoadState({ message }: { message: string }) {
  return (
    <main className="mx-auto min-h-[60vh] max-w-[680px] px-4 py-16" id="main-content">
      <h1 className="font-serif text-3xl font-semibold">Tulisan belum tersedia</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{message}</p>
      <Link className="mt-5 inline-flex min-h-11 items-center font-semibold text-[var(--accent)] underline underline-offset-4" href="/">
        Kembali ke beranda
      </Link>
    </main>
  );
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const [{ post, state }, viewer] = await Promise.all([
    getPublishedPost(slug),
    getViewer(),
  ]);

  if (state === "unconfigured") {
    return <PostLoadState message="Supabase belum terhubung ke aplikasi ini." />;
  }
  if (state === "error") {
    return <PostLoadState message="Koneksi tulisan gagal. Coba muat ulang." />;
  }
  if (!post) notFound();

  const [commentsPage, actions] = await Promise.all([
    getPostComments(post.id),
    getPostActions(post.id, viewer?.id ?? null),
  ]);
  const activePost: Post = {
    ...post,
    liked_by_viewer: actions.liked,
    bookmarked_by_viewer: actions.bookmarked,
  };
  const authorName = post.author?.full_name ?? post.author?.username ?? "Penulis";
  const publishedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(post.created_at));

  return (
    <>
      <ReadingProgress />
      <main className="mx-auto min-h-screen max-w-[680px] px-4 pb-20" id="main-content">
        <nav
          aria-label="Navigasi tulisan"
          className="flex items-center justify-between py-4"
        >
          <BackButton />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <ShareButton slug={post.slug} />
            <PostActionBar menuOnly post={activePost} viewer={viewer} />
          </div>
        </nav>
        <article id="reading-article">
          {post.banner_url ? (
            <div className="relative mb-6 aspect-[2/1] overflow-hidden rounded-2xl border border-[var(--line)] bg-black/[0.04]">
              <Image
                alt={post.title ? `Banner: ${post.title}` : "Banner tulisan"}
                className="object-cover"
                fetchPriority="high"
                fill
                preload
                sizes="(max-width: 680px) 100vw, 680px"
                src={post.banner_url}
              />
            </div>
          ) : null}
          {post.type === "yapping" ? (
            <p className="mb-3 text-sm font-mono text-[var(--muted)]">Shidstory</p>
          ) : null}
          <h1 className="mb-4 font-serif text-3xl font-extrabold leading-[1.2] sm:text-4xl">
            {post.title ?? "Catatan"}
          </h1>
          <div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-3 border-b border-[var(--line)] pb-6 text-sm text-[var(--muted)]">
            {post.author?.username ? (
              <Link aria-label={`Profil ${authorName}`} className="rounded-full" href={`/profile/${post.author.username}`}>
                <Avatar imageUrl={post.author.avatar_url} name={authorName} size={54} />
              </Link>
            ) : <Avatar imageUrl={post.author?.avatar_url} name={authorName} size={54} />}
            {post.author?.username ? <Link className="text-lg font-semibold text-[var(--ink)] hover:text-[var(--accent)]" href={`/profile/${post.author.username}`}>{authorName}</Link> : <span className="text-lg font-semibold text-[var(--ink)]">{authorName}</span>}
            <time className="text-base" dateTime={post.created_at}>{publishedDate}</time>
            <span aria-hidden="true">·</span>
            <span className="text-base">{post.reading_time_minutes} menit baca</span>
          </div>
          {post.tags.length ? (
            <ul aria-label="Topik tulisan" className="mb-6 flex flex-wrap gap-2">
              {post.tags.map((tag) => <li className="rounded-full bg-black/[0.05] px-3 py-1 text-xs text-[var(--muted)] dark:bg-white/[0.08]" key={tag}>#{tag}</li>)}
            </ul>
          ) : null}
          <MarkdownRenderer
            className="prose prose-neutral max-w-none break-words prose-headings:font-bold prose-a:underline prose-img:rounded-xl prose-pre:border prose-pre:border-neutral-800 prose-pre:bg-[#141414] dark:prose-invert"
            content={post.content}
          />
          {post.type === "yapping" ? <StoryMusicPlayer post={post} /> : null}
        </article>
        <div className="my-10 border-y border-[var(--line)] py-3">
          <PostActionBar post={activePost} showMenu={false} viewer={viewer} />
        </div>
        <CommentSection
          comments={commentsPage.comments}
          count={post.comment_count}
          hasMore={commentsPage.hasMore}
          key={`${post.id}-${post.comment_count}`}
          postId={post.id}
          slug={post.slug}
          viewer={viewer}
        />
      </main>
    </>
  );
}
