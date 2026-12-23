'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function SataraNav() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Programme Overview', href: '/satara-10000cr', icon: '🌾' },
    { label: 'Phasing & Milestones', href: '/satara-10000cr/phases', icon: '📊' },
    { label: 'Verified Villages Directory', href: '/satara-10000cr/villages', icon: '📍' },
    { label: 'GDBIOGAS AIF Fund', href: '/gdbiogas-aif', icon: '🏛️' },
    { label: 'Investor Workspace', href: '/investor/home', icon: '💼' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#142C44] text-white shadow-md border-b border-amber-900/40">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#8B6F2E] via-[#B84C16] to-[#8B6F2E] text-white text-[11px] font-bold px-4 py-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2 truncate max-w-4xl mx-auto w-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="truncate">
            <strong>SATARA BIO-ENERGY BLUEPRINT:</strong> 100 Village HTC Clean Energy Plants &amp; 3,000 TPD Central Green Refinery
          </span>
        </div>
        <span className="hidden sm:inline-block text-[10px] bg-black/20 px-2 py-0.5 rounded text-amber-100 shrink-0 font-mono">
          Handbook V7.0 R19–R20
        </span>
      </div>

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <Link href="/satara-10000cr" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B6F2E] to-[#B84C16] flex items-center justify-center font-black text-amber-200 text-sm shadow-md border border-amber-300/30 group-hover:scale-105 transition-transform">
            ₹10k
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-black tracking-tight text-white leading-none">
                Satara ₹10,000 Cr Plan
              </span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                100 VILLAGES
              </span>
            </div>
            <span className="text-[11px] text-slate-300 font-medium block mt-0.5">
              Rural Industrialization &amp; Circular Bio-Economy
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/gdbiogas-aif"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 text-purple-200 font-bold text-xs transition-all"
          >
            <span>🏛️</span>
            <span>AIF Fund Deck</span>
          </Link>
          <Link
            href="/satara-10000cr/villages"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B6F2E] to-[#B84C16] hover:from-[#9E7F35] hover:to-[#CF5619] text-white font-black text-xs shadow-md transition-all flex items-center gap-1.5 active:scale-95"
          >
            <span>📍</span>
            <span>View Villages</span>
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
                    ? 'bg-[#8B6F2E] text-white shadow-xs'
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
