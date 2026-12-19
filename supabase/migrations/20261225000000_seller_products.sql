-- Sellers list their own digital products. An admin checks each one before it goes on sale.
--
--   draft -> pending (seller submits) -> published or rejected (admin) ; published <-> archived (seller pauses)
--   * changing anything but the price takes a listing back to draft/pending for a new check
--   * the file and delivery details can only be changed while the listing is a draft or rejected,
--     so what an admin approved is what buyers get
--   * buyers pay AE Seller through the normal checkout; my_sales() shows sellers their own sales

alter table public.products
  add column if not exists seller_id   uuid references public.seller_profiles (id) on delete set null,
  add column if not exists from_seller boolean not null default false,
  add column if not exists review_note text check (char_length(review_note) <= 500);
create index if not exists products_seller_idx on public.products (seller_id, created_at desc);

alter table public.products drop constraint if exists products_status_check;
alter table public.products add constraint products_status_check
  check (status in ('draft', 'pending', 'published', 'rejected', 'archived'));

------------------------------------------------------------------------------------------
-- What a seller may change
------------------------------------------------------------------------------------------
create or replace function public.protect_product()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- Changing only these does not need a new check.
  minor   text[] := array['status', 'review_note', 'price', 'sale_price', 'currency', 'seller_name', 'updated_at'];
  wanted  text := new.status;
begin
  -- The seller closed their account: stop selling, buyers keep their downloads.
  if tg_op = 'UPDATE' and old.seller_id is not null and new.seller_id is null and new.status = 'published' then
    new.status := 'archived';
  end if;
  new.from_seller := new.seller_id is not null or (tg_op = 'UPDATE' and old.from_seller);

  if coalesce(auth.role(), '') = 'service_role' or current_user in ('postgres', 'supabase_admin') or public.is_admin() then
    return new;
  end if;

  new.seller_name := (select left(display_name, 80) from public.seller_profiles where id = auth.uid());
  if tg_op = 'INSERT' then
    new.seller_id := auth.uid();
    new.from_seller := true;
    new.status := case when wanted = 'draft' then 'draft' else 'pending' end;
    new.review_note := null;
    new.featured := false;
    new.bestseller := false;
    new.sales_count := 0;
    new.view_count := 0;
    new.rating_avg := 0;
    new.rating_count := 0;
    new.created_at := now();
    new.published_at := null;
    return new;
  end if;

  new.id := old.id;
  new.seller_id := old.seller_id;
  new.from_seller := old.from_seller;
  new.featured := old.featured;
  new.bestseller := old.bestseller;
  new.sales_count := old.sales_count;
  new.view_count := old.view_count;
  new.rating_avg := old.rating_avg;
  new.rating_count := old.rating_count;
  new.created_at := old.created_at;
  new.published_at := old.published_at;
  if (to_jsonb(new) - minor) is distinct from (to_jsonb(old) - minor) then
    new.status := case when wanted = 'draft' then 'draft' else 'pending' end;
  elsif wanted in (old.status, 'draft', 'pending')
        or (old.status = 'published' and wanted = 'archived')
        or (old.status = 'archived' and wanted = 'published') then
    new.status := wanted;
  else
    new.status := old.status;
  end if;
  new.review_note := case when new.status = 'pending' then null else old.review_note end;
  return new;
end;
$$;
drop trigger if exists products_protect on public.products;
create trigger products_protect before insert or update on public.products
  for each row execute function public.protect_product();

------------------------------------------------------------------------------------------
-- Helpers (security definer: they look past the caller's own row access)
------------------------------------------------------------------------------------------
/** AE Seller's own products, and products of sellers who are live. Nobody orders from themselves. */
create or replace function public.product_for_sale(p_seller uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_seller is null or (p_seller is distinct from auth.uid() and public.seller_is_public(p_seller));
$$;
revoke all on function public.product_for_sale(uuid) from public, anon, authenticated;

create or replace function public.seller_product_count() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.products where seller_id = auth.uid();
$$;
create or replace function public.product_has_orders(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.order_items where product_id = p_id);
$$;
/** May the signed-in seller change this product's file and delivery details? (id as text, from the file path) */
create or replace function public.can_edit_product_files(p_product text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.products
    where id::text = p_product and seller_id = auth.uid() and status in ('draft', 'rejected'));
$$;
create or replace function public.owns_product(p_product text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.products where id::text = p_product and seller_id = auth.uid());
$$;
/** Bought it, and an admin has checked the current file (sellers' products only). */
create or replace function public.can_download(p_product text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_purchased(p_product) and exists (select 1 from public.products
    where id::text = p_product and (not from_seller or status in ('published', 'archived')));
$$;
revoke all on function public.seller_product_count(), public.product_has_orders(uuid), public.can_edit_product_files(text),
  public.owns_product(text), public.can_download(text) from public, anon;
grant execute on function public.seller_product_count(), public.product_has_orders(uuid), public.can_edit_product_files(text),
  public.owns_product(text), public.can_download(text) to authenticated;

------------------------------------------------------------------------------------------
-- Row access
------------------------------------------------------------------------------------------
drop policy if exists "products: public read published" on public.products;
create policy "products: public read published" on public.products
  for select using (
    (status = 'published' and (seller_id is null or public.seller_is_public(seller_id)))
    or seller_id = auth.uid() or public.is_admin() or public.has_purchased(id::text));
drop policy if exists "products: seller add (max 100)" on public.products;
create policy "products: seller add (max 100)" on public.products
  for insert to authenticated
  with check (seller_id = auth.uid() and public.seller_is_public(auth.uid()) and public.seller_product_count() < 100);
drop policy if exists "products: seller edit own" on public.products;
create policy "products: seller edit own" on public.products
  for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
-- Once ordered, a product can be paused but not deleted: buyers keep what they bought.
drop policy if exists "products: seller delete unsold" on public.products;
create policy "products: seller delete unsold" on public.products
  for delete to authenticated using (seller_id = auth.uid() and not public.product_has_orders(id));

drop policy if exists "delivery: buyers and admin read" on public.product_delivery;
create policy "delivery: buyers and admin read" on public.product_delivery
  for select to authenticated
  using (public.is_admin() or public.can_download(product_id::text) or public.owns_product(product_id::text));
drop policy if exists "delivery: seller write" on public.product_delivery;
create policy "delivery: seller write" on public.product_delivery
  for all to authenticated
  using (public.can_edit_product_files(product_id::text)) with check (public.can_edit_product_files(product_id::text));

drop policy if exists "product files: buyers read" on storage.objects;
create policy "product files: buyers read" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-files' and (public.can_download((storage.foldername(name))[1]) or public.owns_product((storage.foldername(name))[1])));
drop policy if exists "product files: seller add" on storage.objects;
create policy "product files: seller add" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-files' and public.can_edit_product_files((storage.foldername(name))[1]));
drop policy if exists "product files: seller replace" on storage.objects;
create policy "product files: seller replace" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-files' and public.can_edit_product_files((storage.foldername(name))[1]))
  with check (bucket_id = 'product-files' and public.can_edit_product_files((storage.foldername(name))[1]));
drop policy if exists "product files: seller delete" on storage.objects;
create policy "product files: seller delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-files' and public.can_edit_product_files((storage.foldername(name))[1]));

------------------------------------------------------------------------------------------
-- A seller's own sales, without the buyer's details
------------------------------------------------------------------------------------------
create or replace function public.my_sales()
returns table (order_no bigint, created_at timestamptz, status text, product_id uuid, title text, price numeric, currency text)
language sql stable security definer set search_path = '' as $$
  select o.order_no, o.created_at, o.status, i.product_id, i.title, i.price, i.currency
    from public.order_items i
    join public.orders o on o.id = i.order_id
    join public.products p on p.id = i.product_id
   where p.seller_id = auth.uid()
   order by o.created_at desc
   limit 1000;
$$;
revoke all on function public.my_sales() from public, anon;
grant execute on function public.my_sales() to authenticated;

------------------------------------------------------------------------------------------
-- Checkout: same as before, minus products of hidden sellers; the order message names the seller
------------------------------------------------------------------------------------------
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
         string_agg('- ' || title || ' (' || currency || ' ' || coalesce(sale_price, price) || ')' || case when seller_id is null then '' else ' - seller: ' || seller_name end, E'\n')
    into v_count, v_total, v_currency, v_lines
    from products where id = any (p_product_ids) and status = 'published' and public.product_for_sale(seller_id);
  if v_count = 0 then raise exception 'These products are no longer available.'; end if;
  if (select count(distinct currency) from products where id = any (p_product_ids) and status = 'published' and public.product_for_sale(seller_id)) > 1 then
    raise exception 'Please order products priced in different currencies separately.';
  end if;

  insert into orders (user_id, email, name, phone, note, total, currency, status)
  values (v_uid, coalesce(v_profile.email, auth.jwt() ->> 'email'), v_profile.full_name,
          left(coalesce(nullif(trim(p_phone), ''), v_profile.phone), 40), left(nullif(trim(p_note), ''), 2000),
          v_total, v_currency, 'pending')
  returning id into v_order;

  insert into order_items (order_id, product_id, title, price, currency)
  select v_order, id, title, coalesce(sale_price, price), currency
    from products where id = any (p_product_ids) and status = 'published' and public.product_for_sale(seller_id);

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
