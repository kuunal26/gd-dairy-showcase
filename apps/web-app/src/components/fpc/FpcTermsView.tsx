'use client';

import React, { useState } from 'react';
import { FPC_TERMS_CLAUSES } from './fpcData';

interface FpcTermsViewProps {
  onBack: () => void;
  onRegister?: () => void;
}

export default function FpcTermsView({ onBack, onRegister }: FpcTermsViewProps) {
  const [lang, setLang] = useState<'mr' | 'en'>('mr');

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
              {lang === 'mr' ? 'नियम, अटी व संमतीपत्र' : 'Terms & Conditions'}
            </h1>
            <p className="text-[10px] text-white/70">GD Gramshakti FPC</p>
          </div>
        </div>

        {/* Language Switch */}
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

      <main className="max-w-2xl mx-auto px-4 py-5 flex flex-col gap-4 w-full">
        {/* Intro Card */}
        <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#367B45]">
            <span>📜</span>
            <span>{lang === 'mr' ? 'कायदेशीर नियमावली (प्रारूप)' : 'Draft Statutory Guidelines'}</span>
          </div>
          <h2 className="text-base font-black text-[#10243A]">
            {lang === 'mr'
              ? 'जीडी ग्रामशक्ती फार्मर प्रोड्यूसर कंपनी मर्यादित'
              : 'GD Gramshakti Farmer Producer Company Limited'}
          </h2>
          <p className="text-xs text-[#261B14]/80 leading-relaxed">
            {lang === 'mr'
              ? 'सदर नियमावली ही कंपनी कायदा २०१३ आणि कंपनीच्या आर्टिकल ऑफ असोसिएशन (AOA) मधील तरतुदींनुसार तयार करण्यात आली असून कायदेशीर सल्लागार व संचालक मंडळाच्या मान्यतेस अधीन आहे.'
              : 'These terms are drafted in accordance with the Companies Act 2013 and Articles of Association (AOA), subject to formal board and legal advisor authorization.'}
          </p>
        </div>

        {/* 14 Clauses */}
        <div className="flex flex-col gap-3">
          {FPC_TERMS_CLAUSES.map((clause) => (
            <div
              key={clause.number}
              className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-2"
            >
              <h3 className="text-xs sm:text-sm font-bold text-[#10243A] flex items-center gap-2 border-b border-[#DBC9B8]/50 pb-2">
                <span className="px-2 py-0.5 rounded-md bg-[#F8F6F2] font-mono text-[#367B45] font-black">
                  {clause.number}
                </span>
                <span>{lang === 'mr' ? clause.titleMr : clause.titleEn}</span>
              </h3>
              <ul className="list-disc list-inside space-y-1.5 text-xs text-[#261B14]/85 leading-relaxed pl-1">
                {(lang === 'mr' ? clause.contentMr : clause.contentEn).map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Grievance & Contact Section */}
        <div className="p-4 rounded-2xl bg-[#10243A] text-white flex flex-col gap-2 text-xs">
          <h4 className="font-bold text-sm text-[#DBC9B8] flex items-center gap-1.5">
            <span>📞</span>
            <span>{lang === 'mr' ? 'तक्रार निवारण व संपर्क' : 'Grievance Redressal'}</span>
          </h4>
          <p className="text-white/80 leading-relaxed text-[11px]">
            {lang === 'mr'
              ? 'दूध दर, संकलन, पेमेंट किंवा सभासदत्वाबाबत तक्रार असल्यास शेतकरी खालील अधिकृत संपर्क क्रमांकावर कार्यालयीन वेळेत संपर्क साधू शकतात.'
              : 'For milk rate queries, collection schedules, payouts, or membership concerns, contact our official grievance officer during working hours.'}
          </p>
          <div className="flex items-center justify-between pt-2 border-t border-white/20">
            <span className="font-bold text-emerald-400">हेल्पलाइन: ९०२८३४३००४</span>
            <span className="text-white/60">सातारा, महाराष्ट्र</span>
          </div>
        </div>
      </main>

      {/* Sticky Bottom Bar */}
      {onRegister && (
        <div className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-white/95 backdrop-blur-md border-t border-[#DBC9B8] p-3 z-40 shadow-xl">
          <button
            type="button"
            onClick={onRegister}
            className="w-full py-3.5 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer border-none"
          >
            <span>📝</span>
            <span>{lang === 'mr' ? 'अटी मान्य करून नोंदणी करा' : 'Agree & Proceed to Registration'}</span>
            <span>→</span>
          </button>
        </div>
      )}
    </div>
  );
}
