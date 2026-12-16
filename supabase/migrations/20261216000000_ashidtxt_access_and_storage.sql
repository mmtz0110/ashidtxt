create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, full_name, avatar_url, role)
  values (
    new.id,
    'reader_' || replace(new.id::text, '-', ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    'reader'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

insert into public.profiles (id, username, full_name, avatar_url, role)
select
  users.id,
  'reader_' || replace(users.id::text, '-', ''),
  coalesce(users.raw_user_meta_data ->> 'full_name', users.raw_user_meta_data ->> 'name'),
  users.raw_user_meta_data ->> 'avatar_url',
  'reader'
from auth.users as users
on conflict (id) do nothing;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop policy if exists "Hanya admin/author yang bisa membuat post" on public.posts;
drop policy if exists "Admins can create posts" on public.posts;
drop policy if exists "Admins can read all posts" on public.posts;
drop policy if exists "Admins can update posts" on public.posts;
drop policy if exists "Admins can delete posts" on public.posts;
create policy "Admins can create posts"
  on public.posts for insert to authenticated
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

create policy "Admins can read all posts"
  on public.posts for select to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

create policy "Admins can update posts"
  on public.posts for update to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

create policy "Admins can delete posts"
  on public.posts for delete to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

create or replace view public.post_engagement_counts
with (security_invoker = false)
as
select
  posts.id as post_id,
  (select count(*) from public.likes where likes.post_id = posts.id) as like_count,
  (select count(*) from public.comments where comments.post_id = posts.id) as comment_count
from public.posts
where posts.status = 'published';

grant select on public.post_engagement_counts to anon, authenticated;

create table if not exists public.bookmarks (
  user_id uuid references public.profiles(id) on delete cascade not null,
  post_id uuid references public.posts(id) on delete cascade not null,
  created_at timestamptz default now(),
  primary key (user_id, post_id)
);

alter table public.bookmarks enable row level security;

drop policy if exists "Users can read their bookmarks" on public.bookmarks;
drop policy if exists "Users can add their bookmarks" on public.bookmarks;
drop policy if exists "Users can remove their bookmarks" on public.bookmarks;
create policy "Users can read their bookmarks"
  on public.bookmarks for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their bookmarks"
  on public.bookmarks for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can remove their bookmarks"
  on public.bookmarks for delete to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'posted_image',
  'posted_image',
  true,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 6291456,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload posted images" on storage.objects;
drop policy if exists "Admins can update posted images" on storage.objects;
drop policy if exists "Admins can delete posted images" on storage.objects;
create policy "Admins can upload posted images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'posted_image'
    and exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

create policy "Admins can update posted images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'posted_image'
    and exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  )
  with check (
    bucket_id = 'posted_image'
    and exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

create policy "Admins can delete posted images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'posted_image'
    and exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );
