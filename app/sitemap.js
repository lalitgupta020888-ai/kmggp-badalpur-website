import { SITE_URL } from '@/lib/site-url';
import { getDepartments, deptNav } from '@/lib/server/departments';
import { getSections } from '@/lib/server/sections';
import { getAlbums } from '@/lib/server/content';

/**
 * The public pages, as the folders under app/ lay them out. /igrs is left out:
 * it only redirects to /igrs/student, and a sitemap should list final addresses.
 */
const PAGES = [
  '',
  '/about',
  '/about/principal-message',
  '/about/vision-mission',
  '/about/approvals',
  '/about/aicte-approvals',
  '/admission/courses',
  '/admission/process',
  '/admission/fee',
  '/admission/booklet',
  '/admission/enquiry',
  '/counselling',
  '/counselling/schedule',
  '/counselling/eligibility',
  '/counselling/instructions',
  '/counselling/document-verification',
  '/counselling/document-admission',
  '/academic/calendar',
  '/academic/syllabus',
  '/academic/time-table',
  '/academic/holidays',
  '/academic/verification',
  '/academic/certificate-issuance',
  '/academic/caution-money-refund',
  '/placements/tnp-department',
  '/placements/programmes',
  '/placements/records',
  '/placements/recruiters',
  '/life',
  '/life/events',
  '/life/hostels',
  '/life/library',
  '/life/result',
  '/gallery',
  '/notices',
  '/scholarship',
  '/student/urise-portal',
  '/employee',
  '/employee/pay-calculator',
  '/employee/it-calculator',
  '/igrs/student',
  '/igrs/parent',
  '/igrs/employee',
  '/igrs/status',
  '/contact',
  '/accessibility',
];

// No lastModified: this file cannot know when a page's content last changed,
// and stamping every URL with the request time teaches Google to distrust the
// sitemap's dates and crawl it less (pages sit in "Discovered – currently not
// indexed").
export default async function sitemap() {
  // A failed read leaves that group out rather than failing the whole sitemap.
  const [departments, sections, albums] = await Promise.all([
    getDepartments().catch(() => []),
    getSections(['syllabus', 'timetable']).catch(() => ({})),
    getAlbums().catch(() => []),
  ]);

  const entries = PAGES.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === '' || path === '/notices' ? 'daily' : 'weekly',
    priority: path === '' ? 1 : 0.7,
  }));

  // The department's own sidebar says which of its pages exist — a staff
  // listing has only a directory, and its other paths are 404s.
  for (const department of departments) {
    if (!department.slug) continue;
    for (const { path } of deptNav(department)) {
      entries.push({
        url: `${SITE_URL}/department/${department.slug}${path}`,
            changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  }

  const more = [
    ...(sections.syllabus || []).map((entry) => `/academic/syllabus/${entry.slug}`),
    ...(sections.timetable || []).map((entry) => `/academic/time-table/${entry.slug}`),
    ...(albums || []).map((album) => `/gallery/${album.slug}`),
  ];
  for (const path of more) {
    if (path.endsWith('/undefined') || path.endsWith('/')) continue;
    entries.push({ url: `${SITE_URL}${path}`, changeFrequency: 'monthly', priority: 0.5 });
  }

  return entries;
}
