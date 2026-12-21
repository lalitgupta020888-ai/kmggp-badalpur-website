'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { checkCredentials, endSession, isAdminConfigured, startSession } from '@/lib/server/auth';
import { clear, clientIpFrom, take } from '@/lib/server/throttle';
import {
  adminPasswordProblem,
  adminRecoveryEmail,
  issueAdminOtp,
  maskedAdminRecoveryEmail,
  resetAdminWithOtp,
  withdrawAdminOtp,
} from '@/lib/server/admin-reset';
import { sendResetCode } from '@/lib/server/igrs-mail';
import { mailEnabled } from '@/lib/server/mail';

/** The visitor's IP, for rate limiting. */
async function clientKey() {
  return clientIpFrom(await headers());
}

export async function signIn(_previousState, formData) {
  const username = String(formData.get('username') || '').trim();
  const password = String(formData.get('password') || '');

  if (!username || !password) {
    return { error: 'Enter both your admin ID and password.' };
  }

  const key = `admin-login:${await clientKey()}`;
  // Counted before the slow password check, so a burst of parallel requests
  // cannot all slip past the limit while scrypt runs. A successful sign-in
  // clears it again below.
  const gate = await take(key);
  if (!gate.allowed) {
    return {
      error: `Too many failed attempts. Try again in about ${gate.retryAfterMinutes} minute${
        gate.retryAfterMinutes === 1 ? '' : 's'
      }.`,
    };
  }

  let valid;
  try {
    if (!(await isAdminConfigured())) {
      return {
        error:
          'No admin password has been set up yet. Generate one with `node scripts/admin-password.mjs` and add ADMIN_PASSWORD_HASH to the hosting environment.',
      };
    }
    valid = await checkCredentials(username, password);
  } catch (error) {
    console.error('[login] credential check failed:', error);
    return { error: 'Sign-in is unavailable right now. Please try again in a minute.' };
  }

  if (!valid) {
    // The same message for a wrong ID and a wrong password, so the form cannot
    // be used to find out which admin IDs exist.
    return { error: 'Incorrect admin ID or password.' };
  }

  await clear(key);
  await startSession(username);

  // redirect() signals by throwing, so it must sit outside any try/catch.
  redirect('/admin');
}

export async function signOut() {
  await endSession();
  redirect('/login');
}

/* ----------------------------- Forgot password ---------------------------- */

const tooMany = (minutes) =>
  `Too many attempts. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;

/** Where the reset code goes, masked, for the forgot-password screen. */
export async function adminRecoveryHint() {
  return { email: maskedAdminRecoveryEmail() };
}

/** Forgot password, step 1: mail a one-time code to the college inbox. */
export async function requestAdminOtp() {
  const ip = await clientKey();
  // One code a minute and five an hour per visitor.
  const minute = await take(`otp-send:admin:${ip}`, { max: 1, windowMs: 60 * 1000 });
  if (!minute.allowed) {
    return {
      ok: false,
      waitSeconds: minute.retryAfterSeconds,
      error: `Please wait ${minute.retryAfterSeconds} seconds before asking for another code.`,
    };
  }
  const hour = await take(`otp-send-hour:admin:${ip}`, { max: 5, windowMs: 60 * 60 * 1000 });
  if (!hour.allowed) return { ok: false, error: tooMany(hour.retryAfterMinutes) };

  if (!mailEnabled()) {
    return { ok: false, error: 'Email is not configured on the server, so a code cannot be sent.' };
  }

  try {
    const result = await issueAdminOtp();
    if (result.waitSeconds) {
      return {
        ok: false,
        waitSeconds: result.waitSeconds,
        error: `Please wait ${result.waitSeconds} seconds before asking for another code.`,
      };
    }
    const sent = await sendResetCode(adminRecoveryEmail(), result.code, 'admin');
    if (!sent) {
      await withdrawAdminOtp(result.code).catch(() => {});
      return { ok: false, error: 'The code could not be emailed right now. Please try again.' };
    }
    return { ok: true, email: maskedAdminRecoveryEmail(), resendIn: 60 };
  } catch (error) {
    console.error('[login] otp failed:', error);
    return { ok: false, error: 'Could not start the reset right now. Please try again.' };
  }
}

/** Forgot password, step 2: code + new password. */
export async function resetAdminPassword(code, nextPassword, confirm) {
  const problem = adminPasswordProblem(nextPassword, confirm);
  if (problem) return { ok: false, error: problem };

  const key = `otp-reset:admin:${await clientKey()}`;
  const gate = await take(key);
  if (!gate.allowed) return { ok: false, error: tooMany(gate.retryAfterMinutes) };
  try {
    const username = await resetAdminWithOtp(code, nextPassword);
    await clear(key);
    await endSession();
    return { ok: true, username };
  } catch (error) {
    const message = String(error?.message || '');
    if (message.startsWith('[supabase]') || !message) {
      console.error('[login] reset failed:', error);
      return { ok: false, error: 'Could not reset the password right now. Please try again.' };
    }
    return { ok: false, error: message };
  }
}
