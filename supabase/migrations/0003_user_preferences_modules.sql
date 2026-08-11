-- =====================================================================
-- Personal OS — Onboarding module preferences
-- =====================================================================

-- Which optional modules the user wants to see in the navigation.
-- Possible values: 'shopping', 'trips', 'studies'.
alter table public.user_preferences
  add column if not exists enabled_modules text[] not null default '{shopping,trips,studies}';
