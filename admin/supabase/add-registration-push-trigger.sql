-- Calls the admin app whenever a new registration is inserted, so it can send
-- push notifications to admins' phones. Same as a Supabase Database Webhook.
-- The request is sent in the background; a failure never blocks a registration.
--
-- The secret is NOT in this file. Store it once in Supabase Vault first
-- (SQL editor, using PUSH_WEBHOOK_SECRET from admin/.env.local):
--   select vault.create_secret('<the secret>', 'push_webhook_secret');
-- Then run this file. Safe to re-run.

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_new_registration()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  webhook_secret text;
begin
  select decrypted_secret into webhook_secret
  from vault.decrypted_secrets
  where name = 'push_webhook_secret'
  limit 1;

  if webhook_secret is null then
    return new;
  end if;

  perform net.http_post(
    url := 'https://admin.tageducators.com/api/push/new-registration',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', webhook_secret
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'registrations',
      'schema', 'public',
      'record', to_jsonb(new)
    )
  );
  return new;
end;
$$;

revoke all on function public.notify_new_registration() from public, anon, authenticated;

drop trigger if exists registrations_push_notify on public.registrations;
create trigger registrations_push_notify
  after insert on public.registrations
  for each row execute function public.notify_new_registration();
