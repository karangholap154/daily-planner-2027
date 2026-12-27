-- Daymark Phase 5: Financial Independence (FI) calculator tables
-- Requires Phase 1 migration (private.set_updated_at helper).

-- 1. User-editable FI assumptions (1 row per user)
create table if not exists public.fi_assumptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  current_age integer not null default 28 check (current_age between 18 and 90),
  target_fi_age integer not null default 50 check (target_fi_age between 19 and 100),
  monthly_expenses numeric(14, 2) not null default 40000 check (monthly_expenses >= 0),
  annual_inflation_pct numeric(5, 2) not null default 6.00 check (annual_inflation_pct between 0 and 30),
  current_corpus numeric(14, 2) not null default 0 check (current_corpus >= 0),
  monthly_contribution numeric(14, 2) not null default 20000 check (monthly_contribution >= 0),
  annual_return_pct numeric(5, 2) not null default 10.00 check (annual_return_pct between 0 and 30),
  withdrawal_rate_pct numeric(5, 2) not null default 3.50 check (withdrawal_rate_pct between 1 and 15),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fi_assumptions_valid_ages check (target_fi_age > current_age)
);

drop trigger if exists fi_assumptions_set_updated_at on public.fi_assumptions;
create trigger fi_assumptions_set_updated_at
  before update on public.fi_assumptions
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.fi_assumptions to authenticated;
revoke all on table public.fi_assumptions from anon;
alter table public.fi_assumptions enable row level security;

create policy "fi_assumptions_select_own" on public.fi_assumptions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "fi_assumptions_insert_own" on public.fi_assumptions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "fi_assumptions_update_own" on public.fi_assumptions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "fi_assumptions_delete_own" on public.fi_assumptions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Saved historical FI projection snapshots
create table if not exists public.fi_projection_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 120),
  snapshot_date date not null default current_date,
  current_age integer not null,
  target_fi_age integer not null,
  monthly_expenses numeric(14, 2) not null,
  annual_inflation_pct numeric(5, 2) not null,
  current_corpus numeric(14, 2) not null,
  monthly_contribution numeric(14, 2) not null,
  annual_return_pct numeric(5, 2) not null,
  withdrawal_rate_pct numeric(5, 2) not null,
  estimated_fi_corpus numeric(16, 2) not null,
  estimated_fi_age numeric(5, 1),
  created_at timestamptz not null default now()
);

create index if not exists fi_projection_snapshots_user_date_idx
  on public.fi_projection_snapshots (user_id, created_at desc);

grant select, insert, delete on table public.fi_projection_snapshots to authenticated;
revoke all on table public.fi_projection_snapshots from anon;
alter table public.fi_projection_snapshots enable row level security;

create policy "fi_projection_snapshots_select_own" on public.fi_projection_snapshots
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "fi_projection_snapshots_insert_own" on public.fi_projection_snapshots
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "fi_projection_snapshots_delete_own" on public.fi_projection_snapshots
  for delete to authenticated using ((select auth.uid()) = user_id);
