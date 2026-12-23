'use server';

import { headers } from 'next/headers';

import {
  changeIgrsPassword,
  checkIgrsLogin,
  endIgrsSession,
  getIgrsSession,
  issueOtp,
  maskedRecoveryEmail,
  passwordProblem,
  recoveryEmail,
  resetWithOtp,
  startIgrsSession,
  withdrawOtp,
} from '@/lib/server/igrs-auth';
import { clear, clientIpFrom, take } from '@/lib/server/throttle';
import { listAllGrievances, updateGrievanceStatus } from '@/lib/server/igrs';
import { notifyGrievanceUpdate, sendResetCode } from '@/lib/server/igrs-mail';
import { mailEnabled } from '@/lib/server/mail';

async function clientIp() {
  return clientIpFrom(await headers());
}

const tooMany = (minutes) => `Too many attempts. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;

/** Committee sign-in. User ID `admin`; see lib/server/igrs-auth.js. */
export async function verifyIgrsLogin(username, password, remember = false) {
  const key = `igrs-login:${await clientIp()}`;
  // Counted before the slow check so parallel requests can't outrun the limit.
  const gate = await take(key);
  if (!gate.allowed) return { ok: false, error: tooMany(gate.retryAfterMinutes) };

  try {
    const result = await checkIgrsLogin(username, password);
    if (!result.configured && !result.ok) {
      return { ok: false, error: 'The committee password has not been set yet. Use “Forgot password” to set it with a code sent to the college email.' };
    }
    if (!result.ok) return { ok: false, error: 'Incorrect user ID or password. Please try again.' };
    await clear(key);
    await startIgrsSession(result.version, Boolean(remember));
    return { ok: true };
  } catch (error) {
    console.error('[igrs] sign-in failed:', error);
    return { ok: false, error: 'Sign-in is unavailable right now. Please try again in a minute.' };
  }
}

export async function igrsSignOut() {
  await endIgrsSession();
}

/** Whether the browser still holds a valid committee session. */
export async function igrsSessionStatus() {
  return { signedIn: Boolean(await getIgrsSession()) };
}

/** Where the reset code goes — shown masked on the forgot-password screen. */
export async function igrsRecoveryHint() {
  return { email: maskedRecoveryEmail() };
}

/** Forgot password, step 1: mail a one-time code to the college inbox. */
export async function requestIgrsOtp() {
  const ip = await clientIp();
  // One code a minute and five an hour per visitor.
  const minute = await take(`otp-send:igrs:${ip}`, { max: 1, windowMs: 60 * 1000 });
  if (!minute.allowed) {
    return { ok: false, waitSeconds: minute.retryAfterSeconds, error: `Please wait ${minute.retryAfterSeconds} seconds before asking for another code.` };
  }
  const hour = await take(`otp-send-hour:igrs:${ip}`, { max: 5, windowMs: 60 * 60 * 1000 });
  if (!hour.allowed) return { ok: false, error: tooMany(hour.retryAfterMinutes) };

  if (!mailEnabled()) {
    return { ok: false, error: 'Email is not configured on the server, so a code cannot be sent.' };
  }

  try {
    const result = await issueOtp();
    if (result.waitSeconds) {
      return { ok: false, waitSeconds: result.waitSeconds, error: `Please wait ${result.waitSeconds} seconds before asking for another code.` };
    }
    const sent = await sendResetCode(recoveryEmail(), result.code);
    if (!sent) {
      await withdrawOtp(result.code).catch(() => {});
      return { ok: false, error: 'The code could not be emailed right now. Please try again.' };
    }
    return { ok: true, email: maskedRecoveryEmail(), resendIn: 60 };
  } catch (error) {
    console.error('[igrs] otp failed:', error);
    return { ok: false, error: 'Could not start the reset right now. Please try again.' };
  }
}

/** Forgot password, step 2: code + new password. */
export async function resetIgrsPassword(code, nextPassword, confirm) {
  const problem = passwordProblem(nextPassword, confirm);
  if (problem) return { ok: false, error: problem };

  const key = `otp-reset:igrs:${await clientIp()}`;
  const gate = await take(key);
  if (!gate.allowed) return { ok: false, error: tooMany(gate.retryAfterMinutes) };
  try {
    await resetWithOtp(code, nextPassword);
    await clear(key);
    await endIgrsSession();
    return { ok: true };
  } catch (error) {
    const message = String(error?.message || '');
    if (message.startsWith('[supabase]') || !message) {
      console.error('[igrs] reset failed:', error);
      return { ok: false, error: 'Could not reset the password right now. Please try again.' };
    }
    return { ok: false, error: message };
  }
}

/** Signed in: change the password (needs the current one). */
export async function changeIgrsPasswordAction(currentPassword, nextPassword, confirm) {
  if (!(await getIgrsSession())) return { signedOut: true };
  const problem = passwordProblem(nextPassword, confirm);
  if (problem) return { ok: false, error: problem };
  try {
    const version = await changeIgrsPassword(currentPassword, nextPassword);
    // Keep this device signed in; every other device is signed out.
    await startIgrsSession(version);
    return { ok: true };
  } catch (error) {
    const message = String(error?.message || '');
    return { ok: false, error: message.startsWith('[supabase]') || !message ? 'Could not change the password.' : message };
  }
}

/** Committee only: all grievances. `signedOut` when the session has lapsed. */
export async function fetchGrievances() {
  if (!(await getIgrsSession())) return { signedOut: true, list: [] };
  try {
    return { list: await listAllGrievances() };
  } catch (error) {
    console.error('[igrs] list failed:', error);
    return { error: 'Could not load grievances. Please refresh in a moment.', list: [] };
  }
}

/**
 * Committee only: record an update — status, freshly typed remarks and an
 * optional PDF letter (required when marking Resolved). Sent as FormData so
 * the letter can travel with it.
 */
export async function saveGrievanceUpdate(formData) {
  if (!(await getIgrsSession())) return { signedOut: true };
  const field = (name) => String(formData?.get?.(name) ?? '');
  const letter = formData?.get?.('letter');
  try {
    const { grievance, changed, letter: stored } = await updateGrievanceStatus(
      field('type'),
      field('refNumber'),
      field('status'),
      field('remarks'),
      { letter: letter && typeof letter === 'object' && letter.size > 0 ? letter : null },
    );
    if (changed && field('notify') !== 'false') {
      await notifyGrievanceUpdate(grievance, stored).catch((error) => console.error('[igrs] mail failed:', error));
    }
    return { grievance, changed };
  } catch (error) {
    console.error('[igrs] update failed:', error);
    const message = String(error?.message || '');
    return { error: message.startsWith('[supabase]') || !message ? 'Could not save the update.' : message };
  }
}
