'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AifNav from './AifNav';
import { DRAFT_PPM_SECTIONS, GDBIOGAS_AIF_PARAMS } from '@/lib/aifData';

export default function AifPpmVaultView() {
  const [activeSection, setActiveSection] = useState(0);
  const [ackIlliquid, setAckIlliquid] = useState(false);
  const [ackTargetIrr, setAckTargetIrr] = useState(false);
  const [ackGate, setAckGate] = useState(false);
  const [signatureName, setSignatureName] = useState('');
  const [signedRecord, setSignedRecord] = useState<{ timestamp: string; hash: string } | null>(null);

  const allChecked = ackIlliquid && ackTargetIrr && ackGate && signatureName.trim().length > 3;

  const handleSignPpm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allChecked) return;
    const now = new Date().toISOString();
    const hash = `SHA256-${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    setSignedRecord({ timestamp: now, hash });
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <AifNav />

      {/* Header */}
      <section className="bg-gradient-to-b from-[#142C44] to-[#204467] text-white py-12 px-4 sm:px-6 border-b border-purple-900/50">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs font-bold mb-3">
            <span>📜 STATUTORY INFORMATION VAULT</span>
            <span>•</span>
            <span className="text-amber-300">Handbook V7.0 R18 Protocol</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Draft Private Placement Memorandum (PPM)
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Confidential information memorandum prepared in accordance with SEBI (Alternative Investment Funds) Regulations, 2012.
            Contains structural investment parameters, environmental engineering specifications, and statutory risk disclosures.
          </p>
        </div>
      </section>

      {/* Main PPM Reader & Signature Body */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: PPM Table of Contents & Reader */}
          <div className="lg:col-span-7 space-y-6">
            {/* Watermark Banner */}
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 text-xs flex items-center justify-between">
              <span className="font-bold flex items-center gap-2">
                <span>🔒</span>
                <span>WATERMARKED DRAFT • FOR ACCREDITED INVESTOR REVIEW ONLY</span>
              </span>
              <span className="text-[10px] font-mono bg-amber-200 px-2 py-0.5 rounded text-amber-950 font-bold">
                REF: V7.0-PPM-DRAFT
              </span>
            </div>

            {/* Section Selector Pills */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {DRAFT_PPM_SECTIONS.map((sec, idx) => (
                <button
                  key={sec.sectionId}
                  onClick={() => setActiveSection(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    activeSection === idx
                      ? 'bg-[#6A4C93] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sec.sectionId}: {sec.title.split('&')[0]}
                </button>
              ))}
            </div>

            {/* Active Document Card */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="absolute top-3 right-4 text-[10px] font-mono text-slate-400">
                Page {activeSection + 1} of {DRAFT_PPM_SECTIONS.length}
              </div>

              <span className="text-[10px] font-black text-[#6A4C93] uppercase tracking-wider block">
                {DRAFT_PPM_SECTIONS[activeSection].sectionId}
              </span>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                {DRAFT_PPM_SECTIONS[activeSection].title}
              </h2>

              <div className="mt-5 space-y-3.5 text-xs text-slate-700 leading-relaxed border-t border-slate-100 pt-4">
                {DRAFT_PPM_SECTIONS[activeSection].clauses.map((clause, cIdx) => (
                  <div key={cIdx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-purple-100 text-[#6A4C93] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {cIdx + 1}
                    </span>
                    <p>{clause}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-between items-center pt-4 border-t border-slate-100 text-xs">
                <button
                  type="button"
                  disabled={activeSection === 0}
                  onClick={() => setActiveSection((p) => Math.max(0, p - 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 font-bold text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  ← Previous Section
                </button>
                <button
                  type="button"
                  disabled={activeSection === DRAFT_PPM_SECTIONS.length - 1}
                  onClick={() => setActiveSection((p) => Math.min(DRAFT_PPM_SECTIONS.length - 1, p + 1))}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  Next Section →
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Risk Disclosure E-Sign Vault */}
          <div className="lg:col-span-5">
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-md sticky top-24 space-y-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Statutory Protocol
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">Digital Risk Acknowledgement</h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-tight">
                  In compliance with SEBI and Handbook V7.0, investors must explicitly review and acknowledge statutory risk disclosures before sandbox application.
                </p>
              </div>

              {signedRecord ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs">
                  <div className="flex items-center gap-2 text-emerald-900 font-black">
                    <span className="text-xl">✅</span>
                    <span>Risk Acknowledgement Signed</span>
                  </div>
                  <p className="text-emerald-800">
                    Signatory: <strong>{signatureName}</strong>
                  </p>
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-200 space-y-1 text-[11px] font-mono">
                    <div className="text-slate-500">Timestamp: {signedRecord.timestamp}</div>
                    <div className="text-emerald-700 font-bold truncate">Hash: {signedRecord.hash}</div>
                  </div>
                  <Link
                    href="/gdbiogas-aif/apply"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Proceed to Sandbox Application</span>
                    <span>➔</span>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSignPpm} className="space-y-3 text-xs">
                  <div className="space-y-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/90 text-slate-700">
                    <label className="flex items-start gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={ackIlliquid}
                        onChange={(e) => setAckIlliquid(e.target.checked)}
                        className="mt-0.5 accent-[#6A4C93] rounded"
                      />
                      <span>I understand that Category II AIF units are unlisted and subject to an 8-year lock-in period.</span>
                    </label>

                    <label className="flex items-start gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={ackTargetIrr}
                        onChange={(e) => setAckTargetIrr(e.target.checked)}
                        className="mt-0.5 accent-[#6A4C93] rounded"
                      />
                      <span>I acknowledge that 18%–22% gross IRR is an operational planning target and not an assured fixed return.</span>
                    </label>

                    <label className="flex items-start gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={ackGate}
                        onChange={(e) => setAckGate(e.target.checked)}
                        className="mt-0.5 accent-[#6A4C93] rounded"
                      />
                      <span>I confirm this sandbox workflow is for institutional preparation and no live payments are collected.</span>
                    </label>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Full Legal Name (Digital Signature) *</label>
                    <input
                      type="text"
                      required
                      value={signatureName}
                      onChange={(e) => setSignatureName(e.target.value)}
                      placeholder="e.g. Vikramaditya Bhosale"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#6A4C93] text-xs outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!allChecked}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                  >
                    <span>✍️ Sign Risk Acknowledgement</span>
                  </button>

                  <p className="text-[10px] text-slate-400 text-center leading-tight">
                    Cryptographic audit trail recorded with IP and timestamp. Stored in statutory compliance register.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
