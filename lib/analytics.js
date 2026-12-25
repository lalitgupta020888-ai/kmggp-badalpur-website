/**
 * Google Analytics settings shared by the root layout, the CSP in proxy.js and
 * the browser component.
 *
 * Set GA_MEASUREMENT_ID (G-XXXXXXXXXX) in Vercel, for Production only, and
 * redeploy. Without a valid ID nothing is loaded and the CSP stays closed.
 */
export function measurementId() {
  const id = (process.env.GA_MEASUREMENT_ID || '').trim().toUpperCase();
  return /^G-[A-Z0-9]{4,20}$/.test(id) ? id : '';
}

/** Pages whose visits must never reach Google: staff areas and grievances. */
const PRIVATE_AREAS = ['/admin', '/login', '/igrs'];

export function isPrivatePath(pathname) {
  return PRIVATE_AREAS.some((area) => pathname === area || pathname.startsWith(`${area}/`));
}
