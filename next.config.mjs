// The Content-Security-Policy is set per request in proxy.js, because it
// carries a fresh script nonce each time.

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
