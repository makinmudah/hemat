// Google Analytics 4 for hemat's PUBLIC pages (the landing page and the sign-in page), the same design as makinmudah.com and uji. THE ONLY FILE that may name Google's script
// or call gtag. It counts visitors across makinmudah.com and its subdomains (one measurement ID, one shared choice cookie).
//
//  * Off unless the build was given a measurement ID (VITE_GA_ID). Nothing is loaded, no banner is shown, no request goes to Google.
//  * Only the signed-out pages count: "/" and "/login". The signed-in app (wallets, transactions, budgets: a person's money) never loads it, and neither does the
//    visit that comes back from Google sign-in with a login token in the address (?token=...): that address is never allowed to reach Google.
//  * Google's script is not requested until the visitor presses "Terima" (declined, undecided, or "Global Privacy Control" on: zero requests to Google). It then starts
//    with analytics granted and every kind of advertising storage denied for good. It does NOT start "denied" and flip afterwards: the property's own automatic page view is
//    sent at start-up, before such a flip (tested against the real property, 2026-12-14).
//  * The address sent is origin + path only, never a query string or fragment, and the referrer likewise; they are set before the tag starts so the property's own automatic
//    page view carries them too.
//  * One choice for every *.makinmudah.com host: the first-party cookie `mm_consent`, shared with the hub and uji.
import { useSyncExternalStore } from 'react';

const GA_ID = import.meta.env.VITE_GA_ID || '';
const CONSENT_COOKIE = 'mm_consent'; // "1" = accepted, "0" = declined
const CONSENT_DAYS = 180;

/** The pages of this app that may count visitors: the signed-out ones. */
export const ANALYTICS_PATHS = ['/', '/login'];
/** The event names docs/ecosystem/OBSERVABILITY.md (makinmudah.com repository) allows. */
const EVENTS = new Set(['page_view', 'login_clicked']);
const PARAMS = new Set(['cta']);

/** A measurement ID as Google writes it. Anything else switches analytics off. */
export const validGaId = (id) => typeof id === 'string' && /^G-[A-Z0-9]{6,14}$/.test(id);

/** Whether a page may count visitors: a signed-out page of the list, and never a visit that carries a login token. */
export function analyticsAllowed(pathname, search, signedIn) {
  if (signedIn) return false;
  if (new URLSearchParams(search).has('token')) return false;
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return ANALYTICS_PATHS.includes(p);
}

export const consentFromCookie = (cookie) => {
  const m = new RegExp(`(?:^|; )${CONSENT_COOKIE}=([01])`).exec(cookie);
  return m ? (m[1] === '1' ? 'granted' : 'denied') : null;
};

export function consentCookie(granted, host, secure) {
  const domain = host === 'makinmudah.com' || host.endsWith('.makinmudah.com') ? '; Domain=.makinmudah.com' : '';
  return `${CONSENT_COOKIE}=${granted ? 1 : 0}; Max-Age=${CONSENT_DAYS * 86400}; Path=/; SameSite=Lax${domain}${secure ? '; Secure' : ''}`;
}

/** The page the visitor came from, as Google may see it: origin and path only ("" when there is none or it is not an address). */
export function safeReferrer(referrer) {
  try {
    const u = new URL(referrer);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin + u.pathname : '';
  } catch {
    return '';
  }
}

export function cleanParams(params) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (PARAMS.has(k) && typeof v === 'string' && /^[a-z0-9_-]{1,40}$/.test(v)) out[k] = v;
  }
  return out;
}

// ---- the state the banner and the footer read (a tiny store, so React re-renders when it changes) ----
let state = { on: false, consent: null, ask: false, gpc: false };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const useAnalytics = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );

let started = false;
let lastSent = '';

const gpcOn = () => typeof navigator !== 'undefined' && navigator.globalPrivacyControl === true;
const readConsent = () => (gpcOn() ? 'denied' : consentFromCookie(document.cookie));
const safeLocation = () => location.origin + location.pathname;

function start() {
  if (started) return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      // gtag.js reads `arguments` objects from the data layer, not arrays
      window.dataLayer.push(arguments);
    };
  const g = window.gtag;
  g('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  g('set', { page_location: safeLocation(), page_referrer: safeReferrer(document.referrer), page_title: document.title });
  g('js', new Date());
  g('config', GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

const active = () => started && state.on && state.consent === 'granted';

export function track(name, params = {}) {
  if (!active() || !EVENTS.has(name)) return;
  window.gtag('event', name, cleanParams(params));
}

function sendPageView() {
  const where = safeLocation();
  if (!active() || where === lastSent) return;
  const referrer = lastSent || safeReferrer(document.referrer);
  lastSent = where;
  window.gtag('set', { page_location: where, page_referrer: referrer, page_title: document.title });
  window.gtag('event', 'page_view', { page_location: where, page_referrer: referrer, page_path: location.pathname, page_title: document.title });
}

/** Called on every signed-out page change: starts counting if the page may, the visitor accepted, and nothing says otherwise. */
export function applyPage(pathname, search, signedIn) {
  const on = validGaId(GA_ID) && analyticsAllowed(pathname, search, signedIn);
  set({ on, gpc: gpcOn() });
  if (!on) return;
  const consent = readConsent();
  set({ consent, ask: consent === null ? true : state.ask });
  if (consent === 'granted') {
    start();
    sendPageView();
  }
}

/** Accepts or declines, once, for every makinmudah.com host. */
export function choose(granted) {
  const gpc = gpcOn();
  if (!gpc) document.cookie = consentCookie(granted, location.hostname, location.protocol === 'https:');
  const consent = granted && !gpc ? 'granted' : 'denied';
  set({ consent, ask: false });
  if (consent === 'granted' && state.on) {
    start();
    sendPageView();
  }
  if (consent === 'denied' && started) window.gtag('consent', 'update', { analytics_storage: 'denied' });
}

export function reopenConsent() {
  if (!state.gpc) set({ ask: true });
}

let wired = false;
/** One delegated click listener: <a data-track="login_clicked" data-track-cta="landing-top">. Safe to call more than once. */
export function wireClicks() {
  if (wired || !validGaId(GA_ID)) return;
  wired = true;
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target.closest('[data-track]') : null;
      if (!el) return;
      track(el.dataset.track, { cta: el.dataset.trackCta });
    },
    true,
  );
}
