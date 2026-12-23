'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface InvestNavProps {
  currentLang?: 'mr' | 'hi' | 'en';
  onLangChange?: (lang: 'mr' | 'hi' | 'en') => void;
}

export default function InvestNav({ currentLang, onLangChange }: InvestNavProps = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname() || '';

  // Close drawer on route change or Escape
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const DESKTOP_LINKS = [
    { href: '/invest', label: 'मुख्य कॉकपिट' },
    { href: '/invest/story', label: 'सिनेमॅटिक स्टोरी' },
    { href: '/invest/land', label: '५० एकर मॉडेल' },
    { href: '/invest/collateral', label: '२X तारण' },
    { href: '/invest/calculator', label: 'कॅल्क्युलेटर' },
    { href: '/invest/esg', label: 'ईएसजी व कार्बन' },
    { href: '/invest/governance', label: 'गव्हर्नन्स' },
    { href: '/invest#projects', label: '७ प्रकल्प' },
  ];

  const PROJECTS_LIST = [
    { id: '01', slug: 'dairy-processing-plant', title: 'प्रकल्प १: स्वयंचलित दूध प्रक्रिया व शीतगृह', tag: '१०,००० LPD कार्यरत', badge: '#059669' },
    { id: '02', slug: 'nisrale-village-htc-biocoal', title: 'प्रकल्प २: निसराळे हायवे HTC बायोकोल', tag: '४० TPD • ₹८ कोटी (तारण नाही)', badge: '#38BDF8' },
    { id: '03', slug: 'modern-cow-dairy-farm', title: 'प्रकल्प ३: २०० गाईंचा ऑटोमेशन गोठा', tag: '३,००० LPD A2 दूध', badge: '#D4AF37' },
    { id: '04', slug: 'value-added-food-processing', title: 'प्रकल्प ४: तूप, पनीर व फूड प्रोसेसिंग', tag: '२५% EBITDA मार्जिन', badge: '#059669' },
    { id: '05', slug: 'organic-fertilizer-biochemicals', title: 'प्रकल्प ५: सेंद्रिय खत व बायो-केमिकल्स', tag: 'NPK कंपोस्ट स्लरी', badge: '#38BDF8' },
    { id: '06', slug: 'agritourism-homestay-resort', title: 'प्रकल्प ६: कृषी पर्यटन व होमस्टे रिसॉर्ट', tag: '८ कॉटेज व ओपन किचन', badge: '#D4AF37' },
    { id: '07', slug: '50-acre-land-collateral', title: 'प्रकल्प ७: ५० एकर शेतजमीन २X तारण पूल', tag: '१२० दिवसांत नोंदणीकृत गहाणखत', badge: '#059669' },
  ];

  return (
    <>
      {/* ─── MINIMAL INSTITUTIONAL NAVBAR ─── */}
      <header className="sticky top-0 z-50 bg-[#090A0D]/90 backdrop-blur-2xl border-b border-white/[0.08] transition-all">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 h-20 flex items-center justify-between gap-6">
          {/* Logo & Brand Identity */}
          <Link href="/invest" className="flex items-center gap-3.5 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-[#12151D] border border-white/[0.08] flex items-center justify-center shadow-sm group-hover:border-white/20 transition-all">
              <img
                src="/logo.png"
                alt="GD Dairy Logo"
                className="w-7 h-7 object-contain"
              />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-base sm:text-lg text-[#F8FAFC] tracking-tight leading-tight">
                  जीडी डेअरी व ग्रामशक्ती
                </span>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[9px] font-mono font-medium text-[#94A3B8] uppercase tracking-widest">
                  Institutional
                </span>
              </div>
              <span className="text-[11px] text-[#94A3B8] font-normal tracking-wide">
                ५० एकर शेतजमीन २X तारण
              </span>
            </div>
          </Link>

          {/* Desktop Minimal Non-Cluttery Links (Significant Spacing) */}
          <nav className="hidden xl:flex items-center gap-10 text-[13px] font-medium text-[#94A3B8]">
            {DESKTOP_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-all py-1 relative flex items-center tracking-normal ${
                    isActive
                      ? 'text-[#F8FAFC] font-semibold'
                      : 'hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="absolute -bottom-2 left-0 right-0 h-[1.5px] rounded-full bg-[#D4AF37]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Action CTAs + Interactive Animated Hamburger */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Language Switcher if provided */}
            {onLangChange && (
              <div
                role="group"
                aria-label="Language selector"
                className="inline-flex items-center p-0.5 rounded-full bg-[#12151D] border border-white/[0.08]"
              >
                {[
                  { code: 'mr', label: 'मराठी' },
                  { code: 'hi', label: 'हिंदी' },
                  { code: 'en', label: 'EN' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onLangChange(opt.code as any)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-medium transition-all cursor-pointer ${
                      currentLang === opt.code
                        ? 'bg-white text-[#090A0D] font-bold shadow-xs'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Quick Action Button */}
            <Link
              href="/invest/apply"
              className="px-4 sm:px-5 py-2.5 rounded-full bg-[#D4AF37] hover:bg-[#C5A059] text-[#090A0D] text-xs font-bold tracking-wide transition-all flex items-center gap-2 cursor-pointer shadow-sm hover:shadow-md"
            >
              <span>गुंतवणूक अर्ज</span>
              <span>→</span>
            </Link>

            {/* Interactive Animated Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? 'Close navigation drawer' : 'Open navigation drawer'}
              className="p-2.5 rounded-full bg-[#12151D] hover:bg-white/[0.08] border border-white/[0.08] text-[#F8FAFC] transition-all cursor-pointer flex items-center gap-2"
            >
              <div className="w-4 h-3.5 relative flex flex-col justify-between">
                <span
                  className={`w-full h-0.5 bg-[#F8FAFC] rounded-full transition-all duration-300 origin-center ${
                    isOpen ? 'rotate-45 translate-y-[6px]' : ''
                  }`}
                />
                <span
                  className={`w-full h-0.5 bg-[#F8FAFC] rounded-full transition-all duration-200 ${
                    isOpen ? 'opacity-0 scale-x-0' : ''
                  }`}
                />
                <span
                  className={`w-full h-0.5 bg-[#F8FAFC] rounded-full transition-all duration-300 origin-center ${
                    isOpen ? '-rotate-45 -translate-y-[6px]' : ''
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* ─── SLIDE-OUT DRAWER OVERLAY ─── */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
        />
      )}

      {/* ─── SLIDE-OUT DRAWER CONTENT ─── */}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#090A0D] border-l border-white/[0.08] shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-out overflow-y-auto no-scrollbar ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-white/[0.08] flex items-center justify-between bg-[#090A0D]/95 sticky top-0 z-10 backdrop-blur-md">
          <div className="flex flex-col">
            <span className="text-xs font-mono text-[#94A3B8] uppercase tracking-widest">
              Directory &amp; Navigation
            </span>
            <span className="text-sm font-bold text-[#F8FAFC] mt-0.5">GD Agro-Industrial Fund</span>
          </div>

          <div className="flex items-center gap-3">
            {onLangChange && (
              <div className="inline-flex items-center p-0.5 rounded-full bg-[#12151D] border border-white/[0.08]">
                {[
                  { code: 'mr', label: 'मराठी' },
                  { code: 'hi', label: 'हिंदी' },
                  { code: 'en', label: 'EN' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onLangChange(opt.code as any)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-all cursor-pointer ${
                      currentLang === opt.code
                        ? 'bg-white text-[#090A0D] font-bold'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-[#12151D] hover:bg-white/[0.08] text-[#94A3B8] hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer border border-white/[0.08]"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Drawer Navigation Categories */}
        <div className="p-6 space-y-8 flex-1">
          {/* Section 1: Investor Ecosystem */}
          <div className="space-y-3">
            <span className="text-[10px] font-mono text-[#D4AF37] uppercase tracking-[0.2em] block">
              01 / INVESTOR ECOSYSTEM
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link
                href="/invest"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#F8FAFC] transition-all flex items-center justify-between"
              >
                <span>मुख्य गुंतवणूक कॉकपिट</span>
                <span className="text-[10px] text-[#94A3B8] font-mono">01</span>
              </Link>
              <Link
                href="/invest/land"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#F8FAFC] transition-all flex items-center justify-between"
              >
                <span>५० एकर कच्चा माल मॉडेल</span>
                <span className="text-[10px] text-[#94A3B8] font-mono">02</span>
              </Link>
              <Link
                href="/invest/collateral"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#F8FAFC] transition-all flex items-center justify-between"
              >
                <span>२X तारण व गहाणखत</span>
                <span className="text-[10px] text-[#94A3B8] font-mono">03</span>
              </Link>
              <Link
                href="/invest/calculator"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#F8FAFC] transition-all flex items-center justify-between"
              >
                <span>परतावा कॅल्क्युलेटर</span>
                <span className="text-[10px] text-[#94A3B8] font-mono">04</span>
              </Link>
              <Link
                href="/invest/documents"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#F8FAFC] transition-all flex items-center justify-between"
              >
                <span>१२ कायदेशीर दस्तऐवज</span>
                <span className="text-[10px] text-[#94A3B8] font-mono">05</span>
              </Link>
              <Link
                href="/invest/apply"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-semibold text-[#D4AF37] transition-all flex items-center justify-between"
              >
                <span>KYC नोंदणी अर्ज</span>
                <span className="text-[10px] text-[#D4AF37] font-mono">06</span>
              </Link>
              <Link
                href="/invest/esg"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#059669] transition-all flex items-center justify-between"
              >
                <span>ईएसजी व कार्बन ऑफसेट</span>
                <span className="text-[10px] text-[#059669] font-mono">07</span>
              </Link>
              <Link
                href="/invest/governance"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#D4AF37] transition-all flex items-center justify-between"
              >
                <span>कॉर्पोरेट गव्हर्नन्स व मुख्यालय</span>
                <span className="text-[10px] text-[#D4AF37] font-mono">08</span>
              </Link>
              <Link
                href="/invest/story"
                className="p-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37]/15 to-[#059669]/15 hover:from-[#D4AF37]/25 hover:to-[#059669]/25 border border-[#D4AF37]/30 text-xs font-medium text-[#F8FAFC] transition-all flex items-center justify-between sm:col-span-2"
              >
                <span>🎬 सिनेमॅटिक ५-मिनिट स्क्रोल स्टोरी (Interactive Fly-In)</span>
                <span className="text-[10px] text-[#D4AF37] font-mono">STORY</span>
              </Link>
              <Link
                href="/verify"
                className="p-3.5 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#38BDF8] transition-all flex items-center justify-between sm:col-span-2"
              >
                <span>पब्लिक सर्टिफिकेट व तारण पडताळणी</span>
                <span className="text-[10px] text-[#38BDF8] font-mono">QR</span>
              </Link>
            </div>
          </div>

          {/* Section 2: 7 Commercial Business Projects */}
          <div className="space-y-3">
            <span className="text-[10px] font-mono text-[#94A3B8] uppercase tracking-[0.2em] block">
              02 / COMMERCIAL ASSETS &amp; PLANTS
            </span>
            <div className="space-y-2">
              {PROJECTS_LIST.map((proj) => (
                <Link
                  key={proj.id}
                  href={`/projects/${proj.slug}`}
                  className="p-3 rounded-xl bg-[#12151D]/70 hover:bg-[#12151D] border border-white/[0.06] hover:border-white/20 transition-all flex items-center justify-between gap-3 text-xs group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[10px] text-[#94A3B8] shrink-0">{proj.id}</span>
                    <span className="text-[#F8FAFC] truncate font-medium group-hover:text-white">
                      {proj.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[#94A3B8] shrink-0">
                    {proj.tag}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Section 3: Live Operations */}
          <div className="space-y-3">
            <span className="text-[10px] font-mono text-[#94A3B8] uppercase tracking-[0.2em] block">
              03 / OPERATIONS &amp; SUPPLY CHAIN
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                className="p-3 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-all"
              >
                घरपोच दूध वितरण
              </Link>
              <Link
                href="/fpc"
                className="p-3 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-all"
              >
                शेतकरी कंपनी (FPC)
              </Link>
              <Link
                href="/warehouse"
                className="p-3 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-all"
              >
                ४°C शीतगृह साठा
              </Link>
              <Link
                href="/ops"
                className="p-3 rounded-xl bg-[#12151D] hover:bg-white/[0.06] border border-white/[0.06] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-all"
              >
                ऑपरेशन्स डॅशबोर्ड
              </Link>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-6 border-t border-white/[0.08] bg-[#090A0D]/95 space-y-3 text-xs text-[#94A3B8]">
          <div className="space-y-0.5">
            <div className="font-semibold text-[#F8FAFC] text-xs">सातारा कॉर्पोरेट कार्यालय:</div>
            <p className="text-[11px] leading-relaxed">
              ४,००० चौ. फूट (लेव्हल १ व २), अमृतधरा अपार्टमेंट, पवई नाका, सातारा — ४१५००१
            </p>
          </div>
          <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.06]">
            <span>अधिकृत संपर्क:</span>
            <a
              href="mailto:admin@gddairy.in"
              className="text-[#D4AF37] hover:underline font-mono"
            >
              admin@gddairy.in
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
