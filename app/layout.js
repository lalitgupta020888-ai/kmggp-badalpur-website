import { Playfair_Display, Inter } from 'next/font/google';
import SiteFrame from '@/components/SiteFrame';
import Analytics from '@/components/Analytics';
import { measurementId } from '@/lib/analytics';
import { getFeaturedVideoAlbum } from '@/lib/server/content';
import { getSections } from '@/lib/server/sections';
import { SITE_URL } from '@/lib/site-url';
import { INSTITUTE, OPEN_GRAPH_BASE, SITE_DESCRIPTION, TITLE_TEMPLATE } from '@/lib/seo';
import './globals.css';

const display = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const body = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const codes = (value) => (value || '').split(',').map((code) => code.trim()).filter(Boolean);
const googleCodes = codes(process.env.GOOGLE_SITE_VERIFICATION);
const bingCodes = codes(process.env.BING_SITE_VERIFICATION);

export const metadata = {
  metadataBase: new URL(SITE_URL),
  // Google Search Console's "HTML tag" check reads this. Set the code it gives
  // as GOOGLE_SITE_VERIFICATION in Vercel — several codes (one per Search
  // Console property) separated by commas; each becomes its own tag.
  // Bing Webmaster Tools' "HTML Meta Tag" check works the same way, from
  // BING_SITE_VERIFICATION.
  verification: {
    ...(googleCodes.length ? { google: googleCodes } : {}),
    ...(bingCodes.length ? { other: { 'msvalidate.01': bingCodes } } : {}),
  },
  // The full name leads the home page; elsewhere the short form follows the
  // page's own title, which keeps titles readable in search results.
  title: {
    default: `${INSTITUTE} (KMGGP)`,
    template: TITLE_TEMPLATE,
  },
  description: SITE_DESCRIPTION,
  applicationName: 'KMGGP Badalpur',
  keywords: [
    'KMGGP Badalpur',
    'Km. Mayawati Government Girls Polytechnic',
    'Government Girls Polytechnic Badalpur',
    'polytechnic Greater Noida',
    'polytechnic Gautam Buddha Nagar',
    'JEECUP',
    'BTEUP diploma',
  ],
  openGraph: {
    ...OPEN_GRAPH_BASE,
    title: `${INSTITUTE} (KMGGP)`,
    description: SITE_DESCRIPTION,
    url: '/',
  },
};

export default async function RootLayout({ children }) {
  // The header and footer wrap every page, so their content is read once here
  // rather than in each of the sixty routes underneath.
  const [videoAlbum, sections] = await Promise.all([
    getFeaturedVideoAlbum(),
    getSections([
      'nav-menus',
      'nav-actions',
      'topbar',
      'social-links',
      'brand',
      'institute',
      'welcome-popup',
    ]),
  ]);

  // The popup is a client component, so whatever is handed to it travels to
  // every visitor's browser in the page payload. An announcement that is
  // switched off — or one being drafted — has no business being sent, so the
  // props are decided here and only what is actually shown goes out.
  const popupSection = sections['welcome-popup'];
  const usesGalleryFilm = popupSection?.kind === 'Gallery film';
  const popup = popupSection?.enabled ? popupSection : null;

  const analyticsId = measurementId();
  const institute = sections.institute;
  const chrome = {
    menus: sections['nav-menus'],
    actions: sections['nav-actions'],
    topbar: sections.topbar,
    social: sections['social-links'],
    brand: sections.brand,
    officeHours: `${institute.officeDays}, ${institute.officeTime}`,
  };

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <SiteFrame
          videoAlbum={popup && usesGalleryFilm ? videoAlbum : null}
          popup={popup}
          chrome={chrome}
        >
          {children}
        </SiteFrame>
        {analyticsId && <Analytics id={analyticsId} />}
      </body>
    </html>
  );
}
