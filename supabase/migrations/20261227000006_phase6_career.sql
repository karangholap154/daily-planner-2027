-- Daymark Phase 6: Career management (employment_records, appraisal_records, job_applications, interview_records)
-- Requires Phase 1 migration (private.set_updated_at helper).

-- 1. Employment history
create table if not exists public.employment_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company text not null check (char_length(trim(company)) between 1 and 160),
  job_title text not null check (char_length(trim(job_title)) between 1 and 160),
  employment_type text not null default 'Full-time'
    check (char_length(trim(employment_type)) between 1 and 60),
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  location_mode text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employment_records_id_user_id_key unique (id, user_id),
  constraint employment_records_valid_dates check (
    end_date is null or end_date >= start_date
  )
);

create index if not exists employment_records_user_start_idx
  on public.employment_records (user_id, start_date desc);

drop trigger if exists employment_records_set_updated_at on public.employment_records;
create trigger employment_records_set_updated_at
  before update on public.employment_records
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.employment_records to authenticated;
revoke all on table public.employment_records from anon;
alter table public.employment_records enable row level security;

create policy "employment_records_select_own" on public.employment_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "employment_records_insert_own" on public.employment_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "employment_records_update_own" on public.employment_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "employment_records_delete_own" on public.employment_records
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Appraisal & salary history (append-only historical records; change % calculated dynamically)
create table if not exists public.appraisal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  employment_id uuid not null,
  effective_date date not null,
  previous_compensation numeric(14, 2) check (previous_compensation is null or previous_compensation >= 0),
  new_compensation numeric(14, 2) not null check (new_compensation >= 0),
  monthly_take_home numeric(14, 2) check (monthly_take_home is null or monthly_take_home >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appraisal_records_employment_owner_fkey
    foreign key (employment_id, user_id)
    references public.employment_records (id, user_id)
    on delete cascade
);

create index if not exists appraisal_records_user_date_idx
  on public.appraisal_records (user_id, effective_date desc);
create index if not exists appraisal_records_employment_idx
  on public.appraisal_records (user_id, employment_id);

drop trigger if exists appraisal_records_set_updated_at on public.appraisal_records;
create trigger appraisal_records_set_updated_at
  before update on public.appraisal_records
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.appraisal_records to authenticated;
revoke all on table public.appraisal_records from anon;
alter table public.appraisal_records enable row level security;

create policy "appraisal_records_select_own" on public.appraisal_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "appraisal_records_insert_own" on public.appraisal_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "appraisal_records_update_own" on public.appraisal_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "appraisal_records_delete_own" on public.appraisal_records
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Job applications
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company text not null check (char_length(trim(company)) between 1 and 160),
  role_title text not null check (char_length(trim(role_title)) between 1 and 160),
  job_url text not null default '',
  date_applied date,
  status text not null default 'interested'
    check (status in ('interested', 'preparing', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn')),
  expected_compensation numeric(14, 2) check (expected_compensation is null or expected_compensation >= 0),
  location_mode text not null default '',
  next_follow_up_date date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint job_applications_id_user_id_key unique (id, user_id)
);

create index if not exists job_applications_user_status_idx
  on public.job_applications (user_id, status);
create index if not exists job_applications_user_followup_idx
  on public.job_applications (user_id, next_follow_up_date);

drop trigger if exists job_applications_set_updated_at on public.job_applications;
create trigger job_applications_set_updated_at
  before update on public.job_applications
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.job_applications to authenticated;
revoke all on table public.job_applications from anon;
alter table public.job_applications enable row level security;

create policy "job_applications_select_own" on public.job_applications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "job_applications_insert_own" on public.job_applications
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "job_applications_update_own" on public.job_applications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "job_applications_delete_own" on public.job_applications
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Interview rounds (composite FK enforces same-user application ownership)
create table if not exists public.interview_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  application_id uuid not null,
  round_name text not null check (char_length(trim(round_name)) between 1 and 120),
  scheduled_at timestamptz,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed', 'cancelled')),
  outcome text not null default 'pending'
    check (outcome in ('pending', 'passed', 'rejected', 'on_hold')),
  topics_notes text not null default '',
  feedback text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint interview_records_application_owner_fkey
    foreign key (application_id, user_id)
    references public.job_applications (id, user_id)
    on delete cascade
);

create index if not exists interview_records_user_sched_idx
  on public.interview_records (user_id, scheduled_at);
create index if not exists interview_records_app_idx
  on public.interview_records (user_id, application_id);

drop trigger if exists interview_records_set_updated_at on public.interview_records;
create trigger interview_records_set_updated_at
  before update on public.interview_records
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.interview_records to authenticated;
revoke all on table public.interview_records from anon;
alter table public.interview_records enable row level security;

create policy "interview_records_select_own" on public.interview_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "interview_records_insert_own" on public.interview_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "interview_records_update_own" on public.interview_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "interview_records_delete_own" on public.interview_records
  for delete to authenticated using ((select auth.uid()) = user_id);
