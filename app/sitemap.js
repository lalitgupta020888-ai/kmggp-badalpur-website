import { SITE_URL } from '@/lib/site-url';
import { getDepartments } from '@/lib/server/departments';

/** The public pages, as the folders under app/ lay them out. */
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
  '/igrs',
  '/igrs/student',
  '/igrs/parent',
  '/igrs/employee',
  '/igrs/status',
  '/contact',
  '/accessibility',
];

const DEPARTMENT_PAGES = ['', '/faculty', '/labs', '/achievements'];

export default async function sitemap() {
  const now = new Date();
  const departments = await getDepartments().catch(() => []);

  const entries = PAGES.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: path === '' || path === '/notices' ? 'daily' : 'weekly',
    priority: path === '' ? 1 : 0.7,
  }));

  for (const { slug } of departments) {
    if (!slug) continue;
    for (const sub of DEPARTMENT_PAGES) {
      entries.push({
        url: `${SITE_URL}/department/${slug}${sub}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  }

  return entries;
}
