-- Daymark Phase 9: Private journal and mood entries
-- Requires Phase 1 migration (private.set_updated_at helper).
-- Privacy rule (PRD §5.11): Journal body text MUST NOT be exposed in Dashboard,
-- Weekly Review text (aggregate mood counts only), or default Global Search.

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null,
  mood text check (mood is null or mood in ('great', 'good', 'okay', 'low', 'rough')),
  reflection_text text not null default '',
  accomplishments text not null default '',
  improvement text not null default '',
  gratitude text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint journal_entries_unique_day unique (user_id, entry_date)
);

comment on table public.journal_entries is
  'Private date-based journal and mood records. Never expose body text outside /journal.';

create index if not exists journal_entries_user_date_idx
  on public.journal_entries (user_id, entry_date desc);

drop trigger if exists journal_entries_set_updated_at on public.journal_entries;
create trigger journal_entries_set_updated_at
  before update on public.journal_entries
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.journal_entries to authenticated;
revoke all on table public.journal_entries from anon;
alter table public.journal_entries enable row level security;

create policy "journal_entries_select_own" on public.journal_entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "journal_entries_insert_own" on public.journal_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "journal_entries_update_own" on public.journal_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "journal_entries_delete_own" on public.journal_entries
  for delete to authenticated using ((select auth.uid()) = user_id);
