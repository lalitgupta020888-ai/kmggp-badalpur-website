import ContactView from './ContactView';
import { getSections } from '@/lib/server/sections';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/contact');


export default async function ContactPage() {
  const sections = await getSections(['institute', 'topbar']);
  const { officeDays, officeTime } = sections.institute;

  return <ContactView officeHours={`${officeDays}, ${officeTime}`} topbar={sections.topbar} />;
}
