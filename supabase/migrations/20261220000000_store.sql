-- Digital products store (/marketplace): products sold by AE Seller, cart, wishlist,
-- orders, reviews and paid downloads from a private bucket.
--
-- Who can do what (enforced here, not just in the UI):
--   * anyone         : read published products and their reviews
--   * signed-in user : own cart + wishlist, place orders (via place_order only), read own orders,
--                      download files / delivery details of products in a completed order,
--                      review products they bought
--   * admin          : everything (products, files, orders)

-- Seller profile slugs must not collide with the store's static paths under /marketplace/.
alter table public.seller_profiles drop constraint if exists seller_profiles_slug_check;
alter table public.seller_profiles add constraint seller_profiles_slug_check
  check (slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'
         and slug not in ('profile', 'new', 'edit', 'admin', 'search', 'developers', 'category',
                          'product', 'products', 'cart', 'wishlist', 'store', 'checkout', 'orders'));

-- ---------------------------------------------------------------- products
create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  title             text not null check (char_length(title) between 3 and 120),
  short_description text check (char_length(short_description) <= 220),
  description       text check (char_length(description) <= 10000),
  category          text not null check (category in ('digital-downloads', 'ai-automation', 'website-development',
                                                      'business-software', 'ai-business-tools')),
  subcategory       text check (subcategory ~ '^[a-z0-9-]{2,60}$'),
  product_type      text not null default 'download'
                    check (product_type in ('download', 'software', 'saas', 'template', 'automation')),
  industries        text[] not null default '{}',
  tags              text[] not null default '{}',
  price             numeric(10, 2) not null default 0 check (price >= 0),
  sale_price        numeric(10, 2) check (sale_price >= 0),
  currency          text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  thumbnail_url     text,
  gallery           text[] not null default '{}',
  demo_url          text,
  seller_name       text not null default 'AE Seller' check (char_length(seller_name) between 1 and 80),
  file_name         text check (file_name !~ '[/\\]'),     -- file in bucket product-files/<id>/<file_name>
  featured          boolean not null default false,
  bestseller        boolean not null default false,
  status            text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  sales_count       integer not null default 0,
  view_count        integer not null default 0,
  rating_avg        numeric(3, 2) not null default 0,
  rating_count      integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  published_at      timestamptz,
  constraint products_sale_below_price check (sale_price is null or sale_price < price)
);
create index if not exists products_listing_idx on public.products (status, category, created_at desc);

create or replace function public.products_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists products_touch on public.products;
create trigger products_touch before insert or update on public.products
  for each row execute function public.products_touch();

alter table public.products enable row level security;
drop policy if exists "products: public read published" on public.products;
create policy "products: public read published" on public.products
  for select using (status = 'published' or public.is_admin());
drop policy if exists "products: admin write" on public.products;
create policy "products: admin write" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- Delivery details (licence key text, SaaS login link, big-file link): buyers + admin only.
create table if not exists public.product_delivery (
  product_id uuid primary key references public.products (id) on delete cascade,
  note       text check (char_length(note) <= 5000),
  link       text check (char_length(link) <= 1000),
  updated_at timestamptz not null default now()
);
alter table public.product_delivery enable row level security;

-- ---------------------------------------------------------------- cart + wishlist
create table if not exists public.cart_items (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create table if not exists public.wishlist_items (
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
drop policy if exists "cart: own" on public.cart_items;
create policy "cart: own" on public.cart_items
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "wishlist: own" on public.wishlist_items;
create policy "wishlist: own" on public.wishlist_items
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.cart_items, public.wishlist_items to authenticated;

-- ---------------------------------------------------------------- orders
create table if not exists public.orders (
  id           uuid primary key default gen_random_uuid(),
  order_no     bigint generated always as identity unique,
  user_id      uuid references auth.users (id) on delete set null,
  email        text not null,
  name         text,
  phone        text check (char_length(phone) <= 40),
  note         text check (char_length(note) <= 2000),
  status       text not null default 'pending'
               check (status in ('pending', 'completed', 'cancelled', 'refunded')),
  total        numeric(10, 2) not null default 0,
  currency     text not null default 'USD',
  admin_note   text,
  lead_id      bigint,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

create table if not exists public.order_items (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  title      text not null,
  price      numeric(10, 2) not null,
  currency   text not null
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
drop policy if exists "orders: own or admin read" on public.orders;
create policy "orders: own or admin read" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "orders: admin update" on public.orders;
create policy "orders: admin update" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "orders: admin delete" on public.orders;
create policy "orders: admin delete" on public.orders
  for delete to authenticated using (public.is_admin());
drop policy if exists "order items: own or admin read" on public.order_items;
create policy "order items: own or admin read" on public.order_items
  for select to authenticated using (
    public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
grant select, update, delete on public.orders to authenticated;
grant select on public.order_items to authenticated;

/** True when the signed-in user has a completed order containing this product (id as text). */
create or replace function public.has_purchased(p_product text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from order_items oi join orders o on o.id = oi.order_id
    where o.user_id = auth.uid() and o.status = 'completed' and oi.product_id::text = p_product);
$$;
grant execute on function public.has_purchased(text) to authenticated;

drop policy if exists "delivery: buyers and admin" on public.product_delivery;
create policy "delivery: buyers and admin read" on public.product_delivery
  for select to authenticated using (public.is_admin() or public.has_purchased(product_id::text));
drop policy if exists "delivery: admin write" on public.product_delivery;
create policy "delivery: admin write" on public.product_delivery
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.product_delivery to authenticated;

-- Status changes: stamp times and keep products.sales_count in step with completed orders.
create or replace function public.orders_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.status = 'completed' and old.status <> 'completed' then
    new.completed_at := now();
    update products set sales_count = sales_count + 1
      where id in (select product_id from order_items where order_id = new.id);
  elsif old.status = 'completed' and new.status <> 'completed' then
    update products set sales_count = greatest(sales_count - 1, 0)
      where id in (select product_id from order_items where order_id = new.id);
  end if;
  return new;
end $$;
drop trigger if exists orders_status_change on public.orders;
create trigger orders_status_change before update on public.orders
  for each row execute function public.orders_status_change();

/**
 * Checkout. Prices come from the products table (never from the browser). A free order is
 * completed straight away; a paid one waits for the admin to confirm payment. The order also
 * appears in the admin inbox (leads) so the team can reply in the same thread.
 */
create or replace function public.place_order(p_product_ids uuid[], p_phone text default null, p_note text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid      uuid := auth.uid();
  v_profile  profiles%rowtype;
  v_order    uuid;
  v_total    numeric(10, 2);
  v_currency text;
  v_count    int;
  v_lines    text;
  v_lead     bigint;
begin
  if v_uid is null then raise exception 'Please sign in to place an order.'; end if;
  if p_product_ids is null or cardinality(p_product_ids) = 0 then raise exception 'Your cart is empty.'; end if;
  if cardinality(p_product_ids) > 50 then raise exception 'Too many items in one order.'; end if;
  if (select count(*) from orders where user_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many orders today. Please contact us.';
  end if;

  select * into v_profile from profiles where id = v_uid;

  select count(*), coalesce(sum(coalesce(sale_price, price)), 0), min(currency),
         string_agg('- ' || title || ' (' || currency || ' ' || coalesce(sale_price, price) || ')', E'\n')
    into v_count, v_total, v_currency, v_lines
    from products where id = any (p_product_ids) and status = 'published';
  if v_count = 0 then raise exception 'These products are no longer available.'; end if;
  if (select count(distinct currency) from products where id = any (p_product_ids) and status = 'published') > 1 then
    raise exception 'Please order products priced in different currencies separately.';
  end if;

  insert into orders (user_id, email, name, phone, note, total, currency, status)
  values (v_uid, coalesce(v_profile.email, auth.jwt() ->> 'email'), v_profile.full_name,
          left(coalesce(nullif(trim(p_phone), ''), v_profile.phone), 40), left(nullif(trim(p_note), ''), 2000),
          v_total, v_currency, 'pending')
  returning id into v_order;

  insert into order_items (order_id, product_id, title, price, currency)
  select v_order, id, title, coalesce(sale_price, price), currency
    from products where id = any (p_product_ids) and status = 'published';

  if v_total = 0 then
    update orders set status = 'completed' where id = v_order;
  else
    insert into leads (name, email, phone, service, message, form, page, user_id, email_status)
    values (coalesce(nullif(v_profile.full_name, ''), split_part(coalesce(v_profile.email, 'buyer'), '@', 1)),
            coalesce(v_profile.email, auth.jwt() ->> 'email'),
            left(coalesce(nullif(trim(p_phone), ''), v_profile.phone), 40),
            'Marketplace order',
            left('New order #' || (select order_no from orders where id = v_order) || ' - total ' || v_currency || ' ' || v_total
                 || E'\n' || v_lines || coalesce(E'\n\nNote: ' || nullif(trim(p_note), ''), ''), 5000),
            'order', '/cart', v_uid, 'skipped')
    returning id into v_lead;
    update orders set lead_id = v_lead where id = v_order;
  end if;

  delete from cart_items where user_id = v_uid and product_id = any (p_product_ids);
  return v_order;
end $$;
revoke all on function public.place_order(uuid[], text, text) from public, anon;
grant execute on function public.place_order(uuid[], text, text) to authenticated;

/** Counts a product page view (feeds "Trending"). */
create or replace function public.product_viewed(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update products set view_count = view_count + 1 where id = p_id and status = 'published';
$$;
grant execute on function public.product_viewed(uuid) to anon, authenticated;

-- ---------------------------------------------------------------- reviews
create table if not exists public.product_reviews (
  id          bigint generated always as identity primary key,
  product_id  uuid not null references public.products (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  author_name text,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 2000),
  created_at  timestamptz not null default now(),
  unique (product_id, user_id)
);
alter table public.product_reviews enable row level security;
drop policy if exists "reviews: public read" on public.product_reviews;
create policy "reviews: public read" on public.product_reviews for select using (true);
drop policy if exists "reviews: buyers write" on public.product_reviews;
create policy "reviews: buyers write" on public.product_reviews
  for insert to authenticated with check (user_id = auth.uid() and public.has_purchased(product_id::text));
drop policy if exists "reviews: own update" on public.product_reviews;
create policy "reviews: own update" on public.product_reviews
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "reviews: own or admin delete" on public.product_reviews;
create policy "reviews: own or admin delete" on public.product_reviews
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.product_reviews to anon, authenticated;
grant insert, update, delete on public.product_reviews to authenticated;

create or replace function public.product_reviews_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  if tg_op = 'UPDATE' then new.product_id := old.product_id; end if;
  select coalesce(nullif(full_name, ''), username, 'Verified buyer') into new.author_name from profiles where id = auth.uid();
  return new;
end $$;
drop trigger if exists product_reviews_fill on public.product_reviews;
create trigger product_reviews_fill before insert or update on public.product_reviews
  for each row execute function public.product_reviews_fill();

create or replace function public.product_reviews_rollup() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid := coalesce(new.product_id, old.product_id);
begin
  update products p set
    rating_count = (select count(*) from product_reviews where product_id = pid),
    rating_avg   = coalesce((select round(avg(rating)::numeric, 2) from product_reviews where product_id = pid), 0)
  where p.id = pid;
  return null;
end $$;
drop trigger if exists product_reviews_rollup on public.product_reviews;
create trigger product_reviews_rollup after insert or update or delete on public.product_reviews
  for each row execute function public.product_reviews_rollup();

-- ---------------------------------------------------------------- files
-- Private bucket: product-files/<product id>/<file>. Admin uploads; buyers get signed URLs.
insert into storage.buckets (id, name, public, file_size_limit)
values ('product-files', 'product-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "product files: admin all" on storage.objects;
create policy "product files: admin all" on storage.objects
  for all to authenticated
  using (bucket_id = 'product-files' and public.is_admin())
  with check (bucket_id = 'product-files' and public.is_admin());
drop policy if exists "product files: buyers read" on storage.objects;
create policy "product files: buyers read" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-files' and public.has_purchased((storage.foldername(name))[1]));
