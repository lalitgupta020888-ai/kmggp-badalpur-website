import { layoutMeta } from '@/lib/seo';
import EmployeeShell from './EmployeeShell';

// The shell is a client component, so the metadata is exported from here.
export const metadata = layoutMeta('/employee');

export default function EmployeeLayout({ children }) {
  return <EmployeeShell>{children}</EmployeeShell>;
}
