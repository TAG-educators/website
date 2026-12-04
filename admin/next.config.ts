import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the dev server to be accessed from other devices on the LAN
  // (e.g. testing the PWA on a phone). Production is unaffected.
  allowedDevOrigins: ["192.168.18.119"],
  async rewrites() {
    // Browser requests to Supabase go through this site: some mobile networks block
    // *.supabase.co (admin login failed with "Failed to fetch" on mobile data).
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return supabaseUrl ? [{ source: "/supabase/:path*", destination: `${supabaseUrl}/:path*` }] : [];
  },
  async headers() {
    return [
      {
        // Always fetch the latest service worker so notification fixes roll out immediately.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
