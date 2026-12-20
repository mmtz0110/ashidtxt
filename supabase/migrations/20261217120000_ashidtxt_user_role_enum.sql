do $$
begin
  create type public.user_role as enum ('admin', 'author', 'reader');
exception
  when duplicate_object then null;
end;
$$;

-- Policies that inspect profiles.role hold a dependency on its text type.
drop policy if exists "Admins can read author applications" on public.author_applications;
drop policy if exists "Users can submit author applications" on public.author_applications;
drop policy if exists "Authors and admins can create posts" on public.posts;
drop policy if exists "Authors can read own posts" on public.posts;
drop policy if exists "Authors and admins can update posts" on public.posts;
drop policy if exists "Authors and admins can delete posts" on public.posts;
drop policy if exists "Users can upload to own posted image folder" on storage.objects;
drop policy if exists "Users can update own posted images" on storage.objects;
drop policy if exists "Users can delete own posted images" on storage.objects;

do $$
declare
  v_policy record;
begin
  for v_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and cmd in ('UPDATE', 'ALL')
  loop
    execute format('drop policy %I on public.profiles', v_policy.policyname);
  end loop;
end;
$$;

do $$
declare
  v_type_name text;
  v_constraint record;
begin
  select namespace.nspname || '.' || type.typname
    into v_type_name
  from pg_attribute as attribute
  join pg_type as type on type.oid = attribute.atttypid
  join pg_namespace as namespace on namespace.oid = type.typnamespace
  where attribute.attrelid = 'public.profiles'::regclass
    and attribute.attname = 'role'
    and not attribute.attisdropped;

  for v_constraint in
    select constraint_row.conname
    from pg_constraint as constraint_row
    where constraint_row.conrelid = 'public.profiles'::regclass
      and constraint_row.contype = 'c'
      and pg_get_constraintdef(constraint_row.oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', v_constraint.conname);
  end loop;

  if v_type_name <> 'public.user_role' then
    alter table public.profiles alter column role drop default;

    -- Unknown legacy values become the least privileged role before conversion.
    update public.profiles
    set role = 'reader'
    where role::text not in ('admin', 'author', 'reader');

    alter table public.profiles
      alter column role type public.user_role
      using role::text::public.user_role;
  end if;

  alter table public.profiles alter column role set default 'reader'::public.user_role;
end;
$$;

grant usage on type public.user_role to anon, authenticated;

-- Role changes go through the admin review function or trusted SQL only.
revoke update on public.profiles from anon, authenticated;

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
