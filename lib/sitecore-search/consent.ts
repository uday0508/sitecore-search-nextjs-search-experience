/**
 * Visitor consent for analytics/personalization cookies.
 *
 * Sitecore's guidance: only initialize the Cloud SDK and set cookies after the
 * visitor grants consent. The choice is stored in a first-party cookie so the
 * server can read it too (no banner flash, and it knows whether `sc_cid` may
 * be used for personalization).
 *
 * Swap this module for your CMP (OneTrust, Cookiebot, …) in production.
 */
export const CONSENT_COOKIE = 'sc_search_consent';
export type ConsentState = 'granted' | 'denied' | 'unknown';

export function parseConsent(value: string | undefined | null): ConsentState {
  return value === 'granted' || value === 'denied' ? value : 'unknown';
}

export function readConsentFromDocument(): ConsentState {
  if (typeof document === 'undefined') return 'unknown';
  const match = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  return parseConsent(match?.split('=')[1]);
}

export function writeConsentToDocument(value: Exclude<ConsentState, 'unknown'>) {
  if (typeof document === 'undefined') return;
  const maxAge = 60 * 60 * 24 * 180; // 180 days
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}
