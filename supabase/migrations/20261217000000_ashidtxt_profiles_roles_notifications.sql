alter table public.profiles
  add column if not exists bio text,
  add column if not exists website_url text;

alter table public.posts
  add column if not exists tags text[] not null default '{}';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'posts_yapping_content_max_500'
      and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts
      add constraint posts_yapping_content_max_500
      check (type <> 'yapping' or char_length(content) <= 500) not valid;
  end if;
end;
$$;

create table if not exists public.author_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewer_id uuid references public.profiles(id) on delete set null,
  check (char_length(message) <= 500)
);

create unique index if not exists author_applications_one_pending_per_user
  on public.author_applications(user_id)
  where status = 'pending';

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.author_applications(id) on delete cascade,
  kind text not null check (
    kind in ('author_application', 'author_approved', 'author_rejected')
  ),
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, application_id, kind)
);

alter table public.author_applications enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Users can read own author applications" on public.author_applications;
drop policy if exists "Users can submit author applications" on public.author_applications;
drop policy if exists "Admins can read author applications" on public.author_applications;
create policy "Users can read own author applications"
  on public.author_applications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Admins can read author applications"
  on public.author_applications for select to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'admin'
    )
  );
create policy "Users can submit author applications"
  on public.author_applications for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_at is null
    and reviewer_id is null
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'reader'
    )
  );

drop policy if exists "Users can read own notifications" on public.notifications;
drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can read own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
-- Read state changes only through the narrow RPC below.

create or replace function public.notify_admins_of_author_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications(user_id, application_id, kind, title, body)
  select
    profiles.id,
    new.id,
    'author_application',
    'Permintaan Author baru',
    coalesce(nullif(new.message, ''), 'Pengguna meminta akses untuk menulis.')
  from public.profiles as profiles
  where profiles.role = 'admin'
  on conflict (user_id, application_id, kind) do nothing;

  return new;
end;
$$;

drop trigger if exists on_author_application_created on public.author_applications;
create trigger on_author_application_created
  after insert on public.author_applications
  for each row execute procedure public.notify_admins_of_author_application();

create or replace function public.review_author_application(
  p_application_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_application public.author_applications%rowtype;
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ) then
    raise exception 'not authorized';
  end if;

  select * into v_application
  from public.author_applications
  where id = p_application_id
  for update;

  if not found or v_application.status <> 'pending' then
    raise exception 'application is not pending';
  end if;

  update public.author_applications
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewed_at = now(),
      reviewer_id = (select auth.uid())
  where id = p_application_id;

  if p_approve then
    update public.profiles
    set role = 'author'
    where id = v_application.user_id and role = 'reader';

    insert into public.notifications(user_id, application_id, kind, title, body)
    values (
      v_application.user_id,
      v_application.id,
      'author_approved',
      'Permintaan Author diterima',
      'Akunmu sekarang dapat menerbitkan Karya dan Yapping.'
    )
    on conflict (user_id, application_id, kind) do nothing;
  else
    insert into public.notifications(user_id, application_id, kind, title, body)
    values (
      v_application.user_id,
      v_application.id,
      'author_rejected',
      'Permintaan Author belum diterima',
      'Kamu masih dapat membaca, menyukai, menyimpan, dan berkomentar.'
    )
    on conflict (user_id, application_id, kind) do nothing;
  end if;
end;
$$;

revoke execute on function public.review_author_application(uuid, boolean) from public, anon;
grant execute on function public.review_author_application(uuid, boolean) to authenticated;

create or replace function public.mark_own_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read_at = now()
  where user_id = (select auth.uid()) and read_at is null;
$$;

revoke execute on function public.mark_own_notifications_read() from public, anon;
grant execute on function public.mark_own_notifications_read() to authenticated;

create or replace function public.update_own_profile(
  p_full_name text,
  p_username text,
  p_bio text,
  p_website_url text,
  p_avatar_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_username text := lower(trim(coalesce(p_username, '')));
  v_full_name text := nullif(trim(coalesce(p_full_name, '')), '');
  v_bio text := nullif(trim(coalesce(p_bio, '')), '');
  v_website_url text := nullif(trim(coalesce(p_website_url, '')), '');
  v_old_avatar_url text;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if v_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'username must be 3-24 lowercase letters, digits, or underscores';
  end if;
  if char_length(coalesce(v_full_name, '')) > 80 then
    raise exception 'display name is too long';
  end if;
  if char_length(coalesce(v_bio, '')) > 160 then
    raise exception 'bio is too long';
  end if;
  if v_website_url is not null and v_website_url !~ '^https://[^[:space:]]+$' then
    raise exception 'website must use https';
  end if;

  select avatar_url into v_old_avatar_url
  from public.profiles
  where id = v_user_id;

  if not found then
    raise exception 'profile not found';
  end if;
  if p_avatar_url is distinct from v_old_avatar_url
    and p_avatar_url is not null
    and p_avatar_url not like ('%/storage/v1/object/public/posted_image/' || v_user_id::text || '/avatar-%')
  then
    raise exception 'avatar must be uploaded to your own profile folder';
  end if;

  update public.profiles
  set full_name = v_full_name,
      username = v_username,
      bio = v_bio,
      website_url = v_website_url,
      avatar_url = p_avatar_url
  where id = v_user_id;
end;
$$;

revoke execute on function public.update_own_profile(text, text, text, text, text) from public, anon;
grant execute on function public.update_own_profile(text, text, text, text, text) to authenticated;

drop policy if exists "Admins can create posts" on public.posts;
drop policy if exists "Admins can read all posts" on public.posts;
drop policy if exists "Admins can update posts" on public.posts;
drop policy if exists "Admins can delete posts" on public.posts;
drop policy if exists "Authors and admins can create posts" on public.posts;
drop policy if exists "Authors can read own posts" on public.posts;
drop policy if exists "Authors and admins can update posts" on public.posts;
drop policy if exists "Authors and admins can delete posts" on public.posts;

create policy "Authors and admins can create posts"
  on public.posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role in ('admin', 'author')
    )
  );
create policy "Authors can read own posts"
  on public.posts for select to authenticated
  using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'admin'
    )
  );
create policy "Authors and admins can update posts"
  on public.posts for update to authenticated
  using (
    (
      author_id = (select auth.uid())
      and exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role in ('admin', 'author')
      )
    )
    or exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'admin'
    )
  )
  with check (
    (
      author_id = (select auth.uid())
      and exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role in ('admin', 'author')
      )
    )
    or exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'admin'
    )
  );
create policy "Authors and admins can delete posts"
  on public.posts for delete to authenticated
  using (
    (
      author_id = (select auth.uid())
      and exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role in ('admin', 'author')
      )
    )
    or exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'admin'
    )
  );

drop policy if exists "Admins can upload posted images" on storage.objects;
drop policy if exists "Admins can update posted images" on storage.objects;
drop policy if exists "Admins can delete posted images" on storage.objects;
drop policy if exists "Users can upload to own posted image folder" on storage.objects;
drop policy if exists "Users can update own posted images" on storage.objects;
drop policy if exists "Users can delete own posted images" on storage.objects;
create policy "Users can upload to own posted image folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'posted_image'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Users can update own posted images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'posted_image'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role = 'admin'
      )
    )
  )
  with check (
    bucket_id = 'posted_image'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role = 'admin'
      )
    )
  );
create policy "Users can delete own posted images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'posted_image'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role = 'admin'
      )
    )
  );
