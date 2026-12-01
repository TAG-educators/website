-- Adds per-level pricing for courses (set from Admin > Courses > edit).
-- Shape: { "O Level": { "price": 21000, "originalPrice": 35000 }, "A Level": { ... } }
-- Run once in the Supabase SQL editor. Safe to re-run. Existing courses keep
-- using their single price/original_price until you save per-level prices.

alter table public.courses
  add column if not exists level_prices jsonb not null default '{}'::jsonb;
