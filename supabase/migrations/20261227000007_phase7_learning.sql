-- Daymark Phase 7: Learning & Technologies (technologies, learning_topics, learning_topic_logs)
-- Requires Phase 1 migration (private.set_updated_at helper).

-- 1. Technologies / skills (no mandatory daily study targets per PRD §5.9)
create table if not exists public.technologies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null default 'Programming'
    check (char_length(trim(category)) between 1 and 60),
  proficiency text not null default 'beginner'
    check (proficiency in ('beginner', 'intermediate', 'advanced', 'expert')),
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint technologies_id_user_id_key unique (id, user_id)
);

create index if not exists technologies_user_status_idx
  on public.technologies (user_id, status);

drop trigger if exists technologies_set_updated_at on public.technologies;
create trigger technologies_set_updated_at
  before update on public.technologies
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.technologies to authenticated;
revoke all on table public.technologies from anon;
alter table public.technologies enable row level security;

create policy "technologies_select_own" on public.technologies
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "technologies_insert_own" on public.technologies
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "technologies_update_own" on public.technologies
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "technologies_delete_own" on public.technologies
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Learning topics belonging to a technology
create table if not exists public.learning_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  technology_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  is_completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint learning_topics_id_user_id_key unique (id, user_id),
  constraint learning_topics_tech_owner_fkey
    foreign key (technology_id, user_id)
    references public.technologies (id, user_id)
    on delete cascade
);

create index if not exists learning_topics_user_tech_idx
  on public.learning_topics (user_id, technology_id, sort_order);

drop trigger if exists learning_topics_set_updated_at on public.learning_topics;
create trigger learning_topics_set_updated_at
  before update on public.learning_topics
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.learning_topics to authenticated;
revoke all on table public.learning_topics from anon;
alter table public.learning_topics enable row level security;

create policy "learning_topics_select_own" on public.learning_topics
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "learning_topics_insert_own" on public.learning_topics
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "learning_topics_update_own" on public.learning_topics
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "learning_topics_delete_own" on public.learning_topics
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Completion history log (preserves dated status changes for Weekly Review)
create table if not exists public.learning_topic_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic_id uuid not null,
  technology_id uuid not null,
  status text not null check (status in ('completed', 'reopened')),
  logged_at timestamptz not null default now(),
  constraint learning_topic_logs_topic_owner_fkey
    foreign key (topic_id, user_id)
    references public.learning_topics (id, user_id)
    on delete cascade,
  constraint learning_topic_logs_tech_owner_fkey
    foreign key (technology_id, user_id)
    references public.technologies (id, user_id)
    on delete cascade
);

create index if not exists learning_topic_logs_user_date_idx
  on public.learning_topic_logs (user_id, logged_at desc);

grant select, insert, delete on table public.learning_topic_logs to authenticated;
revoke all on table public.learning_topic_logs from anon;
alter table public.learning_topic_logs enable row level security;

create policy "learning_topic_logs_select_own" on public.learning_topic_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "learning_topic_logs_insert_own" on public.learning_topic_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "learning_topic_logs_delete_own" on public.learning_topic_logs
  for delete to authenticated using ((select auth.uid()) = user_id);
