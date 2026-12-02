-- Adds editable section headings for the public course page (set with the pencil
-- icons in Admin > Courses > edit). A missing or blank heading uses the default text.
-- Shape: { "eyebrow": "...", "chooseLevel": "...", "chooseSubLevel": "...",
--          "whatYouLearn": "...", "courseStructure": "..." }
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table public.courses
  add column if not exists section_headings jsonb not null default '{}'::jsonb;
