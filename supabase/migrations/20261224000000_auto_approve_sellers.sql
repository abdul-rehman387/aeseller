-- Accounts are approved automatically; what sellers post is checked by an admin.
--   * choosing "Seller" at sign-up (or become_seller() later) creates a live seller profile,
--     filled from the sign-up details
--   * services and portfolio items wait as 'pending' until an admin approves them, and go back
--     to 'pending' when the seller changes their content

------------------------------------------------------------------------------------------
-- Sellers: approved automatically. Admins can still hide or reject them.
------------------------------------------------------------------------------------------
alter table public.seller_profiles alter column status set default 'approved';
update public.seller_profiles set status = 'approved' where status = 'pending';

-- /marketplace/<slug> must not collide with the marketplace's own pages.
alter table public.seller_profiles drop constraint if exists seller_profiles_slug_reserved;
alter table public.seller_profiles add constraint seller_profiles_slug_reserved
  check (slug not in ('developers', 'product', 'category', 'products', 'categories'));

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
    else
      new.id := old.id;
      new.featured := old.featured;
      new.status := old.status;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- Deleting and re-creating a profile must not undo an admin's "hide" or "reject".
drop policy if exists "seller_profiles: delete own or admin" on public.seller_profiles;
drop policy if exists "seller_profiles: admin delete" on public.seller_profiles;
create policy "seller_profiles: admin delete" on public.seller_profiles
  for delete to authenticated
  using (public.is_admin());

-- Seller profile + contact details from the account's own details. Returns the profile link.
create or replace function public.create_seller(uid uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  p     public.profiles;
  base  text;
  link  text;
  n     int := 1;
begin
  select slug into link from public.seller_profiles where id = uid;
  if link is not null then return link; end if;
  select * into p from public.profiles where id = uid;
  if p.id is null then return null; end if;

  -- The username is a login name, so it is never used in the public link.
  base := trim(both '-' from left(trim(both '-' from
            regexp_replace(lower(coalesce(p.full_name, '')), '[^a-z0-9]+', '-', 'g')), 32));
  if char_length(base) < 3
     or base in ('profile', 'new', 'edit', 'admin', 'search', 'developers', 'product', 'category', 'products', 'categories') then
    base := 'seller-' || substr(md5(uid::text), 1, 6);
  end if;
  link := base;
  while exists (select 1 from public.seller_profiles where slug = link) loop
    n := n + 1;
    link := base || '-' || n;
  end loop;

  insert into public.seller_profiles (id, slug, display_name, status)
  values (uid, link,
          case when char_length(trim(coalesce(p.full_name, ''))) >= 2 then left(trim(p.full_name), 80) else 'New seller' end,
          'approved');
  insert into public.seller_contacts (id, email, phone, whatsapp)
  values (uid, left(p.email, 200), p.phone, p.phone)
  on conflict (id) do nothing;
  return link;
end;
$$;
revoke all on function public.create_seller(uuid) from public, anon, authenticated;

-- One click "Start selling" for an existing account.
create or replace function public.become_seller()
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  return public.create_seller(auth.uid());
end;
$$;
revoke all on function public.become_seller() from public, anon;
grant execute on function public.become_seller() to authenticated;

-- Sign-up as a seller: runs once the login is confirmed (immediately when confirmation is off).
create or replace function public.handle_seller_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform public.create_seller(new.id);
  exception when others then
    -- Never block a sign-up or a confirmation: the user can press "Start selling" later.
    raise warning 'seller profile for % not created: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function public.handle_seller_signup() from public, anon, authenticated;

-- Named to sort after on_auth_user_created, which creates the profiles row this reads.
drop trigger if exists on_auth_user_seller_created on auth.users;
create trigger on_auth_user_seller_created
  after insert on auth.users
  for each row when (new.email_confirmed_at is not null and new.raw_user_meta_data ->> 'account_type' = 'seller')
  execute function public.handle_seller_signup();

drop trigger if exists on_auth_user_seller_confirmed on auth.users;
create trigger on_auth_user_seller_confirmed
  after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null
                     and new.raw_user_meta_data ->> 'account_type' = 'seller')
  execute function public.handle_seller_signup();

------------------------------------------------------------------------------------------
-- Posts (services and portfolio items): an admin checks each one
------------------------------------------------------------------------------------------
alter table public.services
  add column if not exists status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  add column if not exists review_note text check (char_length(review_note) <= 500);
alter table public.portfolio_items
  add column if not exists status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  add column if not exists review_note text check (char_length(review_note) <= 500);

create index if not exists services_status_idx on public.services (status, created_at);
create index if not exists portfolio_items_status_idx on public.portfolio_items (status, created_at);

create or replace function public.protect_seller_post()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- Changing only these does not need a new check.
  minor text[] := array['status', 'review_note', 'active', 'sort', 'price_from', 'currency', 'delivery_days', 'created_at', 'updated_at'];
begin
  if coalesce(auth.role(), '') = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if public.is_admin() then
    if tg_op = 'INSERT' then new.status := 'approved'; end if;
    return new;
  end if;
  if tg_op = 'INSERT' or (to_jsonb(new) - minor) is distinct from (to_jsonb(old) - minor) then
    new.status := 'pending';
    new.review_note := null;
  else
    new.status := old.status;
    new.review_note := old.review_note;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_seller_post on public.services;
create trigger protect_seller_post before insert or update on public.services
  for each row execute function public.protect_seller_post();
drop trigger if exists protect_seller_post on public.portfolio_items;
create trigger protect_seller_post before insert or update on public.portfolio_items
  for each row execute function public.protect_seller_post();

drop policy if exists "services: public active, own, admin" on public.services;
create policy "services: public active, own, admin" on public.services
  for select to anon, authenticated
  using ((active and status = 'approved' and public.seller_is_public(seller_id)) or seller_id = auth.uid() or public.is_admin());

drop policy if exists "portfolio_items: public, own, admin" on public.portfolio_items;
create policy "portfolio_items: public, own, admin" on public.portfolio_items
  for select to anon, authenticated
  using ((status = 'approved' and public.seller_is_public(seller_id)) or seller_id = auth.uid() or public.is_admin());
