-- Adds editable section headings for the faculty profile page (set from Admin > Faculty > edit).
-- Shape: { "experience": "...", "qualifications": "...", "expertise": "...", "coursesTaught": "..." }
-- A missing or blank heading uses the website's default text.
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table public.teachers
  add column if not exists section_headings jsonb not null default '{}'::jsonb;
