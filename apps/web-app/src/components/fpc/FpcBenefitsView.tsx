'use client';

import React, { useState } from 'react';
import { CORE_MEMBERSHIP_BENEFITS, UPCOMING_AGRICULTURAL_BENEFITS, FpcBenefit } from './fpcData';

interface FpcBenefitsViewProps {
  onBack: () => void;
  onRegister: () => void;
  onTerms: () => void;
}

export default function FpcBenefitsView({
  onBack,
  onRegister,
  onTerms,
}: FpcBenefitsViewProps) {
  const [lang, setLang] = useState<'mr' | 'en'>('mr');

  const getStatusBadge = (status: FpcBenefit['status']) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
            {lang === 'mr' ? 'उपलब्ध' : 'Active'}
          </span>
        );
      case 'COMING_SOON':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
            {lang === 'mr' ? 'लवकरच येत आहे' : 'Coming Soon'}
          </span>
        );
      case 'TEMPORARILY_UNAVAILABLE':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-300">
            {lang === 'mr' ? 'सध्या अनुपलब्ध' : 'Unavailable'}
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F8F6F2] text-[#261B14] font-sans pb-24 animate-fadeIn">
      {/* ─── HEADER ─── */}
      <header className="sticky top-0 z-30 bg-[#10243A] text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 -ml-1 rounded-lg hover:bg-white/10 text-white/90 hover:text-white border-none cursor-pointer"
            aria-label="Back"
          >
            ←
          </button>
          <div>
            <h1 className="text-sm font-black tracking-wide leading-tight">
              {lang === 'mr' ? 'सभासदांचे फायदे' : 'Farmer Member Benefits'}
            </h1>
            <p className="text-[10px] text-white/70">GD Gramshakti FPC</p>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/20 text-xs">
          <button
            type="button"
            onClick={() => setLang('mr')}
            className={`px-2 py-0.5 rounded-full font-bold transition-all border-none cursor-pointer ${
              lang === 'mr' ? 'bg-[#367B45] text-white' : 'text-white/70'
            }`}
          >
            मराठी
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2 py-0.5 rounded-full font-bold transition-all border-none cursor-pointer ${
              lang === 'en' ? 'bg-[#367B45] text-white' : 'text-white/70'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-5 flex flex-col gap-6 w-full">
        {/* Banner summary */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#10243A] to-[#1A3654] text-white shadow-lg flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#DBC9B8]">
            <span>🌱</span>
            <span>{lang === 'mr' ? 'शेतकरी सक्षमीकरण' : 'Empowering Farmers'}</span>
          </div>
          <h2 className="text-base sm:text-lg font-black leading-snug">
            {lang === 'mr'
              ? 'दुग्धव्यवसाय व शेती फायदेशीर करणारी सर्वसमावेशक व्यवस्था'
              : 'End-to-End Solutions for Profitable Dairy & Agriculture'}
          </h2>
          <p className="text-xs text-white/80 leading-relaxed">
            {lang === 'mr'
              ? 'जीडी ग्रामशक्ती एफपीसी शेतकऱ्यांना केवळ दूध खरेदीपुरते मर्यादित न ठेवता सकस पशुखाद्य, जैविक खत आणि वार्षिक लाभांश मिळवून देते.'
              : 'GD Gramshakti FPC provides guaranteed procurement, fair testing, subsidized feed, and annual profit-sharing.'}
          </p>
        </div>

        {/* ─── 8 CORE BENEFITS SECTION ─── */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#10243A] uppercase tracking-wider flex items-center gap-1.5">
              <span>🌟</span>
              <span>{lang === 'mr' ? '८ मुख्य सभासद फायदे' : '8 Core Membership Benefits'}</span>
            </h3>
            <span className="text-[11px] font-bold text-[#367B45]">
              {lang === 'mr' ? 'सक्रिय सुविधा' : 'Active Privileges'}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {CORE_MEMBERSHIP_BENEFITS.map((benefit, idx) => (
              <div
                key={benefit.id}
                className="p-3.5 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex items-start gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F8F6F2] border border-[#DBC9B8]/60 flex items-center justify-center text-xl shrink-0 mt-0.5">
                  {benefit.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-xs sm:text-sm font-bold text-[#10243A] leading-tight">
                      <span className="text-slate-400 mr-1.5 font-mono">{idx + 1}.</span>
                      {lang === 'mr' ? benefit.titleMr : benefit.titleEn}
                    </h4>
                    {getStatusBadge(benefit.status)}
                  </div>
                  <p className="text-[11px] text-[#261B14]/80 leading-relaxed">
                    {lang === 'mr' ? benefit.descMr : benefit.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ─── UPCOMING / PROPOSED BENEFITS SECTION ─── */}
        <section className="flex flex-col gap-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#10243A] uppercase tracking-wider flex items-center gap-1.5">
              <span>🚀</span>
              <span>{lang === 'mr' ? 'आगामी व प्रस्तावित योजना' : 'Upcoming & Proposed Services'}</span>
            </h3>
            <span className="text-[11px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              {lang === 'mr' ? 'टप्प्याटप्प्याने लागू' : 'Phased Rollout'}
            </span>
          </div>
          <p className="text-[11px] text-[#261B14]/70">
            {lang === 'mr'
              ? 'खालील सेवा व्यवस्थापनाच्या मान्यतेनुसार आणि संकलन क्षमतेनुसार टप्प्याटप्प्याने सुरू केल्या जातील.'
              : 'These facilities will be introduced progressively based on member demand and board authorization.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {UPCOMING_AGRICULTURAL_BENEFITS.map((b) => (
              <div
                key={b.id}
                className="p-3 rounded-xl bg-white/70 border border-[#DBC9B8]/80 flex flex-col gap-1 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{b.icon}</span>
                    <h5 className="text-xs font-bold text-[#10243A]">
                      {lang === 'mr' ? b.titleMr : b.titleEn}
                    </h5>
                  </div>
                  {getStatusBadge(b.status)}
                </div>
                <p className="text-[11px] text-[#261B14]/75 mt-0.5 leading-normal">
                  {lang === 'mr' ? b.descMr : b.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Terms notice */}
        <div className="p-3 rounded-xl bg-[#EFECE6] border border-[#DBC9B8] text-center text-xs">
          <button
            type="button"
            onClick={onTerms}
            className="text-[#367B45] font-bold hover:underline bg-transparent border-none cursor-pointer"
          >
            {lang === 'mr'
              ? 'अधिक माहितीसाठी अधिकृत १४ कलमी नियम व अटी वाचा →'
              : 'Read complete 14-clause terms and conditions →'}
          </button>
        </div>
      </main>

      {/* ─── STICKY BOTTOM REGISTER CTA ─── */}
      <div className="fixed bottom-0 left-0 right-0 max-w-xl mx-auto bg-white/95 backdrop-blur-md border-t border-[#DBC9B8] p-3 z-40 shadow-xl">
        <button
          type="button"
          onClick={onRegister}
          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#367B45] to-[#2B6337] text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] border-none"
        >
          <span>🌾</span>
          <span>{lang === 'mr' ? 'सभासद व्हा | Apply for Membership' : 'Apply for Membership'}</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
}
