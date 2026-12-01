-- Adds sub-levels (e.g. Math P1, Math S1) with their own prices under each course level.
-- Shape: { "AS Level": [ { "name": "Math P1", "price": 0, "originalPrice": 0 }, ... ], ... }
-- A sub-level with price 0 is charged at 40% of its level's price on the website.
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table public.courses
  add column if not exists sub_levels jsonb not null default '{}'::jsonb;

-- Mathematics starts with the papers that were hard-coded on the website
-- (Cambridge 9709: P1/M1/S1 at AS, P3/S2 at A2). Edit them in Admin > Courses.
update public.courses
set sub_levels = jsonb_build_object(
  'AS Level', '[
    {"name": "Math P1", "price": 0, "originalPrice": 0},
    {"name": "Math M1", "price": 0, "originalPrice": 0},
    {"name": "Math S1", "price": 0, "originalPrice": 0}
  ]'::jsonb,
  'A2 Level', '[
    {"name": "Math P3", "price": 0, "originalPrice": 0},
    {"name": "Math S2", "price": 0, "originalPrice": 0}
  ]'::jsonb
)
where slug = 'mathematics'
  and sub_levels = '{}'::jsonb;
