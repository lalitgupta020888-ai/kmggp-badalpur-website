/**
 * Search titles and descriptions for every public page, in one place.
 *
 * Google's SEO Starter Guide asks for a distinct, descriptive <title> and meta
 * description on each page. Without them every page here inherited the root
 * layout's, so search results showed the same line for all sixty routes.
 *
 * The root layout's title template appends "| KMGGP Badalpur", so a title here
 * names only the page. Descriptions stay near 150 characters, which is what
 * Google shows before cutting off.
 */

export const INSTITUTE = 'Km. Mayawati Government Girls Polytechnic, Badalpur';

export const SITE_DESCRIPTION =
  'Official website of Km. Mayawati Government Girls Polytechnic, Badalpur, Gautam Buddha Nagar — a UP government polytechnic for women, approved by AICTE and affiliated to BTEUP.';

/**
 * Open Graph fields every page shares. A page's `openGraph` replaces the root
 * layout's outright rather than merging into it, so these travel with each one.
 */
export const OPEN_GRAPH_BASE = {
  siteName: INSTITUTE,
  locale: 'en_IN',
  type: 'website',
  images: [{ url: '/images/campus.png', alt: `Campus of ${INSTITUTE}` }],
};

const PAGES = {
  '/about': {
    title: 'About the Institute',
    description:
      'About Km. Mayawati Government Girls Polytechnic, Badalpur (Gautam Buddha Nagar): a UP government polytechnic for women, approved by AICTE and affiliated to BTEUP.',
  },
  '/about/principal-message': {
    title: "Principal's Message",
    description: `A message from the Principal of ${INSTITUTE}, on technical education and opportunity for young women.`,
  },
  '/about/vision-mission': {
    title: 'Vision & Mission',
    description: `The vision, mission and core values of ${INSTITUTE}: empowering women through quality technical education.`,
  },
  '/about/approvals': {
    title: 'Approvals by Statutory Bodies',
    description: `AICTE approval, BTEUP affiliation and other statutory recognitions held by ${INSTITUTE}.`,
  },
  '/about/aicte-approvals': {
    title: 'AICTE Approval Letters',
    description: `Year-wise AICTE Extension of Approval (EoA) letters for ${INSTITUTE}, available to view and download.`,
  },

  '/admission/courses': {
    title: 'Diploma Courses Offered',
    description:
      'Diploma courses at KMGGP Badalpur: Electronics, Computer Science, Information Technology and the PG Diploma in Retail Management, with seats and duration.',
  },
  '/admission/process': {
    title: 'Admission Process',
    description:
      'How to get admission to KMGGP Badalpur: JEECUP entrance exam, online counselling, seat allotment, document verification and reporting.',
  },
  '/admission/fee': {
    title: 'Fee Structure',
    description: `Semester and annual fee structure for diploma courses at ${INSTITUTE}.`,
  },
  '/admission/booklet': {
    title: 'Information Booklet 2026-27',
    description: `Download the 2026-27 information booklet of ${INSTITUTE}: courses, seats, fees, rules and facilities.`,
  },

  '/counselling': {
    title: 'JEECUP Counselling',
    description:
      'JEECUP polytechnic counselling guidance for KMGGP Badalpur: schedule, eligibility, instructions and documents required for admission.',
  },
  '/counselling/schedule': {
    title: 'Counselling Schedule',
    description: 'Round-wise JEECUP counselling schedule: registration, choice filling, seat allotment and reporting dates.',
  },
  '/counselling/eligibility': {
    title: 'Eligibility for Admission',
    description: 'Educational eligibility for each diploma course group at UP polytechnics, including KMGGP Badalpur.',
  },
  '/counselling/instructions': {
    title: 'Counselling Instructions',
    description: 'Step-by-step instructions for candidates taking part in JEECUP online counselling for polytechnic admission.',
  },
  '/counselling/document-verification': {
    title: 'Documents for Verification',
    description: 'List of original documents candidates must bring for document verification during JEECUP counselling.',
  },
  '/counselling/document-admission': {
    title: 'Documents for Admission',
    description: `Documents and certificates required at the time of admission to ${INSTITUTE}.`,
  },

  '/academic/calendar': {
    title: 'Academic Calendar 2026-27',
    description: `Academic calendar 2026-27 of ${INSTITUTE}: semester start, examinations, holidays and key dates.`,
  },
  '/academic/syllabus': {
    title: 'Syllabus',
    description: 'Branch-wise BTEUP diploma syllabus for Electronics, Computer Science, Information Technology and Retail Management at KMGGP Badalpur.',
  },
  '/academic/time-table': {
    title: 'Time-Table',
    description: `Semester-wise class time-tables for every branch at ${INSTITUTE}.`,
  },
  '/academic/holidays': {
    title: 'List of Holidays',
    description: `Official list of holidays for the academic year at ${INSTITUTE}.`,
  },
  '/academic/verification': {
    title: 'Educational Verification',
    description: `How employers and agencies can verify a diploma or educational record issued to a student of ${INSTITUTE}.`,
  },
  '/academic/certificate-issuance': {
    title: 'Certificates for Passout Students',
    description: 'How passout students of KMGGP Badalpur can apply for their diploma, marksheet, character and migration certificates.',
  },
  '/academic/caution-money-refund': {
    title: 'Caution Money Refund',
    description: 'Policy and process for refund of caution money to students of KMGGP Badalpur after completing or leaving the course.',
  },

  '/placements/tnp-department': {
    title: 'Training & Placement Cell',
    description: `The Training & Placement cell of ${INSTITUTE}: campus recruitment, industrial training and career guidance.`,
  },
  '/placements/recruiters': {
    title: 'Our Recruiters',
    description: 'Companies that recruit diploma students from KMGGP Badalpur through campus placement drives.',
  },
  '/placements/records': {
    title: 'Placement Records',
    description: 'Year-wise placement record of KMGGP Badalpur students: companies, students placed and packages offered.',
  },
  '/placements/programmes': {
    title: 'Training & Placement Programmes',
    description: 'Training programmes, workshops and placement-readiness sessions run by the T&P cell at KMGGP Badalpur.',
  },

  '/life': {
    title: 'Campus Life',
    description: `Life on campus at ${INSTITUTE}: events, hostels, library and student activities.`,
  },
  '/life/events': {
    title: 'Events',
    description: 'Cultural, technical and national events celebrated by students and staff at KMGGP Badalpur.',
  },
  '/life/hostels': {
    title: 'Hostels',
    description: 'Girls hostel facilities at KMGGP Badalpur: rooms, mess, security and how to apply for accommodation.',
  },
  '/life/library': {
    title: 'Library',
    description: `The library of ${INSTITUTE}: books, journals, reading room and timings.`,
  },
  '/life/result': {
    title: 'Result',
    description: 'Check BTEUP semester examination results for diploma students of KMGGP Badalpur.',
  },

  '/gallery': {
    title: 'Photo Gallery',
    description: `Photo and video albums of events, celebrations and campus life at ${INSTITUTE}.`,
  },
  '/scholarship': {
    title: 'Scholarships',
    description: 'Scholarships for KMGGP Badalpur students: UP Scholarship, National Scholarship Portal schemes, eligibility and how to apply.',
  },
  '/student/urise-portal': {
    title: 'URISE Portal',
    description: 'How KMGGP Badalpur students use the URISE portal of AICTE and the UP government for learning and internships.',
  },

  '/employee': {
    title: 'Employee Section',
    description: `Calculators and tools for the teaching and non-teaching staff of ${INSTITUTE}.`,
  },
  '/employee/pay-calculator': {
    title: 'Pay Calculator',
    description: 'Calculate salary under the 7th Pay Commission: basic pay, DA, HRA and deductions for UP government employees.',
  },
  '/employee/it-calculator': {
    title: 'Income Tax Calculator',
    description: 'Estimate income tax under the old and new regimes for teaching and non-teaching staff.',
  },

  '/igrs': {
    title: 'Grievance Redressal (IGRS)',
    description: `Online grievance redressal system of ${INSTITUTE} for students, parents and staff.`,
  },
  '/igrs/student': {
    title: 'Student Grievance',
    description: 'Students of KMGGP Badalpur can register a grievance online and track it until it is resolved.',
  },
  '/igrs/parent': {
    title: 'Parent Grievance',
    description: 'Parents of KMGGP Badalpur students can register a grievance online with the institute committee.',
  },
  '/igrs/employee': {
    title: 'Faculty / Staff Grievance',
    description: 'Teaching and non-teaching staff of KMGGP Badalpur can register a grievance online.',
  },
  '/igrs/status': {
    title: 'Check Grievance Status',
    description: 'Track the status of a grievance registered with KMGGP Badalpur using your grievance number.',
  },

  '/contact': {
    title: 'Contact Us',
    description: `Address, telephone, email, office hours and map for ${INSTITUTE}, Gautam Buddha Nagar, Uttar Pradesh.`,
  },
  '/admission/enquiry': {
    title: 'Admission Enquiry',
    description: `Send an admission enquiry to ${INSTITUTE}; the office replies by email or phone.`,
  },
  '/notices': {
    title: 'Notices & Orders',
    description:
      'Notices and official orders of KMGGP Badalpur, with live updates from BTEUP, JEECUP, the UP and National scholarship portals and AICTE.',
  },
  '/accessibility': {
    title: 'Screen Reader Access & Accessibility',
    description:
      'How blind and visually impaired visitors can use this website: screen readers, keyboard access keys, display options, read-aloud and our accessibility statement.',
  },

  '/login': { title: 'Admin Sign In', robots: { index: false, follow: false } },
};

/**
 * Metadata for one page: its title, description and canonical address. The
 * canonical is relative and resolved against `metadataBase` in the root layout,
 * so it follows SITE_URL wherever the site is served.
 */
export function pageMeta(path, extra = {}) {
  // `extra` lets a dynamic page (a department, a branch) supply its own title
  // and description; they then reach the Open Graph card too.
  const page = { ...PAGES[path], ...extra };
  return {
    ...page,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      title: page.title,
      description: page.description,
      url: path,
    },
  };
}

export const TITLE_TEMPLATE = '%s | KMGGP Badalpur';

/**
 * Metadata for a layout. A plain string title in a layout stops the root
 * template from reaching the pages below it, so a layout restates the template
 * and spells out its own full title.
 */
export function layoutMeta(path) {
  const meta = pageMeta(path);
  return {
    ...meta,
    title: { absolute: TITLE_TEMPLATE.replace('%s', meta.title), template: TITLE_TEMPLATE },
  };
}

/**
 * Structured data for the home page, so Google can show the institute's name,
 * address, phone and logo as a knowledge panel. Values match the contact page.
 */
export function organisationJsonLd(siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': ['CollegeOrUniversity', 'GovernmentOrganization'],
    name: INSTITUTE,
    alternateName: ['KMGGP Badalpur', 'Government Girls Polytechnic Badalpur'],
    url: siteUrl,
    logo: `${siteUrl}/images/logo.png`,
    image: `${siteUrl}/images/campus.png`,
    description: SITE_DESCRIPTION,
    foundingDate: '2002',
    email: 'ggpbad@gmail.com',
    telephone: '+91-120-6909689',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Badalpur',
      addressLocality: 'Gautam Buddha Nagar',
      addressRegion: 'Uttar Pradesh',
      postalCode: '203207',
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 28.593145, longitude: 77.51895 },
  };
}
