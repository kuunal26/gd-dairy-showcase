import React from 'react';
import type { Metadata, Viewport } from 'next';
import BaselineApp from '@/baseline/App';
import './portal.css';

// "Add to home screen" from the app saves it as "GD Dairy" and opens the app, not the website.
export const metadata: Metadata = {
  metadataBase: new URL('https://gddairy.in'),
  title: 'GD Dairy — Fresh milk and dairy in Satara',
  description:
    'Order fresh cow, buffalo and desi A2 milk, ghee, paneer, curd and sweets in Satara. Delivered with the morning and evening rounds, or a daily milk plan. Browse without signing in.',
  applicationName: 'GD Dairy',
  manifest: '/app.webmanifest',
  appleWebApp: { title: 'GD Dairy', capable: true },
  alternates: { canonical: '/app' },
  // The card WhatsApp and other apps show when someone shares a link to the app.
  openGraph: {
    type: 'website',
    url: '/app',
    siteName: 'GD Dairy',
    locale: 'en_IN',
    title: 'GD Dairy — Fresh milk and dairy in Satara',
    description: 'Fresh milk, ghee, paneer and sweets at your door in Satara. Morning and evening delivery, or a daily milk plan.',
    images: [{ url: '/icon-512.png', width: 512, height: 512, alt: 'GD Dairy' }],
  },
  twitter: {
    card: 'summary',
    title: 'GD Dairy — Fresh milk and dairy in Satara',
    description: 'Fresh milk, ghee, paneer and sweets at your door in Satara.',
    images: ['/icon-512.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#137A3B',
};

// One app tree at every width (it handles payment returns, so it must mount only once).
// Wide screens add an illustrative showcase beside it; phones see the app alone.
export default function Home() {
  return (
    <div className="gd-shell min-h-screen relative overflow-hidden bg-gradient-to-b from-[#7CC8FF] via-[#DFF2FF] to-[#FBF9EE] text-[#0C2B1C] flex items-stretch justify-center sm:items-center lg:justify-between lg:gap-10 lg:px-[5vw]">
      <img
        src="/fresh/field.webp"
        alt=""
        loading="lazy"
        decoding="async"
        className="gd-showcase hidden lg:block gd-drift pointer-events-none absolute inset-x-0 bottom-0 w-full h-[72%] object-cover object-[60%_60%] [mask-image:linear-gradient(transparent,#000_30%)]"
      />

      <section className="gd-showcase hidden lg:flex relative z-10 self-start flex-col items-start mt-[7vh] max-w-[620px] rounded-[40px] bg-white/80 backdrop-blur-md p-8 xl:p-10 shadow-[0_30px_70px_-34px_rgba(6,48,28,0.55)]">
        <div className="gd-rise flex items-center gap-3 rounded-full bg-white/85 backdrop-blur-md py-2 pl-2 pr-5 shadow-lg">
          <img src="/logo.png" alt="" width={40} height={40} loading="lazy" decoding="async" className="w-10 h-10 object-contain" />
          <span className="gd-display text-xl font-extrabold">GD Dairy</span>
        </div>
        <h1 className="gd-rise mt-6 text-[clamp(2.6rem,4.4vw,4.6rem)] leading-[0.98] font-extrabold tracking-tight">
          Pure Morning &amp; Evening
          <span className="block text-[#0B5E2C]">Fresh Milk Delivery</span>
        </h1>
        <p className="gd-rise mt-4 text-lg font-semibold">
          Delivered to your door in Satara
        </p>
      </section>

      <img
        src="/fresh/glass.webp"
        alt=""
        loading="lazy"
        decoding="async"
        className="gd-showcase hidden xl:block gd-bob pointer-events-none absolute z-10 bottom-[6vh] left-[34vw] w-[190px] drop-shadow-[0_26px_24px_rgba(6,30,10,0.5)]"
      />
      <span className="gd-showcase hidden lg:block absolute z-10 left-3 bottom-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-white">
        Illustrative image
      </span>

      <div className="gd-frame relative z-10 shrink-0 w-full max-w-[440px] sm:max-w-[480px] h-[100dvh] sm:h-[880px] sm:max-h-[94vh] bg-[#FFFFFF] sm:rounded-[36px] sm:border-[6px] sm:border-white sm:shadow-[0_40px_90px_-30px_rgba(6,48,28,0.55)] overflow-hidden flex flex-col">
        <BaselineApp />
      </div>
    </div>
  );
}
