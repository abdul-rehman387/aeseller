-- 1. Blog posts written in the admin panel (/insights/<slug>).
-- 2. Pictures and documents in portal chats (private files, only that chat's client and admins).

------------------------------------------------------------------------------------------
-- 1. Blog
------------------------------------------------------------------------------------------
create table if not exists public.blog_posts (
  id               bigint generated always as identity primary key,
  slug             text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$' and slug <> 'post'),
  title            text not null check (char_length(trim(title)) between 5 and 140),
  excerpt          text not null check (char_length(trim(excerpt)) between 10 and 300),
  meta_description text check (char_length(meta_description) <= 160),
  body             text not null check (char_length(body) between 50 and 60000),
  category         text not null default 'Web' check (category in ('AI', 'Mobile', 'Web', 'Cloud', 'Business', 'Marketing')),
  cover_url        text check (cover_url ~ '^https://' and char_length(cover_url) <= 500),
  author_name      text check (char_length(author_name) <= 80),
  read_minutes     integer generated always as (greatest(1, round(coalesce(array_length(regexp_split_to_array(trim(body), '\s+'), 1), 0) / 200.0)::int)) stored,
  status           text not null default 'draft' check (status in ('draft', 'published')),
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists blog_posts_published_idx on public.blog_posts (status, published_at desc);

create or replace function public.blog_posts_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists blog_posts_touch on public.blog_posts;
create trigger blog_posts_touch before insert or update on public.blog_posts
  for each row execute function public.blog_posts_touch();

alter table public.blog_posts enable row level security;
drop policy if exists "blog: public read published" on public.blog_posts;
create policy "blog: public read published" on public.blog_posts
  for select to anon, authenticated using (status = 'published' or public.is_admin());
drop policy if exists "blog: admin write" on public.blog_posts;
create policy "blog: admin write" on public.blog_posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on table public.blog_posts from anon, authenticated;
grant select on table public.blog_posts to anon;
grant select, insert, update, delete on table public.blog_posts to authenticated;

------------------------------------------------------------------------------------------
-- 2. Chat attachments: chat-files/<lead id>/<file>
------------------------------------------------------------------------------------------
alter table public.lead_messages
  add column if not exists file_path text,
  add column if not exists file_name text check (char_length(file_name) <= 200),
  add column if not exists file_type text check (char_length(file_type) <= 120),
  add column if not exists file_size integer check (file_size between 0 and 10485760);

-- A message may be only a file; a file must sit in this chat's own folder.
alter table public.lead_messages drop constraint if exists lead_messages_body_check;
alter table public.lead_messages drop constraint if exists lead_messages_body_or_file;
alter table public.lead_messages add constraint lead_messages_body_or_file check (
  char_length(body) <= 5000
  and (char_length(trim(body)) >= 1 or file_path is not null)
  and (file_path is null or (file_path like lead_id::text || '/%' and file_path !~ '\.\.' and file_name is not null))
);

/** May the signed-in user see this chat's files? (folder name = lead id) */
create or replace function public.can_use_chat(p_lead text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or exists (select 1 from public.leads where id::text = p_lead and user_id = auth.uid());
$$;
revoke all on function public.can_use_chat(text) from public, anon;
grant execute on function public.can_use_chat(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-files', 'chat-files', false, 10485760, array[
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'application/pdf', 'text/plain', 'text/csv',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip', 'application/x-zip-compressed'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "chat files: read" on storage.objects;
create policy "chat files: read" on storage.objects
  for select to authenticated using (bucket_id = 'chat-files' and public.can_use_chat((storage.foldername(name))[1]));
drop policy if exists "chat files: add" on storage.objects;
create policy "chat files: add" on storage.objects
  for insert to authenticated with check (bucket_id = 'chat-files' and public.can_use_chat((storage.foldername(name))[1]));
drop policy if exists "chat files: admin delete" on storage.objects;
create policy "chat files: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'chat-files' and public.is_admin());
