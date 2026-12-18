-- Client portal + admin panel.
--   profiles       one row per login (auth.users), role 'user' or 'admin'
--   leads          (from 20261217000000) gains user_id, status, admin_note
--   lead_messages  conversation thread on a lead between the client and AE Seller admins
--
-- Access rules (Row Level Security):
--   * a signed-in client sees and edits only their own profile, leads and threads
--   * admins see and manage everything
--   * nobody can make themselves an admin; only an existing admin (or the SQL editor) can
-- The first admin is promoted at the bottom of this file.

------------------------------------------------------------------------------------------
-- profiles
------------------------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text check (char_length(full_name) <= 120),
  username    text unique check (username ~ '^[a-z0-9_.]{3,30}$'),
  phone       text check (char_length(phone) <= 40),
  company     text check (char_length(company) <= 120),
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile for every new login, from the sign-up form's metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uname text := nullif(lower(trim(new.raw_user_meta_data ->> 'username')), '');
begin
  -- A taken or invalid username must not block sign-up: store none, user can set it later.
  if uname is not null and (uname !~ '^[a-z0-9_.]{3,30}$'
      or exists (select 1 from public.profiles where username = uname)) then
    uname := null;
  end if;
  insert into public.profiles (id, email, full_name, username, phone)
  values (
    new.id,
    new.email,
    left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120),
    uname,
    left(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), 40)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in step with the login email.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email, updated_at = now() where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Logins created before this migration get a profile too.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Non-admins cannot change role, email or id, even on their own row.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin() then
    new.role := old.role;
    new.email := old.email;
    new.id := old.id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_columns on public.profiles;
create trigger protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: update own or admin" on public.profiles;
create policy "profiles: update own or admin" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

revoke all on table public.profiles from anon;
grant select, update on table public.profiles to authenticated;

-- Sign in with a username: returns the email to use for the password login.
create or replace function public.login_email(identifier text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when position('@' in identifier) > 0 then lower(trim(identifier))
    else (select email from public.profiles where username = lower(trim(identifier)))
  end;
$$;

create or replace function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(trim(name)) ~ '^[a-z0-9_.]{3,30}$'
     and not exists (select 1 from public.profiles where username = lower(trim(name)));
$$;

revoke all on function public.login_email(text) from public;
revoke all on function public.username_available(text) from public;
grant execute on function public.login_email(text) to anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.is_admin() to authenticated;

------------------------------------------------------------------------------------------
-- leads: link to a login, track status
------------------------------------------------------------------------------------------
alter table public.leads
  add column if not exists user_id    uuid references auth.users (id) on delete set null,
  add column if not exists status     text not null default 'new',
  add column if not exists admin_note text check (char_length(admin_note) <= 5000),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_status_check') then
    alter table public.leads
      add constraint leads_status_check check (status in ('new', 'read', 'replied', 'closed'));
  end if;
end $$;

create index if not exists leads_user_id_idx on public.leads (user_id);
create index if not exists leads_status_idx on public.leads (status);

drop policy if exists "leads: read own or admin" on public.leads;
create policy "leads: read own or admin" on public.leads
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "leads: admin update" on public.leads;
create policy "leads: admin update" on public.leads
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "leads: admin delete" on public.leads;
create policy "leads: admin delete" on public.leads
  for delete to authenticated
  using (public.is_admin());

-- New leads are only written by the `lead` Edge Function (secret key), never from the browser.
grant select, update, delete on table public.leads to authenticated;

------------------------------------------------------------------------------------------
-- lead_messages: the conversation on a lead
------------------------------------------------------------------------------------------
create table if not exists public.lead_messages (
  id          bigint generated always as identity primary key,
  lead_id     bigint not null references public.leads (id) on delete cascade,
  sender_id   uuid references auth.users (id) on delete set null,
  from_admin  boolean not null default false,
  body        text not null check (char_length(body) between 1 and 5000),
  created_at  timestamptz not null default now()
);

create index if not exists lead_messages_lead_id_idx on public.lead_messages (lead_id, created_at);

alter table public.lead_messages enable row level security;

drop policy if exists "lead_messages: read own lead or admin" on public.lead_messages;
create policy "lead_messages: read own lead or admin" on public.lead_messages
  for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.leads l where l.id = lead_id and l.user_id = auth.uid())
  );

drop policy if exists "lead_messages: post on own lead or as admin" on public.lead_messages;
create policy "lead_messages: post on own lead or as admin" on public.lead_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      (from_admin and public.is_admin())
      or (not from_admin
          and exists (select 1 from public.leads l where l.id = lead_id and l.user_id = auth.uid()))
    )
  );

drop policy if exists "lead_messages: admin delete" on public.lead_messages;
create policy "lead_messages: admin delete" on public.lead_messages
  for delete to authenticated
  using (public.is_admin());

revoke all on table public.lead_messages from anon;
grant select, insert, delete on table public.lead_messages to authenticated;

-- A reply moves the lead along: admin reply -> 'replied', client reply -> back to 'new'.
create or replace function public.touch_lead_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.leads
     set status = case when new.from_admin then 'replied' else 'new' end,
         updated_at = now()
   where id = new.lead_id;
  return new;
end;
$$;

drop trigger if exists touch_lead_on_message on public.lead_messages;
create trigger touch_lead_on_message
  after insert on public.lead_messages
  for each row execute function public.touch_lead_on_message();

------------------------------------------------------------------------------------------
-- First admins: these logins, if they already exist.
-- Create it first in Supabase > Authentication > Users > Add user (tick "Auto Confirm"),
-- or run this line again in the SQL editor after creating it.
------------------------------------------------------------------------------------------
update public.profiles set role = 'admin'
 where lower(email) in ('contact@aeseller.com', 'arofficial2u@gmail.com');
