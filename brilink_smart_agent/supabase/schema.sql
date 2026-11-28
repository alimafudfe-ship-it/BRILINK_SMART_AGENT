-- Jalankan di Supabase SQL Editor. Setiap kartu dimiliki user yang login.
create table if not exists public.customer_cards (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  store_name text not null,
  agent_name text not null,
  agent_number text,
  address text,
  customer_name text not null,
  account_number text,
  phone text,
  transaction_type text not null default 'Transfer',
  transaction_date date not null default current_date,
  box_count integer not null default 30 check (box_count in (10,20,30)),
  theme text not null default 'classic' check (theme in ('classic','modern','gold')),
  reward_text text,
  slogan text,
  checked_marks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.customer_cards enable row level security;
drop policy if exists "Users manage own cards" on public.customer_cards;
create policy "Users manage own cards" on public.customer_cards for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists customer_cards_user_updated_idx on public.customer_cards(user_id, updated_at desc);

-- Jalankan juga pada tabel yang sudah terlanjur dibuat sebelum v0.1.6.
alter table public.customer_cards add column if not exists checked_marks jsonb not null default '[]'::jsonb;
