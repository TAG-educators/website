import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { missingPushEnv, sendPush } from "@/lib/push-server";

// Called by a Supabase Database Webhook on INSERT into public.registrations.
// The webhook must send the header  x-webhook-secret: <PUSH_WEBHOOK_SECRET>.

function secretMatches(given: string | null): boolean {
  const expected = process.env.PUSH_WEBHOOK_SECRET;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!secretMatches(request.headers.get("x-webhook-secret"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const missing = missingPushEnv();
  if (missing.length > 0) {
    return NextResponse.json({ error: `Missing env: ${missing.join(", ")}` }, { status: 500 });
  }

  const event = await request.json().catch(() => null);
  const record = event?.record;
  if (event?.type !== "INSERT" || event?.table !== "registrations" || !record) {
    return NextResponse.json({ skipped: true });
  }

  const name = String(record.student_name || "A student").trim();
  const courses: string[] = Array.isArray(record.courses) ? record.courses : [];
  const what =
    courses.length === 0 ? "" : courses.length === 1 ? ` for ${courses[0]}` : ` for ${courses.length} courses`;
  const body = `${name} registered${what}`;

  try {
    const result = await sendPush({
      title: "New registration",
      body: body.length > 140 ? `${body.slice(0, 137)}…` : body,
      url: record.id ? `/admin/registrations/${record.id}` : "/admin/registrations",
      tag: record.id ? `registration-${record.id}` : undefined,
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Push failed" }, { status: 500 });
  }
}
