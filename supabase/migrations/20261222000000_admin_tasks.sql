-- Admin calendar: tasks and reminders. Only admins can see or change them.
create table if not exists public.admin_tasks (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 1 and 160),
  notes      text check (char_length(notes) <= 2000),
  due_date   date not null,
  due_time   time,
  done       boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists admin_tasks_due_idx on public.admin_tasks (due_date);
alter table public.admin_tasks enable row level security;
drop policy if exists "admin tasks: admins only" on public.admin_tasks;
create policy "admin tasks: admins only" on public.admin_tasks
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.admin_tasks from anon;
grant select, insert, update, delete on public.admin_tasks to authenticated;
