-- Admin > Invoices: invoices for AE Seller's services. Only admins can see or change them.
--   items: [{ "description": text, "price": number, "qty": number }]  (1-50 lines)
--   payment: [{ "label": text, "value": text }]                        (0-4 boxes, e.g. Bank, PayPal)

create table if not exists public.invoices (
  id             bigint generated always as identity primary key,
  invoice_no     bigint generated always as identity (start with 1001) unique,
  status         text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'cancelled')),
  client_name    text not null check (char_length(trim(client_name)) between 2 and 120),
  client_title   text check (char_length(client_title) <= 120),
  client_company text check (char_length(client_company) <= 120),
  client_email   text check (char_length(client_email) <= 200),
  client_phone   text check (char_length(client_phone) <= 40),
  client_address text check (char_length(client_address) <= 300),
  issue_date     date not null default current_date,
  due_date       date check (due_date is null or due_date >= issue_date),
  reference      text check (char_length(reference) <= 60),
  currency       text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  items          jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  tax_rate       numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  discount       numeric(12, 2) not null default 0 check (discount >= 0),
  total          numeric(12, 2) not null default 0 check (total >= 0),
  payment        jsonb not null default '[]' check (jsonb_typeof(payment) = 'array' and jsonb_array_length(payment) <= 4),
  terms          text check (char_length(terms) <= 2000),
  signed_by      text check (char_length(signed_by) <= 80),
  created_by     uuid references auth.users (id) on delete set null default auth.uid(),
  paid_at        timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists invoices_created_idx on public.invoices (created_at desc);

create or replace function public.invoices_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status <> 'paid' then
    new.paid_at := null;
  elsif tg_op = 'INSERT' or old.paid_at is null then
    new.paid_at := now();
  else
    new.paid_at := old.paid_at;
  end if;
  return new;
end $$;
drop trigger if exists invoices_touch on public.invoices;
create trigger invoices_touch before insert or update on public.invoices
  for each row execute function public.invoices_touch();

alter table public.invoices enable row level security;
drop policy if exists "invoices: admin only" on public.invoices;
create policy "invoices: admin only" on public.invoices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on table public.invoices from anon, authenticated;
grant select, insert, update, delete on table public.invoices to authenticated;
