-- Stores the devices that asked for "new registration" push notifications
-- (turned on from Admin > Settings > Notifications).
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- Each signed-in admin can only see/add/remove their own devices. The server
-- route that sends notifications reads all rows with the service role key.

create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text not null default '',
  created_at  timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
