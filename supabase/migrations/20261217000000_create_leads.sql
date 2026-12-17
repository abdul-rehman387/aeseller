-- Website lead forms (quote modal, consult form, home + contact pages).
-- Written only by the `lead` Edge Function using the secret key.
-- RLS is on with no policies, so the public (publishable) key can neither read nor write it.

create table if not exists public.leads (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  name         text not null check (char_length(name) between 1 and 120),
  email        text not null check (char_length(email) between 3 and 200),
  phone        text,
  service      text,
  message      text check (char_length(message) <= 5000),
  form         text not null default 'unknown',
  page         text,
  user_agent   text,
  email_status text not null default 'pending'
               check (email_status in ('pending', 'sent', 'failed', 'skipped')),
  email_error  text
);

comment on table public.leads is 'Leads submitted through the aeseller.com website forms.';

create index if not exists leads_created_at_idx on public.leads (created_at desc);

alter table public.leads enable row level security;
revoke all on table public.leads from anon, authenticated;
