-- Daymark Phase 3: Habits and Goals (habits, habit_logs, goals, goal_milestones, goal_links)
-- Requires Phase 1 migration (private.set_updated_at helper).

-- 1. Goals (created before habits so habits can optionally link to a goal)
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  category text not null default 'Personal development'
    check (char_length(trim(category)) between 1 and 60),
  start_date date,
  target_date date,
  status text not null default 'in_progress'
    check (status in ('not_started', 'in_progress', 'completed', 'paused', 'abandoned')),
  progress_mode text not null default 'milestones'
    check (progress_mode in ('manual', 'milestones')),
  manual_progress integer not null default 0 check (manual_progress between 0 and 100),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint goals_id_user_id_key unique (id, user_id),
  constraint goals_valid_dates check (
    target_date is null or start_date is null or target_date >= start_date
  )
);

comment on table public.goals is
  'Personal goals across life areas. Completed and abandoned goals are preserved in history.';

create index if not exists goals_user_status_idx on public.goals (user_id, status);
create index if not exists goals_user_category_idx on public.goals (user_id, category);

drop trigger if exists goals_set_updated_at on public.goals;
create trigger goals_set_updated_at
  before update on public.goals
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.goals to authenticated;
revoke all on table public.goals from anon;
alter table public.goals enable row level security;

create policy "goals_select_own" on public.goals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "goals_insert_own" on public.goals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "goals_update_own" on public.goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "goals_delete_own" on public.goals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Habits (weekdays use ISO 1=Mon..7=Sun)
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  description text not null default '',
  category text not null default 'Personal'
    check (char_length(trim(category)) between 1 and 60),
  frequency text not null default 'daily'
    check (frequency in ('daily', 'weekdays')),
  weekdays smallint[] check (
    weekdays is null
    or (array_length(weekdays, 1) >= 1 and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
  ),
  start_date date not null default current_date,
  end_date date,
  is_archived boolean not null default false,
  goal_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint habits_id_user_id_key unique (id, user_id),
  constraint habits_valid_dates check (end_date is null or end_date >= start_date),
  constraint habits_weekdays_required check (
    frequency = 'daily' or (weekdays is not null and array_length(weekdays, 1) >= 1)
  ),
  constraint habits_goal_owner_fkey
    foreign key (goal_id, user_id) references public.goals (id, user_id)
    on delete set null (goal_id)
);

comment on table public.habits is
  'Personal behaviour definitions tracked separately from recurring tasks. Archived habits preserve logs.';

create index if not exists habits_user_archived_idx on public.habits (user_id, is_archived);
create index if not exists habits_user_goal_idx on public.habits (user_id, goal_id);

drop trigger if exists habits_set_updated_at on public.habits;
create trigger habits_set_updated_at
  before update on public.habits
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.habits to authenticated;
revoke all on table public.habits from anon;
alter table public.habits enable row level security;

create policy "habits_select_own" on public.habits
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "habits_insert_own" on public.habits
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "habits_update_own" on public.habits
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "habits_delete_own" on public.habits
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Habit logs (completed vs skipped; absence means unrecorded/missed on scheduled days)
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null,
  log_date date not null,
  status text not null check (status in ('completed', 'skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint habit_logs_unique_day unique (habit_id, log_date),
  constraint habit_logs_habit_owner_fkey
    foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

create index if not exists habit_logs_user_date_idx
  on public.habit_logs (user_id, log_date);
create index if not exists habit_logs_habit_date_idx
  on public.habit_logs (habit_id, log_date desc);

drop trigger if exists habit_logs_set_updated_at on public.habit_logs;
create trigger habit_logs_set_updated_at
  before update on public.habit_logs
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.habit_logs to authenticated;
revoke all on table public.habit_logs from anon;
alter table public.habit_logs enable row level security;

create policy "habit_logs_select_own" on public.habit_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "habit_logs_insert_own" on public.habit_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "habit_logs_update_own" on public.habit_logs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "habit_logs_delete_own" on public.habit_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Goal milestones
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  target_date date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint goal_milestones_goal_owner_fkey
    foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

create index if not exists goal_milestones_user_goal_idx
  on public.goal_milestones (user_id, goal_id, sort_order);

drop trigger if exists goal_milestones_set_updated_at on public.goal_milestones;
create trigger goal_milestones_set_updated_at
  before update on public.goal_milestones
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.goal_milestones to authenticated;
revoke all on table public.goal_milestones from anon;
alter table public.goal_milestones enable row level security;

create policy "goal_milestones_select_own" on public.goal_milestones
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "goal_milestones_insert_own" on public.goal_milestones
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "goal_milestones_update_own" on public.goal_milestones
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "goal_milestones_delete_own" on public.goal_milestones
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 5. Explicit goal links (tasks, habits, or future learning technologies)
create table if not exists public.goal_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null,
  entity_type text not null check (entity_type in ('task', 'habit', 'learning_technology')),
  entity_id uuid not null,
  created_at timestamptz not null default now(),
  constraint goal_links_unique_link unique (goal_id, entity_type, entity_id),
  constraint goal_links_goal_owner_fkey
    foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

create index if not exists goal_links_user_goal_idx on public.goal_links (user_id, goal_id);
create index if not exists goal_links_user_entity_idx on public.goal_links (user_id, entity_type, entity_id);

grant select, insert, delete on table public.goal_links to authenticated;
revoke all on table public.goal_links from anon;
alter table public.goal_links enable row level security;

create policy "goal_links_select_own" on public.goal_links
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "goal_links_insert_own" on public.goal_links
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "goal_links_delete_own" on public.goal_links
  for delete to authenticated using ((select auth.uid()) = user_id);
