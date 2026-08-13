alter table public.events
  add column if not exists done boolean not null default false;
