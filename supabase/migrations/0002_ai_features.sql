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
