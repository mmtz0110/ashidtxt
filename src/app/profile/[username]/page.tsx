import { notFound } from "next/navigation";
import { ProfileDashboard } from "@/components/profile/ProfileDashboard";
import { hasPublishingRole } from "@/lib/access";
import { getProfilePosts } from "@/lib/supabase/posts";
import {
  getOwnAuthorApplication,
  getProfileByUsername,
  getUserBookmarks,
  getUserCommentActivity,
  getUserLikes,
} from "@/lib/supabase/profile-data";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [profile, viewer] = await Promise.all([
    getProfileByUsername(username),
    getViewer(),
  ]);
  if (!profile) notFound();

  const isOwner = viewer?.id === profile.id;
  const authorMode = hasPublishingRole(profile.role);
  const viewingId = viewer?.id ?? null;
  const [articles, yappings, drafts, bookmarks, likes, comments, application] = await Promise.all([
    authorMode
      ? getProfilePosts(profile.id, viewingId, { status: "published", type: "article" })
      : Promise.resolve([]),
    authorMode
      ? getProfilePosts(profile.id, viewingId, { status: "published", type: "yapping" })
      : Promise.resolve([]),
    isOwner && authorMode
      ? getProfilePosts(profile.id, profile.id, { status: "draft" })
      : Promise.resolve([]),
    isOwner ? getUserBookmarks(profile.id, profile.id) : Promise.resolve([]),
    isOwner && profile.role === "reader"
      ? getUserLikes(profile.id, profile.id)
      : Promise.resolve([]),
    isOwner && profile.role === "reader"
      ? getUserCommentActivity(profile.id)
      : Promise.resolve([]),
    isOwner && profile.role === "reader"
      ? getOwnAuthorApplication(profile.id)
      : Promise.resolve(null),
  ]);

  return (
    <ProfileDashboard
      application={application}
      articles={articles}
      bookmarks={bookmarks}
      comments={comments}
      drafts={drafts}
      isOwner={isOwner}
      likes={likes}
      profile={profile}
      viewer={viewer}
      yappings={yappings}
    />
  );
}
