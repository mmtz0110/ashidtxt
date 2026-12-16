export type PostType = "article" | "yapping";
export type UserRole = "admin" | "author" | "reader";

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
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

export interface Post {
  id: string;
  author_id: string;
  type: PostType;
  title: string | null;
  slug: string;
  excerpt: string | null;
  content: string;
  banner_url: string | null;
  reading_time_minutes: number;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
  author: Profile | null;
  like_count: number;
  comment_count: number;
  liked_by_viewer: boolean;
  bookmarked_by_viewer: boolean;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author: Profile | null;
}