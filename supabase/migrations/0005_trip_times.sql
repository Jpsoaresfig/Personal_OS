-- =====================================================================
-- Personal OS — Trip departure/return times
-- =====================================================================

alter table public.trips
  add column if not exists departure_time time,
  add column if not exists return_time time;
