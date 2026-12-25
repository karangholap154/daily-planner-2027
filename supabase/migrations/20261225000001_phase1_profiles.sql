-- Daymark Phase 1: Foundation schema (profiles, triggers, RLS)
-- Defaults: INR currency, Asia/Kolkata timezone, Monday week start.

create schema if not exists private;

revoke all on schema private from public, anon, authenticated;

-- Shared updated_at trigger helper
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- User profiles (1:1 with auth.users, multi-user ready)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  timezone text not null default 'Asia/Kolkata',
  week_start text not null default 'monday'
    check (week_start in ('monday', 'sunday')),
  currency text not null default 'INR'
    check (currency ~ '^[A-Z]{3}$'),
  date_format text not null default 'DD MMM YYYY'
    check (date_format in ('DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY')),
  theme_preference text not null default 'system'
    check (theme_preference in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'User-owned profile and preferences for Daymark (defaults: INR, Asia/Kolkata, Monday week start).';

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

-- Explicit least-privilege grants for Supabase Data API
grant select, insert, update on table public.profiles to authenticated;
revoke all on table public.profiles from anon;

-- Row Level Security (strict ownership, cached auth.uid())
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Automatically provision a profile row when a new auth user is created.
-- Function lives in private schema (not exposed via Data API).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    ''
  );

  insert into public.profiles (
    id,
    display_name,
    timezone,
    week_start,
    currency,
    date_format,
    theme_preference
  )
  values (
    new.id,
    fallback_name,
    'Asia/Kolkata',
    'monday',
    'INR',
    'DD MMM YYYY',
    'system'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();

-- Backfill profiles for any existing auth users created before this migration
insert into public.profiles (id, display_name)
select
  u.id,
  coalesce(nullif(trim(split_part(coalesce(u.email, ''), '@', 1)), ''), '')
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);
