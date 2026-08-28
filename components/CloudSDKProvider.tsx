'use client';

/**
 * Initializes the Sitecore Cloud SDK (events + search packages) once, on
 * mount. Rendered from `app/layout.tsx` so every page gets a single
 * initialized SDK instance.
 *
 * Renders nothing when Sitecore Search isn't configured, so the rest of
 * the app (including the demo/mock data path) works without credentials.
 *
 * @see https://doc.sitecore.com/sdk/en/developers/latest/cloud-sdk/install-and-initialize-the-cloud-sdk.html
 */
import { useEffect } from 'react';
import { CloudSDK } from '@sitecore-cloudsdk/core/browser';
import '@sitecore-cloudsdk/events/browser';
import '@sitecore-cloudsdk/search/browser';
import { getSitecoreSearchConfig, isSitecoreSearchConfigured } from '@/lib/sitecore-search/client';

export default function CloudSDKProvider() {
  useEffect(() => {
    if (!isSitecoreSearchConfigured()) {
      console.debug('[sitecore-search] Skipping Cloud SDK init — see .env.example for required variables.');
      return;
    }

    const config = getSitecoreSearchConfig();

    try {
      CloudSDK({
        sitecoreEdgeContextId: config.sitecoreEdgeContextId,
        siteName: config.siteName,
        enableBrowserCookie: true,
      })
        .addEvents()
        .addSearch()
        .initialize();
    } catch (error) {
      console.debug('[sitecore-search] Cloud SDK init failed', error);
    }
  }, []);

  return null;
}
