import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Some mobile networks block *.supabase.co, so visitors never contact it directly
// (see the rewrites in next.config.js):
// - in the browser, requests go to /sb/* on this site;
// - uploaded files (photos, videos, PDFs) are linked as /sb-storage/* on this site.
export const STORAGE_PATH = '/sb-storage/';
const storagePrefix = supabaseUrl ? `${supabaseUrl}/storage/v1/object/public/` : null;

// Rewrites every Supabase file link in database responses, wherever it is stored.
const mediaLinkFetch: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!storagePrefix || !res.ok || !url.includes('/rest/v1/')) return res;
  const body = await res.text();
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  return new Response(body.split(storagePrefix).join(STORAGE_PATH), {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
};

const clientUrl = typeof window === 'undefined' ? supabaseUrl : `${window.location.origin}/sb`;

export const supabase = (supabaseUrl && supabaseKey && clientUrl)
  ? createClient(clientUrl, supabaseKey, {
      global: { fetch: mediaLinkFetch },
      // No logins on the public site; keeps the browser from saving auth state.
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export const MEDIA_BUCKET = 'media';
