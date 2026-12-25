import { NextResponse } from 'next/server';
import { measurementId } from '@/lib/analytics';

/**
 * A fresh Content-Security-Policy nonce for every page request.
 *
 * Next.js reads the nonce from the request's CSP header while rendering and
 * puts it on its own scripts (the runtime, page bundles and the inline RSC
 * payload). With 'strict-dynamic', a script runs only if it carries this
 * request's nonce or was loaded by one that does — so an injected
 * <script>, an inline event handler or a `javascript:` URL is refused, and
 * 'unsafe-inline' is no longer needed for scripts.
 *
 * Every page on this site is already rendered per request (the layout reads
 * the CMS), so a nonce costs no static caching.
 *
 * Styles keep 'unsafe-inline': the site and react-bootstrap set many
 * style="" attributes, which a nonce cannot cover, and CSS cannot run script.
 */

const isDev = process.env.NODE_ENV !== 'production';

// Where Google Analytics sends its counts; allowed only once an ID is set. Its
// script needs no entry: 'strict-dynamic' admits what our own scripts load.
const ANALYTICS_CONNECT = measurementId()
  ? ' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com'
  : '';

function policy(nonce) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "media-src 'self' blob: https://*.supabase.co",
    "frame-src 'self' https://www.google.com https://maps.google.com https://*.google.com",
    `connect-src 'self'${ANALYTICS_CONNECT}${isDev ? ' ws: wss:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

export function proxy(request) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const nonce = btoa(String.fromCharCode(...bytes));
  const csp = policy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not API routes, build assets, uploaded media, letters,
      // or the text files crawlers read. Prefetches are included: a browser
      // can show a prefetched page as it is, so it needs its policy too.
      source:
        '/((?!api/|_next/static|_next/image|media/|igrs/letter/|favicon.ico|robots.txt|sitemap.xml).*)',
    },
  ],
};
