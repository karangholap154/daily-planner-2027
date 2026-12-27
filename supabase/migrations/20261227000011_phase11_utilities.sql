-- Daymark Phase 11: In-app notifications and user notification preferences
-- Requires Phase 1 migration (private.set_updated_at helper).

-- 1. In-app notifications (dedupe_key prevents duplicate alerts for the same record/day)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  notification_type text not null
    check (notification_type in ('overdue_task', 'upcoming_deadline', 'upcoming_event', 'habit_reminder', 'interview_followup')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  body text not null default '',
  link_href text not null default '/dashboard',
  dedupe_key text not null check (char_length(trim(dedupe_key)) between 1 and 200),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_unique_dedupe unique (user_id, dedupe_key)
);

create index if not exists notifications_user_read_idx
  on public.notifications (user_id, is_read, created_at desc);

grant select, insert, update, delete on table public.notifications to authenticated;
revoke all on table public.notifications from anon;
alter table public.notifications enable row level security;

create policy "notifications_select_own" on public.notifications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "notifications_insert_own" on public.notifications
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "notifications_delete_own" on public.notifications
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Notification preferences (1 row per user)
create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  overdue_tasks_enabled boolean not null default true,
  upcoming_deadlines_enabled boolean not null default true,
  upcoming_events_enabled boolean not null default true,
  habit_reminders_enabled boolean not null default true,
  interview_followups_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists notification_preferences_set_updated_at on public.notification_preferences;
create trigger notification_preferences_set_updated_at
  before update on public.notification_preferences
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.notification_preferences to authenticated;
revoke all on table public.notification_preferences from anon;
alter table public.notification_preferences enable row level security;

create policy "notification_preferences_select_own" on public.notification_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "notification_preferences_insert_own" on public.notification_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notification_preferences_update_own" on public.notification_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "notification_preferences_delete_own" on public.notification_preferences
  for delete to authenticated using ((select auth.uid()) = user_id);
