-- Adds batch timing per course level (set from Admin > Courses > edit).
-- Shape: { "AS Level": { "days": "Mon & Wed", "time": "19:00", "durationMins": 90 }, ... }
-- "time" is Pakistan time (24h); the website shows it in each visitor's local time.
-- A level without a time keeps the website's default timing.
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table public.courses
  add column if not exists level_schedules jsonb not null default '{}'::jsonb;
