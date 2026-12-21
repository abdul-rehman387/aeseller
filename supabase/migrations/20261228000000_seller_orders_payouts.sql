-- 1. Sellers see each order of their products (item, amount, buyer's name).
-- 2. Sellers save where their earnings should be paid (bank account, PayPal...).
-- 3. New accounts get a username made from their email.

------------------------------------------------------------------------------------------
-- 1. Orders of a seller
------------------------------------------------------------------------------------------
-- Keep the seller on the order line, so a sale stays theirs even if the product is removed later.
alter table public.order_items
  add column if not exists seller_id uuid references public.seller_profiles (id) on delete set null;
create index if not exists order_items_seller_idx on public.order_items (seller_id);

update public.order_items i set seller_id = p.seller_id
  from public.products p
 where p.id = i.product_id and i.seller_id is null and p.seller_id is not null;

create or replace function public.order_items_seller() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.seller_id := (select seller_id from public.products where id = new.product_id);
  return new;
end $$;
revoke all on function public.order_items_seller() from public, anon, authenticated;
drop trigger if exists order_items_seller on public.order_items;
create trigger order_items_seller before insert on public.order_items
  for each row execute function public.order_items_seller();

-- The buyer's name is included; their email, phone and note stay with AE Seller.
drop function if exists public.my_sales();
create function public.my_sales()
returns table (item_id bigint, order_no bigint, created_at timestamptz, completed_at timestamptz, status text,
               product_id uuid, title text, price numeric, currency text, buyer_name text, slug text, thumbnail_url text)
language sql stable security definer set search_path = '' as $$
  select i.id, o.order_no, o.created_at, o.completed_at, o.status, i.product_id, i.title, i.price, i.currency,
         o.name, p.slug, p.thumbnail_url
    from public.order_items i
    join public.orders o on o.id = i.order_id
    left join public.products p on p.id = i.product_id
   where i.seller_id = auth.uid()
   order by o.created_at desc, i.id desc;
$$;
revoke all on function public.my_sales() from public, anon;
grant execute on function public.my_sales() to authenticated;

------------------------------------------------------------------------------------------
-- 2. Payment profile: only the seller and admins can read it. Never card numbers.
------------------------------------------------------------------------------------------
create table if not exists public.seller_payouts (
  id             uuid primary key references public.seller_profiles (id) on delete cascade,
  method         text not null check (method in ('bank', 'paypal', 'payoneer', 'wise', 'easypaisa', 'jazzcash')),
  account_name   text not null check (char_length(trim(account_name)) between 2 and 120),
  account_number text not null check (char_length(trim(account_number)) between 3 and 120), -- account no., IBAN, email or mobile
  bank_name      text check (char_length(bank_name) <= 120),
  swift          text check (char_length(swift) <= 40),
  country        text check (char_length(country) <= 80),
  updated_at     timestamptz not null default now(),
  constraint seller_payouts_bank check (method <> 'bank' or char_length(trim(coalesce(bank_name, ''))) >= 2)
);
alter table public.seller_payouts enable row level security;

create or replace function public.seller_payouts_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists seller_payouts_touch on public.seller_payouts;
create trigger seller_payouts_touch before insert or update on public.seller_payouts
  for each row execute function public.seller_payouts_touch();

drop policy if exists "seller_payouts: own or admin read" on public.seller_payouts;
create policy "seller_payouts: own or admin read" on public.seller_payouts
  for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "seller_payouts: add own" on public.seller_payouts;
create policy "seller_payouts: add own" on public.seller_payouts
  for insert to authenticated with check (id = auth.uid());
drop policy if exists "seller_payouts: edit own" on public.seller_payouts;
create policy "seller_payouts: edit own" on public.seller_payouts
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "seller_payouts: delete own" on public.seller_payouts;
create policy "seller_payouts: delete own" on public.seller_payouts
  for delete to authenticated using (id = auth.uid());
revoke all on table public.seller_payouts from anon, authenticated;
grant select, insert, update, delete on table public.seller_payouts to authenticated;

------------------------------------------------------------------------------------------
-- 3. Username from the email: name@example.com -> name (then name2, name3... when taken)
------------------------------------------------------------------------------------------
create or replace function public.username_from_email(p_email text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  base text := left(regexp_replace(split_part(split_part(lower(coalesce(p_email, '')), '@', 1), '+', 1), '[^a-z0-9_.]', '', 'g'), 24);
  name text;
  n    int := 1;
begin
  if char_length(base) < 3 then base := 'user' || base; end if;
  name := base;
  while exists (select 1 from public.profiles where username = name) loop
    n := n + 1;
    name := base || n;
  end loop;
  return name;
end $$;
revoke all on function public.username_from_email(text) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uname text := nullif(lower(trim(new.raw_user_meta_data ->> 'username')), '');
begin
  if uname is null or uname !~ '^[a-z0-9_.]{3,30}$' or exists (select 1 from public.profiles where username = uname) then
    uname := public.username_from_email(new.email);
  end if;
  begin
    insert into public.profiles (id, email, full_name, username, phone)
    values (new.id, new.email, left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120), uname,
            left(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), 40))
    on conflict (id) do nothing;
  exception when unique_violation then
    -- Two people signed up at the same moment: never block the sign-up, the name can be set later.
    insert into public.profiles (id, email, full_name, phone)
    values (new.id, new.email, left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120),
            left(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), 40))
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;
