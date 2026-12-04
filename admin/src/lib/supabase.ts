import { createClient } from "@supabase/supabase-js";

/**
 * Supabase browser/client client.
 *
 * Uses the anon (publishable) key, which is safe to expose to the browser.
 * Access to data is controlled by Row Level Security (RLS) policies on each
 * table — the key alone does not grant access.
 *
 * For server-side operations that need to bypass RLS (e.g. admin writes),
 * use a service-role client created in a server-only module. Do NOT put the
 * service_role key in any NEXT_PUBLIC_ variable.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loudly in dev if env vars are missing rather than silently breaking.
  throw new Error(
    "Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
  );
}

// Some mobile networks block *.supabase.co, so the browser talks to Supabase through
// this site instead: /supabase/* is forwarded to the project (see next.config.ts).
// The server can reach Supabase directly.
const projectRef = new URL(supabaseUrl).hostname.split(".")[0];
export const supabaseClientUrl =
  typeof window === "undefined" ? supabaseUrl : `${window.location.origin}/supabase`;

export const supabase = createClient(supabaseClientUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // Same key as before the proxy, so existing logins stay signed in.
    storageKey: `sb-${projectRef}-auth-token`,
  },
});

/** Public link to an uploaded file. Saved links point at Supabase itself (the website uses them too). */
export function publicStorageUrl(bucket: string, path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Name of the public storage bucket used for media uploads. */
export const MEDIA_BUCKET = "media";
