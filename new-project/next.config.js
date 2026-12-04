/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  // Some mobile networks block *.supabase.co, so visitors reach Supabase through
  // this site instead (see lib/supabase.ts).
  async rewrites() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) return [];
    return [
      { source: '/sb-storage/:path*', destination: `${supabaseUrl}/storage/v1/object/public/:path*` },
      { source: '/sb/:path*', destination: `${supabaseUrl}/:path*` },
    ];
  },
};

module.exports = nextConfig;
