import type { ReactNode } from 'react';
import './globals.css';
import { CloudSDKProvider } from '@/components/CloudSDKProvider';

export const metadata = {
  title: 'Sitecore Search — Next.js reference',
  description:
    'A production-grade Sitecore Search experience built on Next.js App Router.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-sc-bg text-sc-text antialiased">
        <CloudSDKProvider>{children}</CloudSDKProvider>
      </body>
    </html>
  );
}