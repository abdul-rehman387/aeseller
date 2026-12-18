-- Marketplace: sellers (developers/agencies) publish a profile, portfolio and services;
-- buyers browse /marketplace and send requests. Contact details are shared between them:
--   * a seller's contact details are visible to any signed-in user (not to anonymous visitors/bots)
--   * a buyer's contact details go to the seller with each request
-- Sellers appear publicly only after an admin approves them.

------------------------------------------------------------------------------------------
-- seller_profiles: the public part of a seller
------------------------------------------------------------------------------------------
create table if not exists public.seller_profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  slug             text not null unique
                   check (slug ~ '^[a-z0-9][a-z0-9-]{2,39}$' and slug not in ('profile', 'new', 'edit', 'admin', 'search')),
  display_name     text not null check (char_length(display_name) between 2 and 80),
  headline         text check (char_length(headline) <= 120),
  bio              text check (char_length(bio) <= 4000),
  skills           text[] not null default '{}' check (cardinality(skills) <= 30),
  country          text check (char_length(country) <= 60),
  city             text check (char_length(city) <= 60),
  hourly_rate      numeric(10, 2) check (hourly_rate >= 0 and hourly_rate < 100000),
  currency         text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  years_experience int check (years_experience between 0 and 60),
  avatar_url       text check (char_length(avatar_url) <= 500),
  website          text check (char_length(website) <= 300),
  github           text check (char_length(github) <= 300),
  linkedin         text check (char_length(linkedin) <= 300),
  available        boolean not null default true,
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'hidden')),
  featured         boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists seller_profiles_status_idx on public.seller_profiles (status, featured desc, updated_at desc);

alter table public.seller_profiles enable row level security;

-- Only admins decide status/featured. A rejected seller who edits their profile is re-queued.
create or replace function public.protect_seller_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.featured := false;
    else
      new.id := old.id;
      new.featured := old.featured;
      new.status := case when old.status = 'rejected' then 'pending' else old.status end;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_seller_profile on public.seller_profiles;
create trigger protect_seller_profile
  before insert or update on public.seller_profiles
  for each row execute function public.protect_seller_profile();

drop policy if exists "seller_profiles: public approved, own, admin" on public.seller_profiles;
create policy "seller_profiles: public approved, own, admin" on public.seller_profiles
  for select to anon, authenticated
  using (status = 'approved' or id = auth.uid() or public.is_admin());

drop policy if exists "seller_profiles: create own" on public.seller_profiles;
create policy "seller_profiles: create own" on public.seller_profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "seller_profiles: update own or admin" on public.seller_profiles;
create policy "seller_profiles: update own or admin" on public.seller_profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "seller_profiles: delete own or admin" on public.seller_profiles;
create policy "seller_profiles: delete own or admin" on public.seller_profiles
  for delete to authenticated
  using (id = auth.uid() or public.is_admin());

grant select on table public.seller_profiles to anon, authenticated;
grant insert, update, delete on table public.seller_profiles to authenticated;

-- Is this seller publicly listed? (used by the policies below)
create or replace function public.seller_is_public(seller uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.seller_profiles where id = seller and status = 'approved');
$$;

grant execute on function public.seller_is_public(uuid) to anon, authenticated;

------------------------------------------------------------------------------------------
-- seller_contacts: shown only to signed-in users
------------------------------------------------------------------------------------------
create table if not exists public.seller_contacts (
  id          uuid primary key references public.seller_profiles (id) on delete cascade,
  email       text check (char_length(email) <= 200),
  phone       text check (char_length(phone) <= 40),
  whatsapp    text check (char_length(whatsapp) <= 40),
  updated_at  timestamptz not null default now()
);

alter table public.seller_contacts enable row level security;

drop policy if exists "seller_contacts: signed-in users see public sellers" on public.seller_contacts;
create policy "seller_contacts: signed-in users see public sellers" on public.seller_contacts
  for select to authenticated
  using (public.seller_is_public(id) or id = auth.uid() or public.is_admin());

drop policy if exists "seller_contacts: write own" on public.seller_contacts;
create policy "seller_contacts: write own" on public.seller_contacts
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "seller_contacts: update own or admin" on public.seller_contacts;
create policy "seller_contacts: update own or admin" on public.seller_contacts
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

revoke all on table public.seller_contacts from anon;
grant select, insert, update on table public.seller_contacts to authenticated;

------------------------------------------------------------------------------------------
-- portfolio_items
------------------------------------------------------------------------------------------
create table if not exists public.portfolio_items (
  id           bigint generated always as identity primary key,
  seller_id    uuid not null references public.seller_profiles (id) on delete cascade,
  title        text not null check (char_length(title) between 2 and 120),
  description  text check (char_length(description) <= 2000),
  image_url    text check (char_length(image_url) <= 500),
  link         text check (char_length(link) <= 300),
  tech         text[] not null default '{}' check (cardinality(tech) <= 15),
  sort         int not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists portfolio_items_seller_idx on public.portfolio_items (seller_id, sort, created_at);

alter table public.portfolio_items enable row level security;

drop policy if exists "portfolio_items: public, own, admin" on public.portfolio_items;
create policy "portfolio_items: public, own, admin" on public.portfolio_items
  for select to anon, authenticated
  using (public.seller_is_public(seller_id) or seller_id = auth.uid() or public.is_admin());

drop policy if exists "portfolio_items: add own (max 30)" on public.portfolio_items;
create policy "portfolio_items: add own (max 30)" on public.portfolio_items
  for insert to authenticated
  with check (
    seller_id = auth.uid()
    and (select count(*) from public.portfolio_items p where p.seller_id = auth.uid()) < 30
  );

drop policy if exists "portfolio_items: edit own or admin" on public.portfolio_items;
create policy "portfolio_items: edit own or admin" on public.portfolio_items
  for update to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists "portfolio_items: delete own or admin" on public.portfolio_items;
create policy "portfolio_items: delete own or admin" on public.portfolio_items
  for delete to authenticated
  using (seller_id = auth.uid() or public.is_admin());

grant select on table public.portfolio_items to anon, authenticated;
grant insert, update, delete on table public.portfolio_items to authenticated;

------------------------------------------------------------------------------------------
-- services
------------------------------------------------------------------------------------------
create table if not exists public.services (
  id             bigint generated always as identity primary key,
  seller_id      uuid not null references public.seller_profiles (id) on delete cascade,
  title          text not null check (char_length(title) between 3 and 120),
  description    text check (char_length(description) <= 3000),
  category       text check (char_length(category) <= 80),
  price_from     numeric(10, 2) check (price_from >= 0 and price_from < 10000000),
  currency       text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  delivery_days  int check (delivery_days between 1 and 365),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists services_seller_idx on public.services (seller_id);
create index if not exists services_category_idx on public.services (category) where active;

alter table public.services enable row level security;

drop policy if exists "services: public active, own, admin" on public.services;
create policy "services: public active, own, admin" on public.services
  for select to anon, authenticated
  using ((active and public.seller_is_public(seller_id)) or seller_id = auth.uid() or public.is_admin());

drop policy if exists "services: add own (max 20)" on public.services;
create policy "services: add own (max 20)" on public.services
  for insert to authenticated
  with check (
    seller_id = auth.uid()
    and (select count(*) from public.services s where s.seller_id = auth.uid()) < 20
  );

drop policy if exists "services: edit own or admin" on public.services;
create policy "services: edit own or admin" on public.services
  for update to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists "services: delete own or admin" on public.services;
create policy "services: delete own or admin" on public.services
  for delete to authenticated
  using (seller_id = auth.uid() or public.is_admin());

grant select on table public.services to anon, authenticated;
grant insert, update, delete on table public.services to authenticated;

------------------------------------------------------------------------------------------
-- service_requests: buyer -> seller, carrying the buyer's contact details
------------------------------------------------------------------------------------------
create table if not exists public.service_requests (
  id           bigint generated always as identity primary key,
  seller_id    uuid not null references public.seller_profiles (id) on delete cascade,
  service_id   bigint references public.services (id) on delete set null,
  buyer_id     uuid not null references auth.users (id) on delete cascade,
  buyer_name   text not null check (char_length(buyer_name) between 1 and 120),
  buyer_email  text not null check (char_length(buyer_email) between 3 and 200),
  buyer_phone  text check (char_length(buyer_phone) <= 40),
  budget       text check (char_length(budget) <= 80),
  message      text not null check (char_length(message) between 5 and 3000),
  status       text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at   timestamptz not null default now()
);

create index if not exists service_requests_seller_idx on public.service_requests (seller_id, created_at desc);
create index if not exists service_requests_buyer_idx on public.service_requests (buyer_id, created_at desc);

alter table public.service_requests enable row level security;

drop policy if exists "service_requests: buyer, seller, admin" on public.service_requests;
create policy "service_requests: buyer, seller, admin" on public.service_requests
  for select to authenticated
  using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

-- Buyers can send to approved sellers (not themselves), at most 20 requests a day.
drop policy if exists "service_requests: send" on public.service_requests;
create policy "service_requests: send" on public.service_requests
  for insert to authenticated
  with check (
    buyer_id = auth.uid()
    and seller_id <> auth.uid()
    and status = 'new'
    and public.seller_is_public(seller_id)
    and (select count(*) from public.service_requests r
          where r.buyer_id = auth.uid() and r.created_at > now() - interval '1 day') < 20
  );

drop policy if exists "service_requests: seller or admin updates status" on public.service_requests;
create policy "service_requests: seller or admin updates status" on public.service_requests
  for update to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists "service_requests: admin delete" on public.service_requests;
create policy "service_requests: admin delete" on public.service_requests
  for delete to authenticated
  using (public.is_admin());

revoke all on table public.service_requests from anon;
grant select, insert, delete on table public.service_requests to authenticated;
grant update (status) on table public.service_requests to authenticated;

------------------------------------------------------------------------------------------
-- Images: public bucket, each user writes only inside their own folder (<user id>/...)
------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketplace', 'marketplace', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "marketplace images: upload own folder" on storage.objects;
create policy "marketplace images: upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'marketplace' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "marketplace images: update own folder" on storage.objects;
create policy "marketplace images: update own folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'marketplace' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "marketplace images: delete own folder" on storage.objects;
create policy "marketplace images: delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'marketplace' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "marketplace images: list own folder" on storage.objects;
create policy "marketplace images: list own folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'marketplace' and (storage.foldername(name))[1] = auth.uid()::text);
