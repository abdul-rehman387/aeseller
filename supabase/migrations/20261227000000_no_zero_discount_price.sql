-- A discount price of 0 made paid products free (0 was typed to mean "no discount").
-- 0 now means no discount. A free product has price 0 and no discount price.
update public.products set sale_price = null where sale_price = 0;

alter table public.products drop constraint if exists products_sale_price_check;
alter table public.products add constraint products_sale_price_check check (sale_price > 0);
