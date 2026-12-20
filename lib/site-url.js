/**
 * The site's public address, used for the sitemap, robots.txt and canonical
 * metadata. Set SITE_URL once a custom domain is pointing at the site; until
 * then the Vercel address is the one Google can reach.
 */
export const SITE_URL = (process.env.SITE_URL || 'https://kmggp.vercel.app').replace(/\/+$/, '');
