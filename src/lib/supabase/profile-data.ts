import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { AuthorApplication, CommentActivity, Notification, Profile } from "@/lib/types";
import { getPostsByIds } from "@/lib/supabase/posts";

const profileColumns = "id, username, full_name, avatar_url, bio, website_url, role, created_at";

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select(profileColumns)
    .eq("username", username.toLowerCase())
    .maybeSingle();
  return error ? null : (data as Profile | null);
}

export async function getUserBookmarks(userId: string, viewerId: string) {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("bookmarks")
    .select("post_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error || !data?.length) return [];
  return getPostsByIds(data.map((row) => row.post_id), viewerId);
}

export async function getUserLikes(userId: string, viewerId: string) {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("likes")
    .select("post_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error || !data?.length) return [];
  return getPostsByIds(data.map((row) => row.post_id), viewerId);
}

export async function getUserCommentActivity(userId: string): Promise<CommentActivity[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data: comments, error } = await supabase
    .from("comments")
    .select("id, post_id, content, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error || !comments?.length) return [];

  const postIds = [...new Set(comments.map((comment) => comment.post_id))];
  const { data: posts } = await supabase
    .from("posts")
    .select("id, slug, title, type")
    .in("id", postIds)
    .eq("status", "published");
  const postMap = new Map((posts ?? []).map((post) => [post.id, post]));

  return comments.flatMap((comment) => {
    const post = postMap.get(comment.post_id);
    return post
      ? [{
          id: comment.id,
          content: comment.content,
          created_at: comment.created_at,
          post: { slug: post.slug, title: post.title, type: post.type as "article" | "yapping" },
        }]
      : [];
  });
}

export async function getOwnAuthorApplication(userId: string): Promise<AuthorApplication | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("author_applications")
    .select("id, user_id, message, status, created_at, reviewed_at, reviewer_id")
    .eq("user_id", userId)
    .eq("status", "pending")
    .maybeSingle();
  return (data as AuthorApplication | null) ?? null;
}

export async function getPendingAuthorApplications(): Promise<AuthorApplication[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("author_applications")
    .select("id, user_id, message, status, created_at, reviewed_at, reviewer_id")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  if (error || !data?.length) return [];

  const applications = data as AuthorApplication[];
  const userIds = [...new Set(applications.map((application) => application.user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select(profileColumns)
    .in("id", userIds);
  const profileMap = new Map(
    ((profiles ?? []) as Profile[]).map((profile) => [profile.id, profile]),
  );
  return applications.map((application) => ({
    ...application,
    applicant: profileMap.get(application.user_id) ?? null,
  }));
}

export async function getUserNotifications(userId: string): Promise<Notification[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("id, user_id, application_id, kind, title, body, created_at, read_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  return error ? [] : ((data ?? []) as Notification[]);
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const supabase = await createClient();
  if (!supabase) return 0;
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}
