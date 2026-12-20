import EnquiryView from './EnquiryView';
import { getSection } from '@/lib/server/sections';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/admission/enquiry');


export default async function AdmissionEnquiryPage() {
  const { officeDays, officeTime } = await getSection('institute');

  return <EnquiryView officeHours={`${officeDays}, ${officeTime}`} />;
}
