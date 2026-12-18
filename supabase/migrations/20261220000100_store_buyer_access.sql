-- Buyers keep access to products they bought, even after a product is archived.
drop policy if exists "products: public read published" on public.products;
create policy "products: public read published" on public.products
  for select using (status = 'published' or public.is_admin() or public.has_purchased(id::text));
