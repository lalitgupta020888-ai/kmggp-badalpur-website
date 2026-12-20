import PlacementsShell from './PlacementsShell';

// A server wrapper around the client shell, so the pages below can carry their
// own metadata.
export default function PlacementsLayout({ children }) {
  return <PlacementsShell>{children}</PlacementsShell>;
}
