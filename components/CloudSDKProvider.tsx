'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  type ConsentState,
  writeConsentToDocument,
} from '@/lib/sitecore-search/consent';
import { setTrackingReady } from '@/lib/sitecore-search/events';

export type BrowserSdkSettings = {
  sitecoreEdgeContextId: string;
  siteName: string;
  sitecoreEdgeUrl?: string;
};

type ConsentContextValue = {
  consent: ConsentState;
  setConsent: (value: Exclude<ConsentState, 'unknown'>) => void;
  /** True when Sitecore is configured (false in mock mode). */
  sdkConfigured: boolean;
};

const ConsentContext = createContext<ConsentContextValue>({
  consent: 'unknown',
  setConsent: () => {},
  sdkConfigured: false,
});

export const useConsent = () => useContext(ConsentContext);

// The browser SDK can only be initialized once per page lifetime.
let initialized = false;

export function CloudSDKProvider({
  children,
  settings,
  initialConsent,
}: {
  children: ReactNode;
  /** null when Sitecore Search is not configured (mock mode). */
  settings: BrowserSdkSettings | null;
  initialConsent: ConsentState;
}) {
  const [consent, setConsentState] = useState<ConsentState>(initialConsent);

  const setConsent = useCallback((value: Exclude<ConsentState, 'unknown'>) => {
    writeConsentToDocument(value);
    setConsentState(value);
    if (value === 'denied') setTrackingReady(false);
  }, []);

  useEffect(() => {
    if (!settings || consent !== 'granted' || initialized) return;
    let cancelled = false;

    (async () => {
      const [{ CloudSDK }] = await Promise.all([
        import('@sitecore-cloudsdk/core/browser'),
        // Side-effect imports register `.addEvents()` / `.addSearch()`.
        import('@sitecore-cloudsdk/events/browser'),
        import('@sitecore-cloudsdk/search/browser'),
      ]);
      if (cancelled || initialized) return;
      initialized = true;

      await CloudSDK({
        sitecoreEdgeContextId: settings.sitecoreEdgeContextId,
        siteName: settings.siteName,
        // Consent was granted, so the SDK may set the `sc_cid` cookie.
        enableBrowserCookie: true,
        ...(settings.sitecoreEdgeUrl
          ? { sitecoreEdgeUrl: settings.sitecoreEdgeUrl }
          : {}),
      })
        .addEvents()
        .addSearch()
        .initialize();

      if (!cancelled) setTrackingReady(true);
    })().catch((err) => {
      initialized = false;
      console.warn('[sitecore-search] Cloud SDK init failed', err);
    });

    return () => {
      cancelled = true;
    };
  }, [settings, consent]);

  const value = useMemo(
    () => ({ consent, setConsent, sdkConfigured: Boolean(settings) }),
    [consent, setConsent, settings],
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}
