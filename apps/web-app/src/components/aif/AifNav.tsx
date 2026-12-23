'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { V7_COLORS } from '@/lib/aifData';

export default function AifNav() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Fund Overview', href: '/gdbiogas-aif', icon: '🏛️' },
    { label: 'Accreditation Gate', href: '/gdbiogas-aif/eligibility', icon: '⚖️' },
    { label: 'PPM & Disclosures', href: '/gdbiogas-aif/ppm', icon: '📜' },
    { label: 'Sandbox Application', href: '/gdbiogas-aif/apply', icon: '✍️' },
    { label: 'Satara ₹10,000 Cr', href: '/satara-10000cr', icon: '🌾' },
    { label: 'Investor Workspace', href: '/investor/home', icon: '💼' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#142C44] text-white shadow-md border-b border-purple-900/40">
      {/* Regulatory Gate D Notice Bar */}
      <div className="bg-gradient-to-r from-[#4A316A] via-[#6A4C93] to-[#4A316A] text-white text-[11px] font-bold px-4 py-1.5 flex items-center justify-between border-b border-purple-400/20">
        <div className="flex items-center gap-2 truncate max-w-4xl mx-auto w-full">
          <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse shrink-0" />
          <span className="truncate">
            <strong>GATE D REGULATORY SANDBOX:</strong> Proposed Category II Alternative Investment Fund (SEBI Registration in progress). For private institutional review only.
          </span>
        </div>
        <span className="hidden sm:inline-block text-[10px] bg-black/20 px-2 py-0.5 rounded text-purple-200 shrink-0">
          Handbook V7.0
        </span>
      </div>

      {/* Main Brand Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/gdbiogas-aif" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6A4C93] to-[#8B6F2E] flex items-center justify-center font-black text-amber-200 text-sm shadow-md border border-amber-300/30 group-hover:scale-105 transition-transform">
              AIF
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-black tracking-tight text-white leading-none">
                  GDBIOGAS AIF
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-400/30">
                  CAT II (PROPOSED)
                </span>
              </div>
              <span className="text-[11px] text-slate-300 font-medium block mt-0.5">
                Green Clean Energy &amp; Rural Bio-Economy Fund
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/satara-10000cr"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-200 font-bold text-xs transition-all"
          >
            <span>🌾</span>
            <span>Satara ₹10,000 Cr Plan</span>
          </Link>
          <Link
            href="/gdbiogas-aif/apply"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-md transition-all flex items-center gap-1.5 active:scale-95"
          >
            <span>✍️</span>
            <span>Sandbox Apply</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-[#0D1F31] border-t border-slate-700/60 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#6A4C93] text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
