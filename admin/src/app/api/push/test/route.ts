import { NextResponse } from "next/server";
import { missingPushEnv, sendPush, serviceClient } from "@/lib/push-server";

// Sends a test notification to the signed-in admin's own devices.
export async function POST(request: Request) {
  const missing = missingPushEnv();
  if (missing.length > 0) {
    return NextResponse.json({ error: `Notifications aren't set up on the server yet (missing ${missing.join(", ")}).` }, { status: 500 });
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { data, error } = await serviceClient().auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  try {
    const result = await sendPush(
      {
        title: "Notifications are working",
        body: "You'll get a notification here when a new registration arrives.",
        url: "/admin/registrations",
        tag: "test",
      },
      data.user.id,
    );
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Push failed" }, { status: 500 });
  }
}
