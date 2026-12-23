'use client';

import React, { useState } from 'react';
import { PROPOSED_MEMBERSHIP_FEE, CORE_MEMBERSHIP_BENEFITS } from './fpcData';

interface FpcLandingViewProps {
  onRegister: () => void;
  onBenefits: () => void;
  onTrack: () => void;
  onTerms: () => void;
  onBack?: () => void;
}

export default function FpcLandingView({
  onRegister,
  onBenefits,
  onTrack,
  onTerms,
  onBack,
}: FpcLandingViewProps) {
  const [lang, setLang] = useState<'mr' | 'en'>('mr');

  return (
    <div className="flex flex-col min-h-screen bg-[#F8F6F2] text-[#261B14] font-sans pb-16 animate-fadeIn">
      {/* ─── TOP BRAND HEADER ─── */}
      <header className="sticky top-0 z-30 bg-[#10243A] text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 -ml-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white border-none cursor-pointer"
              aria-label="Back"
            >
              ←
            </button>
          )}
          <img
            src="/icon-192.png"
            alt="GD Octagonal Logo"
            className="w-8 h-8 rounded-full border border-white/30 object-contain bg-white"
          />
          <div>
            <h1 className="text-sm font-black tracking-wide leading-tight flex items-center gap-1.5 text-white">
              <span>GD GRAMSHAKTI</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-sm bg-[#367B45] text-white uppercase tracking-wider">
                FPC
              </span>
            </h1>
            <p className="text-[10px] text-white/70 tracking-wide uppercase">Presented by GD Dairy</p>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/20 text-xs">
          <button
            type="button"
            onClick={() => setLang('mr')}
            className={`px-2.5 py-0.5 rounded-full font-bold transition-all border-none cursor-pointer ${
              lang === 'mr' ? 'bg-[#367B45] text-white shadow-xs' : 'text-white/70 hover:text-white'
            }`}
          >
            मराठी
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-0.5 rounded-full font-bold transition-all border-none cursor-pointer ${
              lang === 'en' ? 'bg-[#367B45] text-white shadow-xs' : 'text-white/70 hover:text-white'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      {/* ─── HERO PROMOTIONAL BANNER SECTION ─── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#10243A] via-[#1A3654] to-[#F8F6F2] pt-4 pb-6 px-4">
        <div className="max-w-xl mx-auto flex flex-col items-center text-center">
          {/* Main Visual Image (Zip Image 1) */}
          <div className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 mb-4 bg-white">
            <img
              src="/banners/gramshakti/1.png"
              alt="GD Gramshakti FPC Farmer Membership Banner"
              className="w-full h-auto object-cover max-h-[220px]"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#367B45]/20 border border-[#367B45]/40 text-[#4EAA61] px-3 py-1 rounded-full text-xs font-bold mb-2">
            <span>🌾</span>
            <span>{lang === 'mr' ? 'शेतकरी उत्पादक कंपनी नोंदणी' : 'Farmer Producer Company Onboarding'}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
            {lang === 'mr' ? 'शेतकरी बांधवांसाठी सुवर्णसंधी!' : 'Golden Opportunity for Farmers!'}
          </h2>
          <p className="text-sm sm:text-base font-semibold text-[#DBC9B8] mt-1">
            {lang === 'mr'
              ? 'समृद्ध शेतकरी • समृद्ध गाव • समृद्ध भारत'
              : 'Prosperous Farmers • Prosperous Village • Prosperous India'}
          </p>

          {/* Proposed Membership Card */}
          <div className="mt-4 p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 w-full max-w-sm text-center shadow-lg">
            <span className="text-xs text-white/80 block uppercase tracking-wider font-semibold">
              {lang === 'mr' ? 'प्रस्तावित वार्षिक सभासदत्व' : 'Proposed Annual Membership'}
            </span>
            <div className="flex items-center justify-center gap-1.5 mt-0.5">
              <span className="text-3xl font-black text-emerald-400">₹{PROPOSED_MEMBERSHIP_FEE}</span>
              <span className="text-xs text-white/70 font-medium">
                {lang === 'mr' ? '/ वार्षिक वर्गणी' : '/ Year'}
              </span>
            </div>
            <p className="text-[11px] text-amber-200 mt-1">
              {lang === 'mr'
                ? '★ पहिल्या टप्प्यात नोंदणी मोफत (कोणतीही रक्कम आता भरण्याची गरज नाही)'
                : '★ Free Registration in Phase 1 (No payment collected upfront)'}
            </p>
          </div>

          {/* 3 Main Action CTAs */}
          <div className="flex flex-col gap-2.5 w-full max-w-sm mt-5">
            {/* CTA 1: Register */}
            <button
              type="button"
              onClick={onRegister}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#367B45] to-[#2B6337] hover:from-[#2B6337] hover:to-[#22502C] text-white font-black text-base shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] border-none"
            >
              <span>📝</span>
              <span>{lang === 'mr' ? 'सभासद व्हा | Become a Member' : 'Become a Member'}</span>
              <span>→</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 w-full">
              {/* CTA 2: Benefits */}
              <button
                type="button"
                onClick={onBenefits}
                className="py-3 px-3 rounded-xl bg-white text-[#10243A] hover:bg-[#F8F6F2] font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer border border-[#DBC9B8] transition-all"
              >
                <span>🌟</span>
                <span>{lang === 'mr' ? 'सभासदांचे फायदे' : 'Explore Benefits'}</span>
              </button>

              {/* CTA 3: Track Application */}
              <button
                type="button"
                onClick={onTrack}
                className="py-3 px-3 rounded-xl bg-white text-[#10243A] hover:bg-[#F8F6F2] font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer border border-[#DBC9B8] transition-all"
              >
                <span>🔍</span>
                <span>{lang === 'mr' ? 'अर्जाची स्थिती' : 'Track Status'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4 CORE PILLARS PREVIEW ─── */}
      <section className="px-4 py-6 max-w-xl mx-auto w-full">
        <div className="text-center mb-5">
          <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
            {lang === 'mr' ? 'जीडी ग्रामशक्ती वैशिष्ट्ये' : 'Core Highlights'}
          </span>
          <h3 className="text-lg font-black text-[#261B14] mt-0.5">
            {lang === 'mr' ? 'शेतकऱ्यांना काय मिळणार?' : 'Why Join GD Gramshakti?'}
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {CORE_MEMBERSHIP_BENEFITS.slice(0, 4).map((b) => (
            <div
              key={b.id}
              onClick={onBenefits}
              className="p-3.5 rounded-2xl bg-white border border-[#DBC9B8]/70 shadow-sm flex flex-col gap-1.5 cursor-pointer hover:border-[#367B45] transition-all"
            >
              <span className="text-2xl">{b.icon}</span>
              <h4 className="text-xs font-bold text-[#261B14] leading-tight">
                {lang === 'mr' ? b.titleMr : b.titleEn}
              </h4>
              <p className="text-[11px] text-[#261B14]/70 leading-normal line-clamp-2">
                {lang === 'mr' ? b.descMr : b.descEn}
              </p>
            </div>
          ))}
        </div>

        <div className="text-center mt-3">
          <button
            type="button"
            onClick={onBenefits}
            className="text-xs font-bold text-[#367B45] hover:underline bg-transparent border-none cursor-pointer"
          >
            {lang === 'mr' ? 'सर्व ८ सभासद फायदे आणि आगामी योजना पहा →' : 'View all 8 member benefits & upcoming plans →'}
          </button>
        </div>
      </section>

      {/* ─── TRUST & LEGAL NOTICE BAR ─── */}
      <section className="px-4 py-4 max-w-xl mx-auto w-full">
        <div className="p-4 rounded-2xl bg-[#EFECE6] border border-[#DBC9B8] flex flex-col gap-2 text-xs text-[#261B14]/80">
          <div className="flex items-center gap-2 font-bold text-[#10243A]">
            <span>⚖️</span>
            <span>{lang === 'mr' ? 'पारदर्शक व कायदेशीर नोंदणी' : 'Transparent & Legal Governance'}</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            {lang === 'mr'
              ? 'जीडी ग्रामशक्ती फार्मर प्रोड्यूसर कंपनी ही कंपनी कायदा २०१३ अंतर्गत नोंदणीकृत संस्था आहे. दुधाचे दर, संकलन व लाभांश हे अधिकृत नियमावली व संचालक मंडळाच्या मंजुरीनुसार चालवले जातात.'
              : 'GD Gramshakti FPC is governed under the Companies Act 2013. Milk procurement, pricing, and surplus distribution strictly follow approved Articles of Association.'}
          </p>
          <div className="flex items-center justify-between pt-1 border-t border-[#DBC9B8]/60 text-[11px]">
            <button
              type="button"
              onClick={onTerms}
              className="text-[#367B45] font-bold hover:underline bg-transparent border-none cursor-pointer p-0"
            >
              {lang === 'mr' ? '१४ कलमी नियम व अटी वाचा →' : 'Read 14-Clause Terms & Conditions →'}
            </button>
            <span className="text-[#261B14]/60">सातारा, महाराष्ट्र</span>
          </div>
        </div>

        {/* ─── INVESTOR & LAND COLLATERAL PORTAL BANNER ─── */}
        <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-[#0E3813] to-[#144718] text-white shadow-md flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
              <span>💼</span>
              <span>{lang === 'mr' ? 'गुंतवणूकदार व जमीन तारण कक्ष' : 'Investor & Land Collateral Portal'}</span>
            </div>
            <h4 className="text-xs sm:text-sm font-black mt-0.5">
              {lang === 'mr' ? '५० एकर जमीन तारण (2X कव्हर) • १२० दिवसांत गहाणखत' : '50-Acre 2X Land Mortgage • 120-Day Collateral'}
            </h4>
            <p className="text-[10px] text-emerald-200/90 mt-0.5">
              {lang === 'mr' ? 'दुय्यम निबंधक कार्यालय सातारा नोंदणीकृत गहाणखत व बोजा नोंद' : 'Registered Sub-Registrar Mortgage with official 7/12 Boza'}
            </p>
          </div>
          <a
            href="/invest"
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shrink-0 no-underline shadow-xs transition-all active:scale-95"
          >
            {lang === 'mr' ? 'पहा →' : 'Explore →'}
          </a>
        </div>
      </section>

      {/* ─── CONTACT & HELPLINE FOOTER ─── */}
      <footer className="px-4 py-6 text-center text-xs text-[#261B14]/70 max-w-xl mx-auto w-full flex flex-col items-center gap-2 border-t border-[#DBC9B8]/50 mt-4">
        <p className="font-semibold text-[#10243A]">
          {lang === 'mr' ? 'काही शंका असल्यास संपर्क करा' : 'For Enquiries & Assistance'}
        </p>
        <a
          href="tel:0000000000"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#10243A] text-white font-bold text-xs shadow-sm hover:bg-[#1A3654] transition-all no-underline"
        >
          <span>📞</span>
          <span>0000000000</span>
        </a>
        <div className="text-[11px] text-[#261B14]/50 mt-1">
          <span>www.gddairy.in</span> • <span>www.gdbiogas.com</span>
        </div>
      </footer>
    </div>
  );
}
