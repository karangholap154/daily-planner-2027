-- Daymark Phase 4: Personal Finance (income, expense categories, expenses, budgets, emergency fund, savings goals, contributions, financial snapshots)
-- Requires Phase 1 migration (private.set_updated_at helper).
-- Source-of-truth note:
--   * Savings & emergency fund balances = opening_balance + SUM(savings_contributions.amount).
--   * Savings contributions are NEVER recorded as expenses or income (no double-counting).
--   * Financial snapshots explicitly separate cash_savings from investments for Phase 5 FI projections.

-- 1. Income records
create table if not exists public.income_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  received_date date not null,
  source text not null check (char_length(trim(source)) between 1 and 120),
  notes text not null default '',
  is_recurring boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists income_records_user_date_idx
  on public.income_records (user_id, received_date desc);

drop trigger if exists income_records_set_updated_at on public.income_records;
create trigger income_records_set_updated_at
  before update on public.income_records
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.income_records to authenticated;
revoke all on table public.income_records from anon;
alter table public.income_records enable row level security;

create policy "income_records_select_own" on public.income_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "income_records_insert_own" on public.income_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "income_records_update_own" on public.income_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "income_records_delete_own" on public.income_records
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Expense categories (default + custom, archived instead of hard-deleted when referenced)
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  is_default boolean not null default false,
  is_archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expense_categories_id_user_id_key unique (id, user_id)
);

create unique index if not exists expense_categories_user_name_key
  on public.expense_categories (user_id, lower(name));
create index if not exists expense_categories_user_sort_idx
  on public.expense_categories (user_id, is_archived, sort_order);

drop trigger if exists expense_categories_set_updated_at on public.expense_categories;
create trigger expense_categories_set_updated_at
  before update on public.expense_categories
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.expense_categories to authenticated;
revoke all on table public.expense_categories from anon;
alter table public.expense_categories enable row level security;

create policy "expense_categories_select_own" on public.expense_categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "expense_categories_insert_own" on public.expense_categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "expense_categories_update_own" on public.expense_categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "expense_categories_delete_own" on public.expense_categories
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Expense records (composite FK enforces same-user category ownership)
create table if not exists public.expense_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  expense_date date not null,
  category_id uuid not null,
  description text not null check (char_length(trim(description)) between 1 and 200),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expense_records_category_owner_fkey
    foreign key (category_id, user_id)
    references public.expense_categories (id, user_id)
    on delete restrict
);

create index if not exists expense_records_user_date_idx
  on public.expense_records (user_id, expense_date desc);
create index if not exists expense_records_user_category_idx
  on public.expense_records (user_id, category_id);

drop trigger if exists expense_records_set_updated_at on public.expense_records;
create trigger expense_records_set_updated_at
  before update on public.expense_records
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.expense_records to authenticated;
revoke all on table public.expense_records from anon;
alter table public.expense_records enable row level security;

create policy "expense_records_select_own" on public.expense_records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "expense_records_insert_own" on public.expense_records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "expense_records_update_own" on public.expense_records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "expense_records_delete_own" on public.expense_records
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Monthly budgets (category_id NULL = overall monthly spending budget)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month_start date not null check (extract(day from month_start) = 1),
  category_id uuid,
  amount numeric(14, 2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_category_owner_fkey
    foreign key (category_id, user_id)
    references public.expense_categories (id, user_id)
    on delete cascade
);

create unique index if not exists budgets_user_month_overall_key
  on public.budgets (user_id, month_start)
  where category_id is null;
create unique index if not exists budgets_user_month_category_key
  on public.budgets (user_id, month_start, category_id)
  where category_id is not null;
create index if not exists budgets_user_month_idx
  on public.budgets (user_id, month_start desc);

drop trigger if exists budgets_set_updated_at on public.budgets;
create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.budgets to authenticated;
revoke all on table public.budgets from anon;
alter table public.budgets enable row level security;

create policy "budgets_select_own" on public.budgets
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "budgets_insert_own" on public.budgets
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "budgets_update_own" on public.budgets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "budgets_delete_own" on public.budgets
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 5. Emergency fund (1 row per user; current balance = opening_balance + contributions)
create table if not exists public.emergency_fund (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  target_amount numeric(14, 2) not null default 0 check (target_amount >= 0),
  opening_balance numeric(14, 2) not null default 0 check (opening_balance >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists emergency_fund_set_updated_at on public.emergency_fund;
create trigger emergency_fund_set_updated_at
  before update on public.emergency_fund
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.emergency_fund to authenticated;
revoke all on table public.emergency_fund from anon;
alter table public.emergency_fund enable row level security;

create policy "emergency_fund_select_own" on public.emergency_fund
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "emergency_fund_insert_own" on public.emergency_fund
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "emergency_fund_update_own" on public.emergency_fund
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "emergency_fund_delete_own" on public.emergency_fund
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 6. Savings goals (current balance = opening_balance + SUM(savings_contributions))
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  target_amount numeric(14, 2) not null check (target_amount > 0),
  opening_balance numeric(14, 2) not null default 0 check (opening_balance >= 0),
  target_date date,
  notes text not null default '',
  status text not null default 'active'
    check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint savings_goals_id_user_id_key unique (id, user_id)
);

create index if not exists savings_goals_user_status_idx
  on public.savings_goals (user_id, status);

drop trigger if exists savings_goals_set_updated_at on public.savings_goals;
create trigger savings_goals_set_updated_at
  before update on public.savings_goals
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.savings_goals to authenticated;
revoke all on table public.savings_goals from anon;
alter table public.savings_goals enable row level security;

create policy "savings_goals_select_own" on public.savings_goals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "savings_goals_insert_own" on public.savings_goals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "savings_goals_update_own" on public.savings_goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "savings_goals_delete_own" on public.savings_goals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 7. Savings contributions (positive = deposit, negative = withdrawal; never counted as expenses)
create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('savings_goal', 'emergency_fund')),
  savings_goal_id uuid,
  amount numeric(14, 2) not null check (amount <> 0),
  contribution_date date not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  constraint savings_contributions_target_check check (
    (target_type = 'savings_goal' and savings_goal_id is not null)
    or (target_type = 'emergency_fund' and savings_goal_id is null)
  ),
  constraint savings_contributions_goal_owner_fkey
    foreign key (savings_goal_id, user_id)
    references public.savings_goals (id, user_id)
    on delete cascade
);

create index if not exists savings_contributions_user_date_idx
  on public.savings_contributions (user_id, contribution_date desc);
create index if not exists savings_contributions_goal_idx
  on public.savings_contributions (user_id, savings_goal_id);

grant select, insert, delete on table public.savings_contributions to authenticated;
revoke all on table public.savings_contributions from anon;
alter table public.savings_contributions enable row level security;

create policy "savings_contributions_select_own" on public.savings_contributions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "savings_contributions_insert_own" on public.savings_contributions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "savings_contributions_delete_own" on public.savings_contributions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 8. Financial snapshots (cash savings vs investments separated for Phase 5 FI calculator)
create table if not exists public.financial_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  snapshot_date date not null,
  cash_savings numeric(14, 2) not null default 0 check (cash_savings >= 0),
  investments numeric(14, 2) not null default 0 check (investments >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint financial_snapshots_unique_date unique (user_id, snapshot_date)
);

create index if not exists financial_snapshots_user_date_idx
  on public.financial_snapshots (user_id, snapshot_date desc);

drop trigger if exists financial_snapshots_set_updated_at on public.financial_snapshots;
create trigger financial_snapshots_set_updated_at
  before update on public.financial_snapshots
  for each row execute function private.set_updated_at();

grant select, insert, update, delete on table public.financial_snapshots to authenticated;
revoke all on table public.financial_snapshots from anon;
alter table public.financial_snapshots enable row level security;

create policy "financial_snapshots_select_own" on public.financial_snapshots
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "financial_snapshots_insert_own" on public.financial_snapshots
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "financial_snapshots_update_own" on public.financial_snapshots
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "financial_snapshots_delete_own" on public.financial_snapshots
  for delete to authenticated using ((select auth.uid()) = user_id);
