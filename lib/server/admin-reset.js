import 'server-only';

import { mainAdminUsername, setCredentials } from './auth';
import { recoveryEmail as igrsRecoveryEmail } from './igrs-auth';
import { clearOtp, consumeOtp, issueOtp, withdrawOtp } from './otp';

/**
 * "Forgot password" for the main CMS admin.
 *
 * The code goes only to the college's fixed inbox (ADMIN_RECOVERY_EMAIL, else
 * the IGRS recovery inbox), never to an address typed into the form, so a
 * stranger can trigger an email but never read it. A successful reset writes
 * a new password hash, which also ends every existing admin session.
 */

const OTP_COLLECTION = 'admin-otp';

export const ADMIN_MIN_PASSWORD = 10;

export function adminRecoveryEmail() {
  return process.env.ADMIN_RECOVERY_EMAIL || igrsRecoveryEmail();
}

/** `gg••••••@gmail.com` — enough to recognise the inbox without publishing it. */
export function maskedAdminRecoveryEmail() {
  const [user, domain] = adminRecoveryEmail().split('@');
  return `${user.slice(0, 2)}${'•'.repeat(Math.max(3, user.length - 2))}@${domain}`;
}

export function issueAdminOtp() {
  return issueOtp(OTP_COLLECTION);
}

export function withdrawAdminOtp(code) {
  return withdrawOtp(OTP_COLLECTION, code);
}

/** Check the code and set the main admin's new password. Returns the username. */
export async function resetAdminWithOtp(code, nextPassword) {
  await consumeOtp(OTP_COLLECTION, code);
  const username = await mainAdminUsername();
  await setCredentials(username, nextPassword);
  await clearOtp(OTP_COLLECTION);
  return username;
}

/** The rule for a reset password. Returns an error message or ''. */
export function adminPasswordProblem(next, confirm) {
  const value = String(next || '');
  if (value.length < ADMIN_MIN_PASSWORD) {
    return `Choose a password of at least ${ADMIN_MIN_PASSWORD} characters.`;
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use both letters and numbers in the password.';
  if (value !== String(confirm || '')) return 'The two passwords do not match.';
  return '';
}
