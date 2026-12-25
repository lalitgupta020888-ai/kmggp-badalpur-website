"use client";

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';

import { isPrivatePath } from '@/lib/analytics';

/**
 * Google Analytics, kept away from the admin panel, sign-in and grievances.
 *
 * The tag records client-side navigation by itself, so not rendering it on a
 * private page is not enough: it may already be running when the visitor gets
 * there. Google's own off switch (`ga-disable-<id>`) is therefore a live check
 * of the address. It also stays off until the next full page load, because the
 * tag would otherwise report the private page (a grievance link carries its
 * reference number) as the referrer of the next public one.
 */
let sawPrivatePage = false;

/** The referrer; one of this site's private pages is cut down to the site itself. */
function safeReferrer() {
  try {
    const from = new URL(document.referrer);
    return from.origin === window.location.origin && isPrivatePath(from.pathname) ? `${window.location.origin}/` : document.referrer;
  } catch {
    return '';
  }
}

function start(id) {
  if (window.gtag) return;

  Object.defineProperty(window, `ga-disable-${id}`, {
    get: () => sawPrivatePage || isPrivatePath(window.location.pathname),
  });

  window.dataLayer = window.dataLayer || [];
  // Google's tag reads the `arguments` object itself, not an array.
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  // Visitor counts only: no advertising cookies or profiles.
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  window.gtag('js', new Date());
  window.gtag('config', id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_referrer: safeReferrer(),
  });
}

export default function Analytics({ id }) {
  const pathname = usePathname();
  const isPrivate = isPrivatePath(pathname);
  const [blocked, setBlocked] = useState(isPrivate);
  // Once a private page has been open, stay blocked until a full reload.
  if (isPrivate && !blocked) setBlocked(true);

  useEffect(() => {
    if (blocked) sawPrivatePage = true;
    else start(id);
  }, [blocked, id]);

  if (blocked) return null;
  // Loaded when the browser is idle, so it never competes with the page. The
  // CSP admits it because a nonce-carrying script adds it ('strict-dynamic').
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="lazyOnload" />;
}
