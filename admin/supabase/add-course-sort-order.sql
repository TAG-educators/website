-- Adds a manual display order for courses (set from Admin > Courses).
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table public.courses
  add column if not exists sort_order integer not null default 0;

-- Start from the current alphabetical order so nothing jumps around.
with ranked as (
  select id, row_number() over (order by title) - 1 as rn
  from public.courses
)
update public.courses c
set sort_order = ranked.rn
from ranked
where c.id = ranked.id
  and c.sort_order = 0;
