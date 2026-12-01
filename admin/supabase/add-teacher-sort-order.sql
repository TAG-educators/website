-- Adds a manual display order for faculty (set from Admin > Faculty).
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table public.teachers
  add column if not exists sort_order integer not null default 0;

-- Start from the current alphabetical order so nothing jumps around.
with ranked as (
  select id, row_number() over (order by name) - 1 as rn
  from public.teachers
)
update public.teachers t
set sort_order = ranked.rn
from ranked
where t.id = ranked.id
  and t.sort_order = 0;
