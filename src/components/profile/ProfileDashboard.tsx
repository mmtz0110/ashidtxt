"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Pencil } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { ArticleCard } from "@/components/feed/ArticleCard";
import { YappingCard } from "@/components/feed/YappingCard";
import { AuthorApplicationPanel } from "@/components/profile/AuthorApplicationPanel";
import { ProfileEditorDialog } from "@/components/profile/ProfileEditorDialog";
import { formatRelativeTime } from "@/lib/posts";
import { hasPublishingRole } from "@/lib/access";
import type {
  AuthorApplication,
  CommentActivity,
  Post,
  Profile,
  Viewer,
} from "@/lib/types";

type ProfileTab = "articles" | "yappings" | "bookmarks" | "drafts" | "likes" | "comments";

export function ProfileDashboard({
  profile,
  viewer,
  isOwner,
  articles,
  yappings,
  drafts,
  bookmarks,
  likes,
  comments,
  application,
}: {
  profile: Profile;
  viewer: Viewer | null;
  isOwner: boolean;
  articles: Post[];
  yappings: Post[];
  drafts: Post[];
  bookmarks: Post[];
  likes: Post[];
  comments: CommentActivity[];
  application: AuthorApplication | null;
}) {
  const authorMode = hasPublishingRole(profile.role);
  const tabs: { id: ProfileTab; label: string; visible: boolean }[] = authorMode
    ? [
        { id: "articles", label: "Deepshid", visible: true },
        { id: "yappings", label: "Shidstory", visible: true },
        { id: "bookmarks", label: "Tersimpan", visible: isOwner },
        { id: "drafts", label: "Draft", visible: isOwner },
      ]
    : [
        { id: "likes", label: "Disukai", visible: isOwner },
        { id: "bookmarks", label: "Tersimpan", visible: isOwner },
        { id: "comments", label: "Riwayat komentar", visible: isOwner },
      ];
  const initialTab: ProfileTab = authorMode ? "articles" : "likes";
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [editing, setEditing] = useState(false);
  const displayName = profile.full_name ?? profile.username;

  return (
    <main className="mx-auto min-h-screen max-w-[720px] border-x border-transparent px-4 pb-20 sm:border-[var(--line)]" id="main-content">
      <section className="border-b border-[var(--line)] py-8">
        <div className="flex items-start gap-4">
          <Avatar imageUrl={profile.avatar_url} name={displayName} size={72} />
          <div className="min-w-0 flex-1 pt-1">
            <h1 className="break-words font-serif text-2xl font-semibold leading-tight sm:text-3xl">{displayName}</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">@{profile.username}</p>
            <p className="mt-1 inline-flex rounded-full bg-black/[0.05] px-2.5 py-1 text-xs font-medium capitalize text-[var(--muted)] dark:bg-white/[0.07]">
              {profile.role === "admin" ? "Admin" : profile.role === "author" ? "Author" : "Reader"}
            </p>
          </div>
          {isOwner ? (
            <button
              aria-label="Edit profil"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--line)] px-3 text-sm font-semibold transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05] sm:px-4"
              onClick={() => setEditing(true)}
              type="button"
            >
              <Pencil aria-hidden="true" size={15} />
              <span className="hidden sm:inline">Edit profil</span>
            </button>
          ) : null}
        </div>
        {profile.bio ? <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-6">{profile.bio}</p> : null}
        {profile.website_url ? (
          <a
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent)] underline underline-offset-4"
            href={profile.website_url}
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" size={15} />
            {profile.website_url.replace(/^https?:\/\//, "").split("/")[0]}
          </a>
        ) : null}
        {isOwner && profile.role === "reader" ? (
          <div className="mt-4">
            <AuthorApplicationPanel application={application} userId={profile.id} />
          </div>
        ) : null}
      </section>

      {tabs.some((tab) => tab.visible) ? (
        <>
          <div aria-label="Aktivitas profil" className="sticky top-14 z-30 grid grid-cols-2 border-b border-[var(--line)] bg-[var(--page)] text-sm font-medium sm:flex" role="tablist">
            {tabs.filter((tab) => tab.visible).map((tab) => (
              <button
                aria-selected={activeTab === tab.id}
                className={`relative min-h-12 flex-1 px-3 text-center text-[var(--muted)] transition-colors hover:text-[var(--ink)] ${activeTab === tab.id ? "text-[var(--accent)] after:absolute after:bottom-0 after:left-1/2 after:h-0.5 after:w-12 after:-translate-x-1/2 after:rounded-full after:bg-[var(--accent)]" : ""}`}
                id={`profile-tab-${tab.id}`}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
          <section aria-labelledby={`profile-tab-${activeTab}`} className="divide-y divide-[var(--line)]" role="tabpanel" tabIndex={0}>
            {activeTab === "articles" ? <PostList posts={articles} viewer={viewer} empty="Belum ada Deepshid terbit." /> : null}
            {activeTab === "yappings" ? <PostList posts={yappings} viewer={viewer} empty="Belum ada Shidstory terbit." /> : null}
            {activeTab === "bookmarks" ? <PostList posts={bookmarks} viewer={viewer} empty="Belum ada bacaan tersimpan." /> : null}
            {activeTab === "likes" ? <PostList posts={likes} viewer={viewer} empty="Belum ada tulisan yang disukai." /> : null}
            {activeTab === "drafts" ? <DraftList posts={drafts} /> : null}
            {activeTab === "comments" ? <CommentList comments={comments} /> : null}
          </section>
        </>
      ) : (
        <p className="py-10 text-center text-sm text-[var(--muted)]">
          Aktivitas membaca di profil ini hanya terlihat oleh pemiliknya.
        </p>
      )}

      {editing ? <ProfileEditorDialog onClose={() => setEditing(false)} open profile={profile} /> : null}
    </main>
  );
}

function PostList({ posts, viewer, empty }: { posts: Post[]; viewer: Viewer | null; empty: string }) {
  if (!posts.length) return <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">{empty}</p>;
  return posts.map((post) => post.type === "article"
    ? <ArticleCard key={post.id} post={post} viewer={viewer} />
    : <YappingCard key={post.id} post={post} viewer={viewer} />);
}

function DraftList({ posts }: { posts: Post[] }) {
  if (!posts.length) return <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">Belum ada draft.</p>;
  return posts.map((post) => (
    <article className="px-4 py-5" key={post.id}>
      <p className="text-xs font-medium text-[var(--muted)]">Draft · {post.type === "article" ? "Deepshid" : "Shidstory"}</p>
      <h2 className="mt-1 font-serif text-xl font-semibold">{(post.title ?? post.content.slice(0, 100)) || "Draft tanpa isi"}</h2>
      <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{post.excerpt ?? post.content}</p>
      <Link className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--accent)]" href={`/write?edit=${post.id}`}>
        Lanjutkan menulis <ArrowUpRight aria-hidden="true" size={15} />
      </Link>
    </article>
  ));
}

function CommentList({ comments }: { comments: CommentActivity[] }) {
  if (!comments.length) return <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">Belum ada komentar.</p>;
  return comments.map((comment) => {
    if (!comment.post) return null;
    return (
      <article className="px-4 py-4" key={comment.id}>
        <p className="whitespace-pre-wrap break-words text-sm leading-6">{comment.content}</p>
        <Link className="mt-2 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[var(--accent)] underline underline-offset-4" href={`/post/${comment.post.slug}#comments`}>
          {comment.post.title ?? "Buka Shidstory"}
          <span className="text-xs text-[var(--muted)]">· {formatRelativeTime(comment.created_at)}</span>
        </Link>
      </article>
    );
  });
}
