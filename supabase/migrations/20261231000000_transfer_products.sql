-- Admin: move products to another seller, or to AE Seller's own store (p_seller = null).
--   * the new owner sees and edits them in their dashboard; the old owner no longer does
--   * the status stays the same (a published product stays on sale)
--   * past sales stay with the seller who made them (order_items.seller_id is not changed)

create or replace function public.admin_transfer_products(p_ids uuid[], p_seller uuid)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_name  text;
  v_count integer;
begin
  if not public.is_admin() then raise exception 'Only an admin can move products.'; end if;
  if p_ids is null or cardinality(p_ids) = 0 then raise exception 'Choose at least one product.'; end if;
  if cardinality(p_ids) > 500 then raise exception 'Too many products at once.'; end if;

  if p_seller is null then
    v_name := 'AE Seller Team';
  else
    select left(display_name, 80) into v_name from public.seller_profiles where id = p_seller;
    if v_name is null then raise exception 'That seller does not exist.'; end if;
  end if;

  -- Remember each status: the product trigger archives a published product whose seller is removed.
  create temporary table if not exists _transfer_status (id uuid primary key, status text) on commit drop;
  insert into _transfer_status
    select id, status from public.products where id = any (p_ids) and seller_id is distinct from p_seller
  on conflict (id) do nothing;

  update public.products p set seller_id = p_seller, seller_name = v_name
    from _transfer_status t where p.id = t.id;
  get diagnostics v_count = row_count;

  update public.products p set status = t.status
    from _transfer_status t where p.id = t.id and p.status is distinct from t.status;

  delete from _transfer_status;
  return v_count;
end $$;

revoke all on function public.admin_transfer_products(uuid[], uuid) from public, anon;
grant execute on function public.admin_transfer_products(uuid[], uuid) to authenticated;
