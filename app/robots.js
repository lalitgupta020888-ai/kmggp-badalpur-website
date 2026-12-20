import { SITE_URL } from '@/lib/site-url';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // The admin panel, sign-in and API routes have nothing a search engine
      // should list.
      disallow: ['/admin', '/api/', '/login', '/igrs/admin'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
