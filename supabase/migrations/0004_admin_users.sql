-- =====================================================================
-- Personal OS — Admin users
-- =====================================================================

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_select_own" on public.admin_users;
create policy "admin_select_own" on public.admin_users
  for select using (auth.uid() = id);
