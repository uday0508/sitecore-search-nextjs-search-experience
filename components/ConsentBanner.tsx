'use client';

import { useConsent } from './CloudSDKProvider';

/**
 * POC consent banner. Replace with your CMP in production — just call
 * `setConsent('granted' | 'denied')` from its callback.
 */
export function ConsentBanner() {
  const { consent, setConsent, sdkConfigured } = useConsent();
  if (consent !== 'unknown') return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-sc-border bg-sc-panel/95 px-6 py-4 shadow-lg backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-sc-muted">
          We use Sitecore cookies to personalize search results and measure how search is used.
          {!sdkConfigured && ' (Demo mode: no data is sent anywhere.)'}
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setConsent('denied')}
            className="rounded-md border border-sc-border px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => setConsent('granted')}
            className="rounded-md bg-sc-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
