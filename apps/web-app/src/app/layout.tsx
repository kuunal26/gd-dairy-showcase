import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'GD Dairy — Pure Morning & Evening Fresh Milk Delivery',
  description: 'Fresh milk and dairy from Satara, delivered to your door. GD Dairy with GD Gramshakti Farmer Producer Company.',
  manifest: '/manifest.json',
  // The small icon (26 KB), not the 344 KB original, so every page does not download it.
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#7CC8FF',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <Script
          src="https://sdk.cashfree.com/js/v3/cashfree.js"
          strategy="lazyOnload"
        />
      </head>
      <body className="min-h-screen bg-[#FBF9EE] text-[#0C2B1C] selection:bg-[#E5E7EB] selection:text-[#111827] antialiased">
        {children}
      </body>
    </html>
  );
}
