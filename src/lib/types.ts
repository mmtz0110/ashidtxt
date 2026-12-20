export type PostType = "article" | "yapping";
export type UserRole = "admin" | "author" | "reader";

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  website_url: string | null;
  role: UserRole;
  created_at: string;
}

export interface Viewer {
  id: string;
  email: string | null;
  fullName: string;
  username: string | null;
  avatarUrl: string | null;
  role: UserRole | null;
}

export type PostAuthor = Pick<Profile, "id" | "username" | "full_name" | "avatar_url">;

export interface Post {
  id: string;
  author_id: string;
  type: PostType;
  title: string | null;
  slug: string;
  excerpt: string | null;
  content: string;
  banner_url: string | null;
  music_provider: "spotify" | "youtube" | null;
  music_url: string | null;
  music_title: string | null;
  reading_time_minutes: number;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
  author: PostAuthor | null;
  like_count: number;
  comment_count: number;
  tags: string[];
  liked_by_viewer: boolean;
  bookmarked_by_viewer: boolean;
}

export interface AuthorApplication {
  id: string;
  user_id: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
  reviewer_id: string | null;
  applicant?: Profile | null;
}

export interface Notification {
  id: string;
  user_id: string;
  application_id: string | null;
  kind: "author_application" | "author_approved" | "author_rejected";
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface CommentActivity {
  id: string;
  content: string;
  created_at: string;
  post: { slug: string; title: string | null; type: PostType } | null;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author: PostAuthor | null;
}
