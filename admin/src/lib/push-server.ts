// Server-only: sends Web Push notifications to subscribed admin devices.
// Never import this from a client component — it uses the service role key.

import { createClient } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

const REQUIRED_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
  "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT",
] as const;

export function missingPushEnv(): string[] {
  return REQUIRED_ENV.filter((name) => !process.env[name]);
}

export function serviceClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Sends to every subscribed device, or only one admin's devices when userId is given. */
export async function sendPush(payload: PushPayload, userId?: string) {
  setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );

  const db = serviceClient();
  let query = db.from("push_subscriptions").select("id, endpoint, p256dh, auth");
  if (userId) query = query.eq("user_id", userId);
  const { data: subs, error } = await query;
  if (error) throw new Error(error.message);

  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(
    (subs ?? []).map((s) =>
      sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, {
        TTL: 60 * 60 * 24,
      }),
    ),
  );

  // 404/410 mean the device unsubscribed or the app was removed: forget it.
  const expired = (subs ?? []).filter((_, i) => {
    const r = results[i];
    return (
      r.status === "rejected" &&
      r.reason instanceof WebPushError &&
      (r.reason.statusCode === 404 || r.reason.statusCode === 410)
    );
  });
  if (expired.length > 0) {
    await db.from("push_subscriptions").delete().in("id", expired.map((s) => s.id));
  }

  const sent = results.filter((r) => r.status === "fulfilled").length;
  return { sent, expired: expired.length, failed: results.length - sent - expired.length };
}
