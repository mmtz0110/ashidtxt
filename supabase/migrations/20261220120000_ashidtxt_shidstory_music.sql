alter table public.posts
  add column if not exists music_provider text,
  add column if not exists music_url text,
  add column if not exists music_title text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'posts_music_provider_valid'
      and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts
      add constraint posts_music_provider_valid
      check (music_provider is null or music_provider in ('spotify', 'youtube')) not valid;
  end if;
end;
$$;
