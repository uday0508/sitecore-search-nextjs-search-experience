import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import './globals.css';
import { CloudSDKProvider, type BrowserSdkSettings } from '@/components/CloudSDKProvider';
import { ConsentBanner } from '@/components/ConsentBanner';
import { getSearchConfig } from '@/lib/sitecore-search/client';
import { CONSENT_COOKIE, parseConsent } from '@/lib/sitecore-search/consent';

export const metadata = {
  title: 'Sitecore Search — Next.js reference',
  description:
    'A production-grade Sitecore Search experience built on Next.js App Router and the Sitecore Cloud SDK.',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cfg = getSearchConfig();
  const consent = parseConsent((await cookies()).get(CONSENT_COOKIE)?.value);

  // The browser SDK needs the context ID and site name; these are public by
  // nature (they are sent from the browser on every event).
  const sdkSettings: BrowserSdkSettings | null = cfg.enabled
    ? {
        sitecoreEdgeContextId: cfg.edgeContextId,
        siteName: cfg.siteName,
        ...(cfg.edgeUrl ? { sitecoreEdgeUrl: cfg.edgeUrl } : {}),
      }
    : null;

  return (
    <html lang="en">
      <body className="min-h-screen bg-sc-bg text-sc-text antialiased">
        <CloudSDKProvider settings={sdkSettings} initialConsent={consent}>
          {children}
          <ConsentBanner />
        </CloudSDKProvider>
      </body>
    </html>
  );
}
