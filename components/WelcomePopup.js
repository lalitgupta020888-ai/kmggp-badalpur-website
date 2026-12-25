"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';

import VideoModal from '@/components/VideoModal';
import { alreadySeen, markSeen } from '@/lib/popup-frequency';
import { useFocusTrap } from '@/lib/focus-trap';

/**
 * The window that greets a visitor when the site opens.
 *
 * What it shows is admin content: a notice, a poster, an uploaded film, or the
 * film carried by the featured gallery album. A film is handed to `VideoModal`,
 * which already knows how to autoplay muted and survive a refused autoplay; the
 * notice and poster forms are rendered here.
 *
 * It lives in the root layout, so it stays mounted across client-side
 * navigation — moving between pages does not replay it. Only a real reload or a
 * new visit does, subject to `frequency`.
 */


/**
 * The visitor's localStorage, or null. Merely reading `window.localStorage`
 * throws a SecurityError when the browser blocks site data, and an uncaught
 * throw in an effect would take the whole page down with it.
 */
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The "seen" mark only changes when this component writes it. */
const noSubscription = () => () => {};

export default function WelcomePopup({ popup, galleryAlbum }) {
  // Read from the visitor's storage on the client; the server snapshot says
  // "seen", so the server markup and the hydrating render agree (closed) and
  // the popup appears right after, as before.
  const seen = useSyncExternalStore(
    noSubscription,
    () => alreadySeen(popup, browserStorage()),
    () => true,
  );
  const [closed, setClosed] = useState(false);
  const [slide, setSlide] = useState(0);
  const dialogRef = useRef(null);

  const enabled = Boolean(popup?.enabled);
  const open = enabled && !seen && !closed;
  const isFilm = popup?.kind === 'Film' || popup?.kind === 'Gallery film';

  // The film form is a VideoModal, which traps focus itself.
  useFocusTrap(dialogRef, open && enabled && !isFilm);

  // Escape closes the notice and poster forms, as it does every other dialog.
  useEffect(() => {
    if (!open || isFilm) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setClosed(true);
        markSeen(popup, browserStorage());
      } else if (event.key === 'ArrowRight') {
        setSlide((n) => n + 1);
      } else if (event.key === 'ArrowLeft') {
        setSlide((n) => n - 1);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isFilm, popup]);

  const close = () => {
    setClosed(true);
    markSeen(popup, browserStorage());
  };

  if (!enabled) return null;

  /* --------------------------------- Film -------------------------------- */

  if (popup.kind === 'Film' || popup.kind === 'Gallery film') {
    const film =
      popup.kind === 'Gallery film'
        ? galleryAlbum?.video
        : popup.video && { src: popup.video, poster: popup.poster, caption: popup.title };

    if (!film?.src) return null;

    return (
      <VideoModal
        video={film}
        icon={popup.icon}
        open={open}
        onClose={close}
        action={
          popup.buttonLabel && popup.buttonHref
            ? { href: popup.buttonHref, label: popup.buttonLabel, icon: popup.buttonIcon }
            : popup.kind === 'Gallery film' && galleryAlbum
              ? { href: `/gallery/${galleryAlbum.slug}`, label: galleryAlbum.title, icon: 'bi-images' }
              : null
        }
        autoPlay
      />
    );
  }

  /* --------------------------- Notice and poster -------------------------- */

  const images = popup.kind === 'Image' ? [popup.image, popup.image2].filter(Boolean) : [];
  const hasImage = images.length > 0;
  // `slide` runs free in both directions; wrap it onto the posters there are.
  const current = hasImage ? ((slide % images.length) + images.length) % images.length : 0;
  const external = /^https?:\/\//i.test(popup.buttonHref || '');
  if (!open) return null;
  if (!hasImage && !popup.title && !popup.message) return null;

  return (
    <div
      ref={dialogRef}
      className="welcome-pop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={popup.title ? 'welcome-pop-title' : undefined}
      aria-label={popup.title ? undefined : 'Announcement'}
      onClick={close}
    >
      {/* Clicks inside the card must not reach the backdrop's close handler */}
      <div
        className={`welcome-pop-card${images.length > 1 ? ' welcome-pop-card-wide' : ''}`}
        onClick={(event) => event.stopPropagation()}>
        <button type="button" className="welcome-pop-close" onClick={close} autoFocus>
          <i className="bi bi-x-lg" aria-hidden="true" />
          <span className="visually-hidden">Close</span>
        </button>

        {hasImage && (
          <div className="welcome-pop-figure">
            {/* Posters are uploaded at any size, so the width and height only
                hold a place until the file loads; the CSS then follows the
                poster's own shape. A poster on another site is shown as it is. */}
            <Image
              key={images[current]}
              src={images[current]}
              width={1080}
              height={1350}
              sizes={images.length > 1 ? '(max-width: 996px) 100vw, 960px' : '(max-width: 596px) 100vw, 560px'}
              loading="eager"
              unoptimized={/^https?:\/\//i.test(images[current])}
              alt={`${popup.title || 'Announcement'}${images.length > 1 ? ` — poster ${current + 1} of ${images.length}` : ''}`}
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="welcome-pop-nav welcome-pop-prev"
                  onClick={() => setSlide((n) => n - 1)}
                >
                  <i className="bi bi-chevron-left" aria-hidden="true" />
                  <span className="visually-hidden">Previous poster</span>
                </button>
                <button
                  type="button"
                  className="welcome-pop-nav welcome-pop-next"
                  onClick={() => setSlide((n) => n + 1)}
                >
                  <i className="bi bi-chevron-right" aria-hidden="true" />
                  <span className="visually-hidden">Next poster</span>
                </button>
                <div className="welcome-pop-dots">
                  {images.map((src, index) => (
                    <button
                      key={src}
                      type="button"
                      className={index === current ? 'is-active' : undefined}
                      aria-label={`Poster ${index + 1}`}
                      aria-current={index === current ? 'true' : undefined}
                      onClick={() => setSlide(index)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <div className="welcome-pop-body">
          {popup.title && (
            <h2 className="welcome-pop-title" id="welcome-pop-title">
              <i className={`bi ${popup.icon || 'bi-megaphone-fill'}`} aria-hidden="true" />
              {popup.title}
            </h2>
          )}

          <div className="gold-rule-thin my-3" />

          {popup.message && (
            <div className="welcome-pop-text">
              {popup.message
                .split(/\n{2,}/)
                .map((part) => part.trim())
                .filter(Boolean)
                .map((part) => (
                  <p key={part.slice(0, 40)}>{part}</p>
                ))}
            </div>
          )}

          <div className="welcome-pop-actions">
            {popup.buttonLabel && popup.buttonHref && (
              <Link
                href={popup.buttonHref}
                className="btn-gold"
                onClick={close}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <i className={`bi ${popup.buttonIcon || 'bi-arrow-right'}`} aria-hidden="true" />
                {popup.buttonLabel}
              </Link>
            )}
            <button type="button" className="btn-outline-navy" onClick={close}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
