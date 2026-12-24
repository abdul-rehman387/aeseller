-- Scheduled blog posts: a published post with a future published_at stays hidden from visitors
-- (and from the build, which reads as a visitor) until that time. Admins still see every post.
drop policy if exists "blog: public read published" on public.blog_posts;
create policy "blog: public read published" on public.blog_posts
  for select to anon, authenticated
  using ((status = 'published' and published_at <= now()) or public.is_admin());

-- Visitors list and open posts by publish date.
create index if not exists blog_posts_live_idx on public.blog_posts (published_at desc) where status = 'published';
