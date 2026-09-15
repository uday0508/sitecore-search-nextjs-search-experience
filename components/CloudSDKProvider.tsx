'use client';

import { useEffect, type ReactNode } from 'react';

export function CloudSDKProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (!res.ok) return;
      const cfg = await res.json();
      if (cancelled || !cfg.enabled) return;

      const [{ CloudSDK }] = await Promise.all([
        import('@sitecore-cloudsdk/core/browser'),
        import('@sitecore-cloudsdk/events/browser'),
        import('@sitecore-cloudsdk/search/browser'),
      ]);

      CloudSDK({
        sitecoreEdgeContextId: cfg.sitecoreEdgeContextId,
        siteName: cfg.siteName,
        enableBrowserCookie: true,
      })
        .addEvents()
        .addSearch()
        .initialize();
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return <>{children}</>;
}