import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sitecore Search + Next.js",
  description: "Reference Sitecore Search implementation using the Sitecore Cloud SDK."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
