-- Daymark Phase 8: Health measurements and activity records
-- Requires Phase 1 migration (private.set_updated_at helper).
-- Intentionally excludes calories, water intake, sleep tracking, and gym sets/reps (PRD §5.10).

-- 1. Dated weight, steps, and simple activity records
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  record_type text not null check (record_type in ('weight', 'steps', 'activity')),
  record_date date not null,
  value numeric(10, 2) check (value is null or value >= 0),
  unit text not null default '',
  activity_label text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint health_records_value_or_activity check (
    (record_type in ('weight', 'steps') and value is not null and value > 0)
    or (record_type = 'activity' and char_length(trim(activity_label)) >= 1)
  )
);

create index if not exists health_records_user_type_date_idx
  on public.health_records (user_id, record_type, record_date desc);

drop trigger if exists health_records_set_updated_at on public.health_records;
create trigger health_records_set_updated_at
  before update on public.health_records
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.health_records to authenticated;
revoke all on table public.health_records from anon;
alter table public.health_records enable row level security;

create policy "health_records_select_own" on public.health_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "health_records_insert_own" on public.health_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "health_records_update_own" on public.health_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "health_records_delete_own" on public.health_records
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Configurable dated body measurements (history preserved, never overwritten)
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measurement_type text not null check (char_length(trim(measurement_type)) between 1 and 80),
  measured_date date not null,
  value numeric(10, 2) not null check (value > 0),
  unit text not null default 'cm' check (char_length(trim(unit)) between 1 and 20),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists body_measurements_user_type_date_idx
  on public.body_measurements (user_id, measurement_type, measured_date desc);

drop trigger if exists body_measurements_set_updated_at on public.body_measurements;
create trigger body_measurements_set_updated_at
  before update on public.body_measurements
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.body_measurements to authenticated;
revoke all on table public.body_measurements from anon;
alter table public.body_measurements enable row level security;

create policy "body_measurements_select_own" on public.body_measurements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "body_measurements_insert_own" on public.body_measurements
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "body_measurements_update_own" on public.body_measurements
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "body_measurements_delete_own" on public.body_measurements
  for delete to authenticated using ((select auth.uid()) = user_id);
