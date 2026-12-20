import "server-only";

import { cache } from "react";
import { createClient } from "./server";
import type { Comment, Post, PostAuthor } from "@/lib/types";

type PostRow = Omit<
  Post,
  | "author"
  | "like_count"
  | "comment_count"
  | "liked_by_viewer"
  | "bookmarked_by_viewer"
>;

type EngagementRow = {
  post_id: string;
  like_count: number | string;
  comment_count: number | string;
};

export type QueryState = "ready" | "unconfigured" | "error";

export interface FeedResult {
  posts: Post[];
  state: QueryState;
  hasMore: boolean;
}

export interface CommentPage {
  comments: Comment[];
  hasMore: boolean;
}

export const FEED_PAGE_SIZE = 30;
export const COMMENT_PAGE_SIZE = 20;
const postColumns = "id, author_id, type, title, slug, excerpt, content, banner_url, music_provider, music_url, music_title, reading_time_minutes, status, created_at, updated_at, tags";

export interface PostResult {
  post: Post | null;
  state: QueryState;
}

async function hydratePosts(
  rows: PostRow[],
  viewerId: string | null,
): Promise<Post[] | null> {
  if (rows.length === 0) return [];

  const supabase = await createClient();
  if (!supabase) return null;

  const postIds = rows.map((post) => post.id);
  const authorIds = [...new Set(rows.map((post) => post.author_id))];
  const [profilesResult, countsResult, likesResult, bookmarksResult] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url")
        .in("id", authorIds),
      supabase
        .from("post_engagement_counts")
        .select("post_id, like_count, comment_count")
        .in("post_id", postIds),
      viewerId
        ? supabase.from("likes").select("post_id").eq("user_id", viewerId).in("post_id", postIds)
        : Promise.resolve({ data: [], error: null }),
      viewerId
        ? supabase.from("bookmarks").select("post_id").eq("user_id", viewerId).in("post_id", postIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

  if (profilesResult.error || countsResult.error || likesResult.error || bookmarksResult.error) {
    return null;
  }

  const profiles = new Map(
    ((profilesResult.data ?? []) as PostAuthor[]).map((profile) => [profile.id, profile]),
  );
  const counts = new Map(
    ((countsResult.data ?? []) as EngagementRow[]).map((row) => [row.post_id, row]),
  );
  const likedIds = new Set(
    ((likesResult.data ?? []) as { post_id: string }[]).map((row) => row.post_id),
  );
  const bookmarkedIds = new Set(
    ((bookmarksResult.data ?? []) as { post_id: string }[]).map((row) => row.post_id),
  );

  return rows.map((post) => {
    const engagement = counts.get(post.id);
    return {
      ...post,
      author: profiles.get(post.author_id) ?? null,
      like_count: Number(engagement?.like_count ?? 0),
      comment_count: Number(engagement?.comment_count ?? 0),
      liked_by_viewer: likedIds.has(post.id),
      bookmarked_by_viewer: bookmarkedIds.has(post.id),
    };
  });
}

export async function getPublishedPosts(
  viewerId: string | null,
  offset = 0,
): Promise<FeedResult> {
  const supabase = await createClient();
  if (!supabase) return { posts: [], state: "unconfigured", hasMore: false };

  const { data, error } = await supabase
    .from("posts")
    .select(postColumns)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .range(offset, offset + FEED_PAGE_SIZE);

  if (error) return { posts: [], state: "error", hasMore: false };

  const rows = (data ?? []) as PostRow[];
  const hasMore = rows.length > FEED_PAGE_SIZE;
  const posts = await hydratePosts(rows.slice(0, FEED_PAGE_SIZE), viewerId);
  return posts
    ? { posts, state: "ready", hasMore }
    : { posts: [], state: "error", hasMore: false };
}

export async function getTrendingPosts(viewerId: string | null): Promise<Post[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  let { data, error } = await supabase
    .from("posts")
    .select(postColumns)
    .eq("status", "published")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) return [];
  if (!data?.length) {
    const fallback = await supabase
      .from("posts")
      .select(postColumns)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(60);
    data = fallback.data;
    error = fallback.error;
  }
  if (error) return [];
  const rows = (data ?? []) as PostRow[];
  const hydrated = await hydratePosts(rows, viewerId);
  if (!hydrated) return [];

  return hydrated
    .sort((first, second) => {
      const firstScore = first.like_count * 2 + first.comment_count * 3;
      const secondScore = second.like_count * 2 + second.comment_count * 3;
      return secondScore - firstScore || second.created_at.localeCompare(first.created_at);
    })
    .slice(0, 5);
}

export const getPublishedPost = cache(
  async (slug: string): Promise<PostResult> => {
    const supabase = await createClient();
    if (!supabase) return { post: null, state: "unconfigured" };

    const { data, error } = await supabase
      .from("posts")
      .select(postColumns)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) return { post: null, state: "error" };
    if (!data) return { post: null, state: "ready" };

    const [post] = (await hydratePosts([data as PostRow], null)) ?? [];
    return post ? { post, state: "ready" } : { post: null, state: "error" };
  },
);

export async function getPostActions(postId: string, viewerId: string | null) {
  const supabase = await createClient();
  if (!supabase || !viewerId) {
    return { liked: false, bookmarked: false };
  }

  const [likeResult, bookmarkResult] = await Promise.all([
    supabase
      .from("likes")
      .select("post_id")
      .eq("post_id", postId)
      .eq("user_id", viewerId)
      .maybeSingle(),
    supabase
      .from("bookmarks")
      .select("post_id")
      .eq("post_id", postId)
      .eq("user_id", viewerId)
      .maybeSingle(),
  ]);

  return {
    liked: Boolean(likeResult.data),
    bookmarked: Boolean(bookmarkResult.data),
  };
}

export async function getProfilePosts(
  authorId: string,
  viewerId: string | null,
  options: { status: "draft" | "published"; type?: "article" | "yapping" },
): Promise<Post[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  let query = supabase
    .from("posts")
    .select(postColumns)
    .eq("author_id", authorId)
    .eq("status", options.status)
    .order("created_at", { ascending: false })
    .limit(100);
  if (options.type) query = query.eq("type", options.type);

  const { data, error } = await query;
  if (error || !data?.length) return [];
  return (await hydratePosts(data as PostRow[], viewerId)) ?? [];
}

export async function getPostsByIds(
  postIds: string[],
  viewerId: string,
): Promise<Post[]> {
  const supabase = await createClient();
  if (!supabase || postIds.length === 0) return [];

  const { data, error } = await supabase
    .from("posts")
    .select(postColumns)
    .in("id", postIds)
    .eq("status", "published");
  if (error || !data?.length) return [];

  const hydrated = await hydratePosts(data as PostRow[], viewerId);
  if (!hydrated) return [];
  const byId = new Map(hydrated.map((post) => [post.id, post]));
  return postIds.map((id) => byId.get(id)).filter((post): post is Post => Boolean(post));
}

export async function getPostComments(
  postId: string,
  offset = 0,
): Promise<CommentPage> {
  const supabase = await createClient();
  if (!supabase) return { comments: [], hasMore: false };

  const { data, error } = await supabase
    .from("comments")
    .select("id, post_id, user_id, content, created_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: false })
    .range(offset, offset + COMMENT_PAGE_SIZE);

  if (error || !data?.length) return { comments: [], hasMore: false };

  const hasMore = data.length > COMMENT_PAGE_SIZE;
  const comments = data.slice(0, COMMENT_PAGE_SIZE) as Omit<Comment, "author">[];
  const userIds = [...new Set(comments.map((comment) => comment.user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, full_name, avatar_url")
    .in("id", userIds);
  const profileMap = new Map(
    ((profiles ?? []) as PostAuthor[]).map((profile) => [profile.id, profile]),
  );

  return {
    comments: comments.map((comment) => ({
      ...comment,
      author: profileMap.get(comment.user_id) ?? null,
    })),
    hasMore,
  };
}

export async function getPostForEditor(postId: string): Promise<Post | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("posts")
    .select(postColumns)
    .eq("id", postId)
    .maybeSingle();

  if (error || !data) return null;

  const row = data as PostRow;
  return {
    ...row,
    author: null,
    like_count: 0,
    comment_count: 0,
    liked_by_viewer: false,
    bookmarked_by_viewer: false,
  };
}
