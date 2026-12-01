"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Download, Send } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/admin/AuthProvider";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const raw = window.atob((base64String + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

// Chrome/Android fire this before showing their own install prompt.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export function PushNotificationsCard() {
  const { session } = useAuth();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));
    setInstalled(
      window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
    );

    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);

    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(ok);
    if (ok) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/admin", updateViaCache: "none" })
        .then((reg) => reg.pushManager.getSubscription())
        .then(setSubscription)
        .catch(() => setSupported(false));
    }

    return () => window.removeEventListener("beforeinstallprompt", onInstallPrompt);
  }, []);

  async function enable() {
    if (!VAPID_PUBLIC_KEY) {
      setMessage({ tone: "error", text: "Notifications aren't set up yet (NEXT_PUBLIC_VAPID_PUBLIC_KEY is missing)." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage({ tone: "error", text: "Notifications are blocked. Allow them for this site in your browser or phone settings, then try again." });
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      const json = sub.toJSON();
      const { error } = await supabase.from("push_subscriptions").upsert(
        {
          endpoint: sub.endpoint,
          p256dh: json.keys?.p256dh ?? "",
          auth: json.keys?.auth ?? "",
          user_agent: navigator.userAgent.slice(0, 300),
        },
        { onConflict: "endpoint" },
      );
      if (error) {
        await sub.unsubscribe();
        setMessage({
          tone: "error",
          text: error.message.includes("push_subscriptions")
            ? "Run admin/supabase/add-push-subscriptions.sql in Supabase first, then try again."
            : `Couldn't save this device: ${error.message}`,
        });
        return;
      }
      setSubscription(sub);
      setMessage({ tone: "ok", text: "Notifications are on for this device." });
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Couldn't turn on notifications." });
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (!subscription) return;
    setBusy(true);
    setMessage(null);
    await supabase.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
    await subscription.unsubscribe();
    setSubscription(null);
    setBusy(false);
    setMessage({ tone: "ok", text: "Notifications are off for this device." });
  }

  async function sendTest() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token ?? ""}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setMessage({ tone: "error", text: body.error ?? "Test failed." });
      else if (body.sent > 0) setMessage({ tone: "ok", text: "Test sent. It should appear in a few seconds." });
      else setMessage({ tone: "error", text: "No devices received it. Turn notifications off and on again." });
    } finally {
      setBusy(false);
    }
  }

  async function install() {
    await installEvent?.prompt();
    setInstallEvent(null);
  }

  return (
    <Card>
      <CardHeader title="Notifications" />
      <div className="p-4 space-y-4">
        <p className="text-[13px] text-ink-soft">
          Get a notification on this phone or computer whenever a new registration arrives. Turn it on separately on
          each device you use.
        </p>

        {!installed && (
          <div className="rounded-[8px] border border-border bg-bg-muted px-3 py-2.5 text-[12px] text-ink-soft">
            {isIOS ? (
              <>
                <strong className="text-ink">iPhone / iPad:</strong> first install the app. Tap the Share button in
                Safari, then <strong>Add to Home Screen</strong>. Open TAG Admin from your home screen and turn
                notifications on there (needs iOS 16.4 or later).
              </>
            ) : installEvent ? (
              <div className="flex items-center justify-between gap-3">
                <span>Install TAG Admin as an app on this device for quick access.</span>
                <Button variant="secondary" size="sm" onClick={install}>
                  <Download size={14} /> Install app
                </Button>
              </div>
            ) : (
              <>
                <strong className="text-ink">Install as an app:</strong> in Chrome, open the browser menu and choose{" "}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </>
            )}
          </div>
        )}

        {supported === false ? (
          <p className="text-[13px] text-ink-faint">
            {isIOS && !installed
              ? "Install the app to your home screen first, then open it and come back to this page."
              : "This browser doesn't support push notifications."}
          </p>
        ) : supported ? (
          <div className="flex flex-wrap items-center gap-2">
            {subscription ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-success">
                  <Bell size={14} /> On for this device
                </span>
                <Button variant="secondary" size="sm" onClick={sendTest} disabled={busy}>
                  <Send size={14} /> Send test
                </Button>
                <Button variant="ghost" size="sm" onClick={disable} disabled={busy}>
                  <BellOff size={14} /> Turn off
                </Button>
              </>
            ) : (
              <Button variant="primary" size="sm" onClick={enable} disabled={busy}>
                <Bell size={14} /> {busy ? "Turning on…" : "Turn on notifications"}
              </Button>
            )}
          </div>
        ) : null}

        {message && (
          <p className={`text-[12px] ${message.tone === "ok" ? "text-success" : "text-red-600"}`}>{message.text}</p>
        )}
      </div>
    </Card>
  );
}
