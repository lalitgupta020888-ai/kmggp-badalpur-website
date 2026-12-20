import { layoutMeta } from '@/lib/seo';

// The page is a client component and cannot export metadata itself.
export const metadata = layoutMeta('/academic/caution-money-refund');

export default function Layout({ children }) {
  return children;
}
