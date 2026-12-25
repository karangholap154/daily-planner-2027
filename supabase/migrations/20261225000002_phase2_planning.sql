-- Daymark Phase 2: Planning foundation (tasks, subtasks, recurrence, occurrences, calendar events, time blocks)
-- Requires Phase 1 migration (private.set_updated_at helper).

-- 1. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  category text not null default 'Personal' check (char_length(trim(category)) between 1 and 60),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed', 'cancelled')),
  start_date date,
  due_date date,
  start_time time,
  end_time time,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_id_user_id_key unique (id, user_id),
  constraint tasks_valid_date_range check (
    due_date is null or start_date is null or due_date >= start_date
  ),
  constraint tasks_valid_time_range check (
    (start_time is null and end_time is null)
    or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

comment on table public.tasks is
  'User tasks with optional multi-day ranges, times, priority, and status. Overdue is derived, never stored.';

create index if not exists tasks_user_due_date_idx on public.tasks (user_id, due_date);
create index if not exists tasks_user_status_idx on public.tasks (user_id, status);
create index if not exists tasks_user_start_date_idx on public.tasks (user_id, start_date);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.tasks to authenticated;
revoke all on table public.tasks from anon;
alter table public.tasks enable row level security;

create policy "tasks_select_own" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Subtasks (composite FK guarantees child cannot attach to another user's task)
create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  is_completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subtasks_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

create index if not exists subtasks_user_task_idx on public.subtasks (user_id, task_id, sort_order);

drop trigger if exists subtasks_set_updated_at on public.subtasks;
create trigger subtasks_set_updated_at
  before update on public.subtasks
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.subtasks to authenticated;
revoke all on table public.subtasks from anon;
alter table public.subtasks enable row level security;

create policy "subtasks_select_own" on public.subtasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "subtasks_insert_own" on public.subtasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "subtasks_update_own" on public.subtasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "subtasks_delete_own" on public.subtasks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Task recurrence rules (1 optional rule per task; weekdays use ISO 1=Mon..7=Sun)
create table if not exists public.task_recurrence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null unique,
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly')),
  interval_count integer not null default 1 check (interval_count between 1 and 365),
  weekdays smallint[] check (
    weekdays is null
    or (array_length(weekdays, 1) >= 1 and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
  ),
  start_date date not null,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint task_recurrence_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade,
  constraint task_recurrence_valid_dates check (end_date is null or end_date >= start_date)
);

create index if not exists task_recurrence_user_idx on public.task_recurrence (user_id, is_active);

drop trigger if exists task_recurrence_set_updated_at on public.task_recurrence;
create trigger task_recurrence_set_updated_at
  before update on public.task_recurrence
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.task_recurrence to authenticated;
revoke all on table public.task_recurrence from anon;
alter table public.task_recurrence enable row level security;

create policy "task_recurrence_select_own" on public.task_recurrence
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "task_recurrence_insert_own" on public.task_recurrence
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "task_recurrence_update_own" on public.task_recurrence
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "task_recurrence_delete_own" on public.task_recurrence
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Task occurrences (per-date status & single-occurrence overrides; unique prevents duplicates)
create table if not exists public.task_occurrences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null,
  occurrence_date date not null,
  override_title text check (override_title is null or char_length(trim(override_title)) between 1 and 200),
  override_notes text,
  override_due_date date,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed', 'cancelled')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint task_occurrences_unique_date unique (task_id, occurrence_date),
  constraint task_occurrences_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

create index if not exists task_occurrences_user_date_idx
  on public.task_occurrences (user_id, occurrence_date);

drop trigger if exists task_occurrences_set_updated_at on public.task_occurrences;
create trigger task_occurrences_set_updated_at
  before update on public.task_occurrences
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.task_occurrences to authenticated;
revoke all on table public.task_occurrences from anon;
alter table public.task_occurrences enable row level security;

create policy "task_occurrences_select_own" on public.task_occurrences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "task_occurrences_insert_own" on public.task_occurrences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "task_occurrences_update_own" on public.task_occurrences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "task_occurrences_delete_own" on public.task_occurrences
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 5. Calendar events
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  start_date date not null,
  end_date date not null,
  is_all_day boolean not null default false,
  start_time time,
  end_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_events_valid_dates check (end_date >= start_date),
  constraint calendar_events_valid_times check (
    is_all_day
    or (
      start_time is not null
      and end_time is not null
      and (end_date > start_date or end_time > start_time)
    )
  )
);

create index if not exists calendar_events_user_dates_idx
  on public.calendar_events (user_id, start_date, end_date);

drop trigger if exists calendar_events_set_updated_at on public.calendar_events;
create trigger calendar_events_set_updated_at
  before update on public.calendar_events
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.calendar_events to authenticated;
revoke all on table public.calendar_events from anon;
alter table public.calendar_events enable row level security;

create policy "calendar_events_select_own" on public.calendar_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "calendar_events_insert_own" on public.calendar_events
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "calendar_events_update_own" on public.calendar_events
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "calendar_events_delete_own" on public.calendar_events
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 6. Time blocks (shown on Day line and calendar views; optional link to a task)
create table if not exists public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  block_date date not null,
  start_time time not null,
  end_time time not null,
  task_id uuid,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint time_blocks_valid_time_range check (end_time > start_time),
  constraint time_blocks_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id)
    on delete set null (task_id)
);

create index if not exists time_blocks_user_date_idx
  on public.time_blocks (user_id, block_date, start_time);

drop trigger if exists time_blocks_set_updated_at on public.time_blocks;
create trigger time_blocks_set_updated_at
  before update on public.time_blocks
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.time_blocks to authenticated;
revoke all on table public.time_blocks from anon;
alter table public.time_blocks enable row level security;

create policy "time_blocks_select_own" on public.time_blocks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "time_blocks_insert_own" on public.time_blocks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "time_blocks_update_own" on public.time_blocks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "time_blocks_delete_own" on public.time_blocks
  for delete to authenticated using ((select auth.uid()) = user_id);
