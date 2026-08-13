-- =====================================================================
-- Personal OS - FULL SCHEMA (migrations 0001 + 0002 + backfill)
-- Run once in Supabase Dashboard -> SQL Editor
-- Idempotent: safe to run again.
-- =====================================================================

-- =====================================================================
-- Personal OS — Initial Schema + RLS
-- Apply in Supabase SQL Editor or via: supabase db push
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, first_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(
      new.raw_user_meta_data->>'first_name',
      new.raw_user_meta_data->>'full_name',
      ''
    )
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.financial_categories (user_id, name, type, color, icon, is_default)
  select new.id, name, type, color, icon, true
  from (values
    ('Moradia',     'expense', '#6366f1', 'home'),
    ('Alimentação', 'expense', '#22c55e', 'utensils'),
    ('Transporte',  'expense', '#f59e0b', 'bus'),
    ('Estudos',     'expense', '#8b5cf6', 'book'),
    ('Lazer',       'expense', '#ec4899', 'party-popper'),
    ('Saúde',       'expense', '#ef4444', 'heart-pulse'),
    ('Viagem',      'expense', '#06b6d4', 'plane'),
    ('Compras',     'expense', '#10b981', 'shopping-bag'),
    ('Assinaturas', 'expense', '#3b82f6', 'repeat'),
    ('Outros',      'expense', '#94a3b8', 'ellipsis'),
    ('Salário',     'income',  '#22c55e', 'banknote'),
    ('Outros rendimentos', 'income', '#94a3b8', 'ellipsis')
  ) as t(name, type, color, icon)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  first_name text not null default '',
  avatar_url text,
  university text,
  course text,
  city text,
  timezone text not null default 'Europe/Madrid',
  currency text not null default 'EUR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- User preferences
-- ---------------------------------------------------------------------
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  theme text not null default 'system',
  language text not null default 'pt-BR',
  first_day_of_week int not null default 1,
  date_format text not null default 'dd/MM/yyyy',
  ai_proactive boolean not null default true,
  ai_suggestions boolean not null default true,
  financial_alerts boolean not null default true,
  academic_alerts boolean not null default true,
  weekly_goal_minutes int not null default 420,
  enabled_modules text[] not null default '{shopping,trips,studies}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- AI
-- ---------------------------------------------------------------------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Nova conversa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists ai_conversations_set_updated_at on public.ai_conversations;
create trigger ai_conversations_set_updated_at
  before update on public.ai_conversations
  for each row execute procedure public.set_updated_at();

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text,
  data jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'fact' check (type in ('preference', 'fact', 'context', 'goal', 'habit')),
  key text not null,
  value text not null,
  source text,
  importance int not null default 1,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, type, key)
);

drop trigger if exists ai_memory_set_updated_at on public.ai_memory;
create trigger ai_memory_set_updated_at
  before update on public.ai_memory
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- Events / reminders / notifications
-- ---------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  start_at timestamptz not null,
  end_at timestamptz,
  all_day boolean not null default false,
  location text,
  category text,
  color text,
  recurrence_rule text,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at
  before update on public.events
  for each row execute procedure public.set_updated_at();

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null,
  entity_id uuid,
  remind_at timestamptz not null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  body text,
  link text,
  payload jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------
create table if not exists public.task_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text,
  icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists task_categories_set_updated_at on public.task_categories;
create trigger task_categories_set_updated_at
  before update on public.task_categories
  for each row execute procedure public.set_updated_at();

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.task_categories(id) on delete set null,
  title text not null,
  description text,
  status text not null default 'todo'
    check (status in ('backlog', 'todo', 'in_progress', 'done')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  due_at timestamptz,
  completed_at timestamptz,
  estimated_minutes int,
  color text,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute procedure public.set_updated_at();

create table if not exists public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Finance
-- ---------------------------------------------------------------------
create table if not exists public.financial_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'expense' check (type in ('expense', 'income')),
  color text,
  icon text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

drop trigger if exists financial_categories_set_updated_at on public.financial_categories;
create trigger financial_categories_set_updated_at
  before update on public.financial_categories
  for each row execute procedure public.set_updated_at();

create table if not exists public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'checking' check (type in ('checking', 'cash', 'savings', 'credit_card')),
  balance numeric(14,2) not null default 0,
  currency text not null default 'EUR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists financial_accounts_set_updated_at on public.financial_accounts;
create trigger financial_accounts_set_updated_at
  before update on public.financial_accounts
  for each row execute procedure public.set_updated_at();

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.financial_categories(id) on delete set null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'EUR',
  description text,
  expense_date date not null default current_date,
  payment_method text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists expenses_set_updated_at on public.expenses;
create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute procedure public.set_updated_at();

create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.financial_categories(id) on delete set null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'EUR',
  description text,
  income_date date not null default current_date,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists income_set_updated_at on public.income;
create trigger income_set_updated_at
  before update on public.income
  for each row execute procedure public.set_updated_at();

create table if not exists public.recurring_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.financial_categories(id) on delete set null,
  name text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'EUR',
  frequency text not null default 'monthly'
    check (frequency in ('weekly', 'monthly', 'yearly', 'custom')),
  day_of_month int,
  active boolean not null default true,
  next_due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists recurring_bills_set_updated_at on public.recurring_bills;
create trigger recurring_bills_set_updated_at
  before update on public.recurring_bills
  for each row execute procedure public.set_updated_at();

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recurring_bill_id uuid references public.recurring_bills(id) on delete set null,
  category_id uuid references public.financial_categories(id) on delete set null,
  name text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'EUR',
  due_date date not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'overdue')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists bills_set_updated_at on public.bills;
create trigger bills_set_updated_at
  before update on public.bills
  for each row execute procedure public.set_updated_at();

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.financial_categories(id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 0),
  period text not null default 'monthly' check (period in ('weekly', 'monthly')),
  period_start date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists budgets_set_updated_at on public.budgets;
create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- Studies
-- ---------------------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  professor text,
  room text,
  credits int,
  semester text,
  color text,
  schedule jsonb default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute procedure public.set_updated_at();

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  description text,
  due_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'submitted', 'graded')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists assignments_set_updated_at on public.assignments;
create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute procedure public.set_updated_at();

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  exam_date date not null,
  start_at time,
  location text,
  content text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists exams_set_updated_at on public.exams;
create trigger exams_set_updated_at
  before update on public.exams
  for each row execute procedure public.set_updated_at();

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  topic text,
  duration_minutes int not null default 60,
  studied_at date not null default current_date,
  productivity int check (productivity between 1 and 5),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Home
-- ---------------------------------------------------------------------
create table if not exists public.home_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  area text,
  frequency text,
  due_at timestamptz,
  done boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists home_tasks_set_updated_at on public.home_tasks;
create trigger home_tasks_set_updated_at
  before update on public.home_tasks
  for each row execute procedure public.set_updated_at();

create table if not exists public.maintenance_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text,
  last_done date,
  next_due date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists maintenance_items_set_updated_at on public.maintenance_items;
create trigger maintenance_items_set_updated_at
  before update on public.maintenance_items
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- Shopping
-- ---------------------------------------------------------------------
create table if not exists public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists shopping_lists_set_updated_at on public.shopping_lists;
create trigger shopping_lists_set_updated_at
  before update on public.shopping_lists
  for each row execute procedure public.set_updated_at();

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  list_id uuid not null references public.shopping_lists(id) on delete cascade,
  name text not null,
  quantity int not null default 1,
  checked boolean not null default false,
  category text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Trips
-- ---------------------------------------------------------------------
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  destination text not null,
  image_url text,
  start_date date not null,
  end_date date not null,
  status text not null default 'planned'
    check (status in ('planned', 'ongoing', 'completed', 'cancelled')),
  budget numeric(14,2),
  currency text not null default 'EUR',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trips_set_updated_at on public.trips;
create trigger trips_set_updated_at
  before update on public.trips
  for each row execute procedure public.set_updated_at();

create table if not exists public.trip_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  type text not null default 'other'
    check (type in ('flight', 'hotel', 'activity', 'reservation', 'document', 'other')),
  title text not null,
  details text,
  cost numeric(14,2),
  currency text not null default 'EUR',
  at_time timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  content text not null default '',
  category text,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------
create index if not exists idx_profiles_id on public.profiles(id);
create index if not exists idx_preferences_user on public.user_preferences(user_id);
create index if not exists idx_events_user_start on public.events(user_id, start_at);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_at);
create index if not exists idx_subtasks_task on public.task_subtasks(task_id);
create index if not exists idx_expenses_user_date on public.expenses(user_id, expense_date);
create index if not exists idx_income_user_date on public.income(user_id, income_date);
create index if not exists idx_bills_user_due on public.bills(user_id, due_date);
create index if not exists idx_assignments_user_due on public.assignments(user_id, due_at);
create index if not exists idx_study_sessions_user_date on public.study_sessions(user_id, studied_at);
create index if not exists idx_trips_user_dates on public.trips(user_id, start_date);
create index if not exists idx_shopping_items_list on public.shopping_items(list_id);
create index if not exists idx_trip_items_trip on public.trip_items(trip_id);
create index if not exists idx_ai_messages_conversation on public.ai_messages(conversation_id);
create index if not exists idx_ai_memory_user on public.ai_memory(user_id);
create index if not exists idx_notifications_user on public.notifications(user_id);
create index if not exists idx_reminders_user_sent on public.reminders(user_id, sent_at);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_memory enable row level security;
alter table public.events enable row level security;
alter table public.reminders enable row level security;
alter table public.notifications enable row level security;
alter table public.task_categories enable row level security;
alter table public.tasks enable row level security;
alter table public.task_subtasks enable row level security;
alter table public.financial_categories enable row level security;
alter table public.financial_accounts enable row level security;
alter table public.expenses enable row level security;
alter table public.income enable row level security;
alter table public.recurring_bills enable row level security;
alter table public.bills enable row level security;
alter table public.budgets enable row level security;
alter table public.subjects enable row level security;
alter table public.assignments enable row level security;
alter table public.exams enable row level security;
alter table public.study_sessions enable row level security;
alter table public.home_tasks enable row level security;
alter table public.maintenance_items enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.shopping_items enable row level security;
alter table public.trips enable row level security;
alter table public.trip_items enable row level security;
alter table public.notes enable row level security;

-- ---------------------------------------------------------------------
-- RLS policies — standard owner-scoped policy generator
-- ---------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'user_preferences', 'ai_conversations', 'ai_messages',
    'ai_memory', 'events', 'reminders', 'notifications', 'task_categories',
    'tasks', 'task_subtasks', 'financial_categories', 'financial_accounts',
    'expenses', 'income', 'recurring_bills', 'bills', 'budgets', 'subjects',
    'assignments', 'exams', 'study_sessions', 'home_tasks',
    'maintenance_items', 'shopping_lists', 'shopping_items', 'trips',
    'trip_items', 'notes'
  ] loop
    execute format('drop policy if exists "owner_select_%s" on public.%I', tbl, tbl);
    execute format('drop policy if exists "owner_insert_%s" on public.%I', tbl, tbl);
    execute format('drop policy if exists "owner_update_%s" on public.%I', tbl, tbl);
    execute format('drop policy if exists "owner_delete_%s" on public.%I', tbl, tbl);

    execute format(
      'create policy "owner_select_%s" on public.%I for select using (user_id = auth.uid())',
      tbl, tbl
    );
    execute format(
      'create policy "owner_insert_%s" on public.%I for insert with check (user_id = auth.uid())',
      tbl, tbl
    );
    execute format(
      'create policy "owner_update_%s" on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid())',
      tbl, tbl
    );
    execute format(
      'create policy "owner_delete_%s" on public.%I for delete using (user_id = auth.uid())',
      tbl, tbl
    );
  end loop;
end;
$$;

-- Profiles uses `id` instead of `user_id`
drop policy if exists "owner_select_profiles" on public.profiles;
drop policy if exists "owner_update_profiles" on public.profiles;
drop policy if exists "owner_insert_profiles" on public.profiles;
create policy "owner_select_profiles" on public.profiles
  for select using (id = auth.uid());
create policy "owner_update_profiles" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy "owner_insert_profiles" on public.profiles
  for insert with check (id = auth.uid());
-- =====================================================================
-- Personal OS — AI features
-- =====================================================================

-- Text for standalone reminders (created by the AI assistant).
alter table public.reminders
  add column if not exists title text;

-- Pending actions awaiting user confirmation (pay_bill, delete_*, ...).
create table if not exists public.pending_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool text not null,
  args jsonb not null default '{}',
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create index if not exists idx_pending_actions_user on public.pending_actions(user_id, status);

alter table public.pending_actions enable row level security;

drop policy if exists "owner_select_pending_actions" on public.pending_actions;
drop policy if exists "owner_insert_pending_actions" on public.pending_actions;
drop policy if exists "owner_update_pending_actions" on public.pending_actions;
drop policy if exists "owner_delete_pending_actions" on public.pending_actions;

create policy "owner_select_pending_actions" on public.pending_actions
  for select using (user_id = auth.uid());
create policy "owner_insert_pending_actions" on public.pending_actions
  for insert with check (user_id = auth.uid());
create policy "owner_update_pending_actions" on public.pending_actions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner_delete_pending_actions" on public.pending_actions
  for delete using (user_id = auth.uid());
-- ---------------------------------------------------------------------
-- Backfill for users created BEFORE this schema was applied.
-- (Without this, your existing account would have no profile/preferences
--  and the app would bounce you to onboarding.)
-- ---------------------------------------------------------------------
insert into public.profiles (id, full_name, first_name)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(
    u.raw_user_meta_data->>'first_name',
    u.raw_user_meta_data->>'full_name',
    ''
  )
from auth.users u
on conflict (id) do nothing;

insert into public.user_preferences (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

do $$
declare
  u record;
  cnt int;
begin
  for u in select id from auth.users loop
    select count(*) into cnt
    from public.financial_categories
    where user_id = u.id;

    if cnt = 0 then
      insert into public.financial_categories (user_id, name, type, color, icon, is_default)
      select u.id, name, type, color, icon, true
      from (values
        ('Moradia',     'expense', '#6366f1', 'home'),
        ('Alimentação', 'expense', '#22c55e', 'utensils'),
        ('Transporte',  'expense', '#f59e0b', 'bus'),
        ('Estudos',     'expense', '#8b5cf6', 'book'),
        ('Lazer',       'expense', '#ec4899', 'party-popper'),
        ('Saúde',       'expense', '#ef4444', 'heart-pulse'),
        ('Viagem',      'expense', '#06b6d4', 'plane'),
        ('Compras',     'expense', '#10b981', 'shopping-bag'),
        ('Assinaturas', 'expense', '#3b82f6', 'repeat'),
        ('Outros',      'expense', '#94a3b8', 'ellipsis'),
        ('Salário',     'income',  '#22c55e', 'banknote'),
        ('Outros rendimentos', 'income', '#94a3b8', 'ellipsis')
      ) as t(name, type, color, icon);
    end if;
  end loop;
end;
$$;