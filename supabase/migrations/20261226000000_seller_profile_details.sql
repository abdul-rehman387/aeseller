-- Fuller seller profiles: working hours, languages, education, certifications, employment history,
-- other experience, an intro video, a verified badge (admins only), service pictures, and reviews
-- from buyers the seller has worked with.

/** A list of at most 20 small entries (see src/pages/market/SellerDetails.jsx for the fields). */
create or replace function public.is_profile_list(v jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'array' then jsonb_array_length(v) <= 20 and length(v::text) <= 30000 else false end;
$$;

alter table public.seller_profiles
  add column if not exists verified       boolean not null default false,
  add column if not exists hours_per_week text check (char_length(hours_per_week) <= 60),
  add column if not exists response_time  text check (char_length(response_time) <= 60),
  add column if not exists timezone       text check (char_length(timezone) <= 60),
  add column if not exists video_url      text check (char_length(video_url) <= 300),
  add column if not exists languages      jsonb not null default '[]' check (public.is_profile_list(languages)),
  add column if not exists education      jsonb not null default '[]' check (public.is_profile_list(education)),
  add column if not exists certifications jsonb not null default '[]' check (public.is_profile_list(certifications)),
  add column if not exists employment     jsonb not null default '[]' check (public.is_profile_list(employment)),
  add column if not exists experience     jsonb not null default '[]' check (public.is_profile_list(experience));

-- A new or changed picture goes through the same admin check as the rest of the service.
alter table public.services add column if not exists image_url text check (char_length(image_url) <= 500);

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
      new.status := 'approved';
      new.featured := false;
      new.verified := false;
    else
      new.id := old.id;
      new.featured := old.featured;
      new.status := old.status;
      new.verified := old.verified;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

------------------------------------------------------------------------------------------
-- Reviews: one per request, only by the buyer who sent it, once the seller has answered
------------------------------------------------------------------------------------------
create table if not exists public.seller_reviews (
  request_id  bigint primary key references public.service_requests (id) on delete cascade,
  seller_id   uuid not null references public.seller_profiles (id) on delete cascade,
  buyer_id    uuid not null references auth.users (id) on delete cascade,
  author_name text not null,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 2000),
  created_at  timestamptz not null default now()
);
create index if not exists seller_reviews_seller_idx on public.seller_reviews (seller_id);
alter table public.seller_reviews enable row level security;

create or replace function public.seller_reviews_fill()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.service_requests;
begin
  select * into r from public.service_requests where id = case when tg_op = 'UPDATE' then old.request_id else new.request_id end;
  new.request_id := r.id;
  new.seller_id := r.seller_id;
  new.buyer_id := r.buyer_id;
  new.created_at := case when tg_op = 'UPDATE' then old.created_at else now() end;
  -- First name and initial only: this is shown publicly.
  new.author_name := split_part(trim(r.buyer_name), ' ', 1)
    || coalesce(' ' || nullif(left(split_part(trim(r.buyer_name), ' ', 2), 1), '') || '.', '');
  return new;
end;
$$;
drop trigger if exists seller_reviews_fill on public.seller_reviews;
create trigger seller_reviews_fill before insert or update on public.seller_reviews
  for each row execute function public.seller_reviews_fill();

drop policy if exists "seller_reviews: own or admin read" on public.seller_reviews;
create policy "seller_reviews: own or admin read" on public.seller_reviews
  for select to authenticated using (buyer_id = auth.uid() or public.is_admin());
drop policy if exists "seller_reviews: buyer writes" on public.seller_reviews;
create policy "seller_reviews: buyer writes" on public.seller_reviews
  for insert to authenticated with check (
    buyer_id = auth.uid()
    and exists (select 1 from public.service_requests r
                where r.id = request_id and r.buyer_id = auth.uid() and r.status in ('contacted', 'closed')));
drop policy if exists "seller_reviews: buyer edits" on public.seller_reviews;
create policy "seller_reviews: buyer edits" on public.seller_reviews
  for update to authenticated using (buyer_id = auth.uid()) with check (buyer_id = auth.uid());
drop policy if exists "seller_reviews: own or admin delete" on public.seller_reviews;
create policy "seller_reviews: own or admin delete" on public.seller_reviews
  for delete to authenticated using (buyer_id = auth.uid() or public.is_admin());
revoke all on public.seller_reviews from anon;
grant select, insert, update, delete on public.seller_reviews to authenticated;

/**
 * Public track record of a live seller: work that buyers reviewed, and totals. Requests a
 * seller merely marked as closed are not counted, because nobody confirmed them. Shows no buyer
 * contact details, messages or budgets.
 */
create or replace function public.seller_record(p_seller uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when public.seller_is_public(p_seller) or p_seller = auth.uid() or public.is_admin() then jsonb_build_object(
    'sold',   (select count(*) from public.order_items i
                 join public.orders o on o.id = i.order_id and o.status = 'completed'
                 join public.products p on p.id = i.product_id and p.seller_id = p_seller),
    'rating', (select round(avg(rating), 1) from public.seller_reviews where seller_id = p_seller),
    'reviews', (select count(*) from public.seller_reviews where seller_id = p_seller),
    'history', coalesce((
      select jsonb_agg(h order by h.started desc) from (
        select r.id, coalesce(s.title, 'Custom project') as title, s.category, r.created_at as started,
               v.rating, v.comment, v.author_name as author
          from public.service_requests r
          left join public.services s on s.id = r.service_id and s.status = 'approved'
          join public.seller_reviews v on v.request_id = r.id
         where r.seller_id = p_seller
         order by r.created_at desc
         limit 100) h), '[]'::jsonb)
  ) end;
$$;
revoke all on function public.seller_record(uuid) from public;
grant execute on function public.seller_record(uuid) to anon, authenticated;
