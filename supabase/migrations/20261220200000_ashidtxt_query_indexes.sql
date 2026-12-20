create index if not exists posts_published_created_at_idx
  on public.posts (created_at desc)
  where status = 'published';

create index if not exists posts_author_status_created_at_idx
  on public.posts (author_id, status, created_at desc);

create index if not exists comments_post_created_at_idx
  on public.comments (post_id, created_at desc);

create index if not exists comments_user_created_at_idx
  on public.comments (user_id, created_at desc);

create index if not exists likes_post_user_idx
  on public.likes (post_id, user_id);

create index if not exists bookmarks_user_created_at_idx
  on public.bookmarks (user_id, created_at desc);
