-- Daymark Phase 10: Weekly review snapshots
-- Requires Phase 1 migration (private.set_updated_at helper).
-- Privacy rule (PRD §5.11–5.12): Stores aggregate mood counts ONLY — zero journal body text.

create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  week_end date not null,
  overall_score integer check (overall_score is null or overall_score between 0 and 100),
  snapshot jsonb not null default '{}'::jsonb,
  achievements text not null default '',
  improvements text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_reviews_unique_week unique (user_id, week_start),
  constraint weekly_reviews_valid_range check (week_end >= week_start)
);

create index if not exists weekly_reviews_user_week_idx
  on public.weekly_reviews (user_id, week_start desc);

drop trigger if exists weekly_reviews_set_updated_at on public.weekly_reviews;
create trigger weekly_reviews_set_updated_at
  before update on public.weekly_reviews
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.weekly_reviews to authenticated;
revoke all on table public.weekly_reviews from anon;
alter table public.weekly_reviews enable row level security;

create policy "weekly_reviews_select_own" on public.weekly_reviews
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "weekly_reviews_insert_own" on public.weekly_reviews
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "weekly_reviews_update_own" on public.weekly_reviews
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "weekly_reviews_delete_own" on public.weekly_reviews
  for delete to authenticated using ((select auth.uid()) = user_id);
