const isDev = process.env.NODE_ENV !== 'production';

/**
 * Content Security Policy.
 *
 * Scripts: only this site's own files. Next.js streams its page data in
 * small inline <script> tags, so 'unsafe-inline' stays until the site moves
 * to per-request nonces (which would make every page dynamic); it still
 * blocks scripts loaded from any other host, plugins, and <base> hijacking.
 * Frames: the Google Maps embeds on Contact and Gallery. Media: uploaded
 * videos and PDFs are served from the Supabase storage CDN.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: https://*.supabase.co",
  "frame-src 'self' https://www.google.com https://maps.google.com https://*.google.com",
  `connect-src 'self'${isDev ? ' ws: wss:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Do not announce the framework in every response.
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // This limit applies to every server action, the public forms included,
      // so it is kept just above what Vercel accepts anyway (~4.5 MB). Admin
      // uploads larger than that cannot reach the server on Vercel regardless.
      bodySizeLimit: '5mb',
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: CSP },
          // No other site may frame these pages (clickjacking on /login, /admin).
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ];
  },
};

export default nextConfig;
