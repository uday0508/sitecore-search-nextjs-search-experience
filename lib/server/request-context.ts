import 'server-only';
import { BROWSER_ID_COOKIE, type RequestContext } from '@/lib/sitecore-search/search';
import { CONSENT_COOKIE, parseConsent } from '@/lib/sitecore-search/consent';

type CookieReader = { get(name: string): { value: string } | undefined };

/**
 * Builds the per-request context sent to Sitecore Search. The browser id is
 * only forwarded when the visitor consented (it only exists after consent
 * anyway, but this keeps the rule explicit).
 */
export function requestContextFrom(cookies: CookieReader, pageUri?: string): RequestContext {
  const consent = parseConsent(cookies.get(CONSENT_COOKIE)?.value);
  const browserId = consent === 'granted' ? cookies.get(BROWSER_ID_COOKIE)?.value : undefined;
  return { browserId, pageUri };
}
