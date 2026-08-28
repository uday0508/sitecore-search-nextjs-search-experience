import type { Metadata } from 'next';
import CloudSDKProvider from '@/components/CloudSDKProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sitecore Search — Next.js Search Experience',
  description: 'Reference Next.js App Router search experience built on the Sitecore Search Cloud SDK.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CloudSDKProvider />
        <main>{children}</main>
      </body>
    </html>
  );
}
