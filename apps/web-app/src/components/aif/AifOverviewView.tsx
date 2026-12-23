'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AifNav from './AifNav';
import { GDBIOGAS_AIF_PARAMS, V7_REGULATORY_DISCLAIMER } from '@/lib/aifData';

export default function AifOverviewView() {
  const [eoiSubmitted, setEoiSubmitted] = useState(false);
  const [eoiRef, setEoiRef] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    email: '',
    phone: '',
    entityType: 'INDIVIDUAL_HNI',
    commitment: '10000000',
    notes: '',
  });

  const handleSubmitEoi = (e: React.FormEvent) => {
    e.preventDefault();
    const ref = `EOI-AIF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setEoiRef(ref);
    setEoiSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <AifNav />

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#142C44] via-[#1A3856] to-[#204467] text-white py-14 px-4 sm:px-6 border-b border-purple-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs font-bold">
              🏛️ SEBI AIF REGULATIONS 2012 (PROPOSED CATEGORY II)
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-300/30 text-xs font-bold">
              🌱 SATARA BIO-ENERGY THESIS
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
              🔒 REGULATORY SANDBOX
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight max-w-4xl">
            GDBIOGAS Green Clean Energy Fund
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            Institutional investment architecture financing 100 decentralized Hydrothermal Carbonization (HTC) village plants
            and a central 3,000 TPD green bio-refinery in Satara District. Transforming agricultural residues into high-calorific
            clean biocoal, organic bio-chemicals, and certified carbon offsets.
          </p>

          {/* Key Metric Pillars */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-purple-200 uppercase tracking-wider block">
                Target Corpus
              </span>
              <span className="text-xl sm:text-2xl font-black text-white mt-1 block">
                ₹4,000 – ₹10,000 Cr
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                First Close: ₹100 – ₹500 Cr
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-amber-200 uppercase tracking-wider block">
                Minimum Ticket
              </span>
              <span className="text-xl sm:text-2xl font-black text-amber-300 mt-1 block">
                ₹1.00 Crore
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                Accredited / HNI / Institutions
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-emerald-200 uppercase tracking-wider block">
                Fund Tenure
              </span>
              <span className="text-xl sm:text-2xl font-black text-emerald-300 mt-1 block">
                8 + 2 Years
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                Commitment + Harvest Run
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-sky-200 uppercase tracking-wider block">
                Target Gross IRR
              </span>
              <span className="text-xl sm:text-2xl font-black text-sky-300 mt-1 block">
                18% – 22%
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                Target Planning Model
              </span>
            </div>
          </div>

          {/* Quick Action CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/gdbiogas-aif/eligibility"
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-lg transition-all flex items-center gap-2"
            >
              <span>⚖️ Check Investor Accreditation</span>
              <span>→</span>
            </Link>
            <Link
              href="/gdbiogas-aif/ppm"
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold text-xs transition-all flex items-center gap-1.5"
            >
              <span>📜 Inspect Draft PPM &amp; Risk Vault</span>
            </Link>
            <Link
              href="/satara-10000cr"
              className="px-5 py-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 font-bold text-xs transition-all flex items-center gap-1.5"
            >
              <span>🌾 Satara ₹10,000 Cr Macro Blueprint</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Regulatory Sandbox Gate D Warning Banner */}
      <section className="bg-amber-50 border-b border-amber-200 px-4 py-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-amber-900">
            <span className="text-xl shrink-0">⚠️</span>
            <div>
              <strong className="block font-black uppercase tracking-wide">
                Handbook V7.0 Compliance &amp; Gate D Disclosure:
              </strong>
              <span>
                {V7_REGULATORY_DISCLAIMER.summary}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-amber-200/80 text-amber-950 border border-amber-300 shrink-0">
            SEBI Gate Closed · Sandbox Only
          </span>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Investment Thesis & Architecture */}
          <div className="lg:col-span-7 space-y-8">
            {/* The 3 Core Investment Pillars */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-[#6A4C93] uppercase tracking-wider block">
                Macro Allocation Pillars
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                Where Capital is Deployed
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                The fund invests across three integrated rural infrastructure asset classes with high barriers to entry.
              </p>

              <div className="mt-5 space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#6A4C93] flex items-center justify-center font-black text-lg shrink-0">
                    01
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">100 Decentralized HTC Plants (4,000 TPD)</h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Compact, containerized sub-critical reactors operating at 200°C–240°C placed in rural gram panchayats.
                      Converts 40 tonnes/day wet agro-waste into 14 tonnes/day high-grade clean biocoal on-site.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-[#8B6F2E] flex items-center justify-center font-black text-lg shrink-0">
                    02
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Captive Energy Plantations (50+ Acres / Village)</h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      High-density Bambusa Balcooa (industrial bamboo) and Pakchong-1 Super Napier grass.
                      Guarantees feedstock price stability at ₹1,200/ton internal cost versus ₹2,500/ton open market cost.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#1B7A3D] flex items-center justify-center font-black text-lg shrink-0">
                    03
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">3,000 TPD Satara Central Green Bio-Refinery</h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Hub-and-spoke processing complex synthesizing bio-chemicals, bio-crude, and specialized activated
                      carbon for industrial filtration and green metallurgical applications.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Fund Governance & Escrow Architecture */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-[#8B6F2E] uppercase tracking-wider block">
                Fiduciary Integrity
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                SEBI Category II Governance Framework
              </h2>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F6F2] border border-slate-200">
                  <strong className="text-slate-900 block font-bold mb-1">🏦 Dedicated Custodian Escrow</strong>
                  <span className="text-slate-600 leading-tight block">
                    Zero funds touch GD Dairy retail or FPC accounts (rule AIF-02). Capital calls are wired into an independent SEBI-registered escrow account.
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F6F2] border border-slate-200">
                  <strong className="text-slate-900 block font-bold mb-1">📊 Independent Semi-Annual NAV</strong>
                  <span className="text-slate-600 leading-tight block">
                    Portfolio valuations conducted by independent registered merchant bankers and statutory auditors.
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F6F2] border border-slate-200">
                  <strong className="text-slate-900 block font-bold mb-1">⚖️ LP Advisory Committee</strong>
                  <span className="text-slate-600 leading-tight block">
                    Institutional investors holding &gt;₹10 Cr commitment receive observer or permanent committee seats.
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8F6F2] border border-slate-200">
                  <strong className="text-slate-900 block font-bold mb-1">🌱 Verified ESG &amp; Carbon Credits</strong>
                  <span className="text-slate-600 leading-tight block">
                    Third-party validation under international carbon registries (Verra / Gold Standard) for tradeable offsets.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Expression of Interest (EOI) Sandbox */}
          <div className="lg:col-span-5">
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-purple-200 shadow-md sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    Institutional EOI Gate
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">Submit Expression of Interest</h3>
                </div>
                <span className="text-xs">📑</span>
              </div>

              {eoiSubmitted ? (
                <div className="mt-5 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <span className="text-3xl block">✅</span>
                  <h4 className="text-base font-black text-emerald-900">Expression of Interest Received</h4>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Thank you, <strong>{formData.name}</strong>. Your institutional inquiry has been recorded in the regulatory sandbox under reference:
                  </p>
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-300 font-mono font-bold text-xs text-slate-900">
                    {eoiRef}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Our compliance desk will reach out upon formal notification of SEBI Category II fund registration.
                  </p>
                  <button
                    type="button"
                    onClick={() => setEoiSubmitted(false)}
                    className="text-xs font-bold text-purple-700 underline cursor-pointer"
                  >
                    Submit another response
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitEoi} className="mt-4 space-y-3.5 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Full Legal Name / Authorised Signatory *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Vikramaditya Bhosale"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#6A4C93] focus:ring-1 focus:ring-[#6A4C93] text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Entity / Family Office / Fund Name</label>
                    <input
                      type="text"
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                      placeholder="e.g. Sahyadri Capital Partners"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#6A4C93] text-xs outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Official Email *</label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="institutional@domain.com"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#6A4C93] text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Mobile / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98220 XXXXX"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#6A4C93] text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Entity Classification</label>
                      <select
                        value={formData.entityType}
                        onChange={(e) => setFormData({ ...formData, entityType: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none"
                      >
                        <option value="INDIVIDUAL_HNI">Resident HNI (₹1 Cr+)</option>
                        <option value="FAMILY_OFFICE">Family Office</option>
                        <option value="CORPORATE">Corporate Treasury</option>
                        <option value="NRI">NRI / Overseas Institutional</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Target Commitment</label>
                      <select
                        value={formData.commitment}
                        onChange={(e) => setFormData({ ...formData, commitment: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none"
                      >
                        <option value="10000000">₹1.00 Crore (Min)</option>
                        <option value="25000000">₹2.50 Crores</option>
                        <option value="50000000">₹5.00 Crores</option>
                        <option value="100000000">₹10.00+ Crores (LP)</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200/80 text-[11px] text-purple-950">
                    <span className="font-bold block mb-0.5">⚖️ SEBI Accredited Investor Declaration:</span>
                    <span>
                      By submitting this EOI, you confirm you meet the criteria for Accredited Investor / HNI classification under SEBI AIF Regulations.
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-md transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <span>Submit Institutional EOI</span>
                    <span>➔</span>
                  </button>

                  <p className="text-[10px] text-slate-400 text-center leading-tight">
                    Strict privacy. Your information is protected and will never be shared or used for unsolicited commercial marketing.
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
