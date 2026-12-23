'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface Floating4DXDockProps {
  currentPath?: string;
}

export default function Floating4DXDock({ currentPath }: Floating4DXDockProps) {
  const pathname = usePathname() || currentPath || '';

  const DOCK_ITEMS = [
    { href: '/invest', label: 'आढावा', num: '01', short: 'Overview' },
    { href: '/invest/land', label: '५० एकर मॉडेल', num: '02', short: 'Land Model' },
    { href: '/invest/collateral', label: '२X तारण', num: '03', short: 'Collateral' },
    { href: '/invest/calculator', label: 'कॅल्क्युलेटर', num: '04', short: 'Calculator' },
    { href: '/invest/documents', label: 'दस्तऐवज कक्ष', num: '05', short: 'Vault' },
    { href: '/invest/apply', label: 'नोंदणी अर्ज', num: '06', short: 'Apply' },
  ];

  const currentIndex = DOCK_ITEMS.findIndex((item) =>
    pathname.startsWith(item.href) && item.href !== '/invest' ? true : pathname === item.href
  );
  const prevItem = currentIndex > 0 ? DOCK_ITEMS[currentIndex - 1] : null;
  const nextItem = currentIndex >= 0 && currentIndex < DOCK_ITEMS.length - 1 ? DOCK_ITEMS[currentIndex + 1] : null;

  return (
    <nav
      aria-label="Investor quick navigation dock"
      className="fixed bottom-5 sm:bottom-8 left-1/2 -translate-x-1/2 z-40 w-auto max-w-[95vw] pointer-events-auto"
    >
      <div className="px-2 py-1.5 sm:px-3 sm:py-2 rounded-full bg-[#12151D]/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.6)] flex items-center gap-1 sm:gap-2">
        {/* Previous page link */}
        {prevItem ? (
          <Link
            href={prevItem.href}
            title={prevItem.label}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.05] transition-all"
          >
            <span className="text-xs">←</span>
            <span>{prevItem.label}</span>
          </Link>
        ) : (
          <Link
            href="/"
            title="मुख्य वेबसाइट"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.05] transition-all"
          >
            <span>डेअरी स्टोअर</span>
          </Link>
        )}

        <div className="hidden lg:block w-px h-3.5 bg-white/[0.08]" />

        {/* Core Nav Pills */}
        <div className="flex items-center gap-1">
          {DOCK_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== '/invest' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3 sm:px-4 py-1.5 rounded-full text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#F8FAFC] text-[#090A0D] font-bold shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04] font-medium'
                }`}
              >
                <span
                  className={`font-mono text-[9px] ${
                    isActive ? 'text-[#090A0D]/70' : 'text-[#94A3B8]/60'
                  }`}
                >
                  {item.num}
                </span>
                <span className="hidden sm:inline tracking-tight">{item.label}</span>
                <span className="sm:hidden tracking-tight">{item.short}</span>
              </Link>
            );
          })}
        </div>

        <div className="hidden lg:block w-px h-3.5 bg-white/[0.08]" />

        {/* Next page link */}
        {nextItem ? (
          <Link
            href={nextItem.href}
            title={nextItem.label}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#D4AF37] hover:text-[#E2B870] hover:bg-white/[0.05] transition-all"
          >
            <span>{nextItem.label}</span>
            <span className="text-xs">→</span>
          </Link>
        ) : (
          <Link
            href="/verify"
            title="सर्टिफिकेट पडताळणी"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#059669] hover:text-emerald-300 hover:bg-white/[0.05] transition-all"
          >
            <span>पडताळणी</span>
            <span className="text-xs">→</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
