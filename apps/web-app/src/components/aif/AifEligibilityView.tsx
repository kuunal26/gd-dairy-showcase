'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AifNav from './AifNav';
import { V7_REGULATORY_DISCLAIMER } from '@/lib/aifData';

export default function AifEligibilityView() {
  const [investorType, setInvestorType] = useState<'INDIVIDUAL' | 'CORPORATE' | 'TRUST'>('INDIVIDUAL');
  const [annualIncome, setAnnualIncome] = useState<string>('50L_PLUS');
  const [netWorth, setNetWorth] = useState<string>('5CR_PLUS');
  const [kycCompleted, setKycCompleted] = useState<boolean>(true);
  const [pmlaConsent, setPmlaConsent] = useState<boolean>(true);
  const [checked, setChecked] = useState(false);

  const isEligible =
    (investorType === 'INDIVIDUAL' && (annualIncome === '50L_PLUS' || netWorth === '5CR_PLUS')) ||
    (investorType !== 'INDIVIDUAL' && netWorth === '50CR_PLUS');

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <AifNav />

      {/* Header */}
      <section className="bg-gradient-to-b from-[#142C44] to-[#204467] text-white py-12 px-4 sm:px-6 border-b border-purple-900/50">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs font-bold mb-3">
            <span>⚖️ SEBI ACCREDITED INVESTOR GATEWAY</span>
            <span>•</span>
            <span className="text-amber-300">Handbook V7.0 R18 Protocol</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Investor Accreditation Pre-Screening
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Alternative Investment Funds in India are subject to strict SEBI regulations. Commitments in Category II AIFs
            require confirmation of Accredited Investor status and minimum ₹1.00 Crore ticket size.
          </p>
        </div>
      </section>

      {/* Main Form Body */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <span className="text-xs font-bold text-[#6A4C93] uppercase tracking-wider block">
              Step 1 of 2: Investor Classification
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
              Select Your Legal Status
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setInvestorType('INDIVIDUAL')}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                investorType === 'INDIVIDUAL'
                  ? 'bg-purple-50/70 border-[#6A4C93] ring-2 ring-[#6A4C93]/20 shadow-xs'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-xl block mb-1">👤</span>
              <span className="text-sm font-black text-slate-900 block">Resident HNI / Individual</span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Indian Citizen or NRI individual</span>
            </button>

            <button
              type="button"
              onClick={() => setInvestorType('CORPORATE')}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                investorType === 'CORPORATE'
                  ? 'bg-purple-50/70 border-[#6A4C93] ring-2 ring-[#6A4C93]/20 shadow-xs'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-xl block mb-1">🏢</span>
              <span className="text-sm font-black text-slate-900 block">Body Corporate / LLP</span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Private Ltd, Public Ltd, Partnership</span>
            </button>

            <button
              type="button"
              onClick={() => setInvestorType('TRUST')}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                investorType === 'TRUST'
                  ? 'bg-purple-50/70 border-[#6A4C93] ring-2 ring-[#6A4C93]/20 shadow-xs'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-xl block mb-1">🏛️</span>
              <span className="text-sm font-black text-slate-900 block">Family Office / Trust</span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Registered Private Trust or AIF</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <span className="text-xs font-bold text-[#6A4C93] uppercase tracking-wider block">
              Step 2 of 2: Financial Threshold Assessment
            </span>
            <h2 className="text-lg font-black text-slate-900 mt-1">
              Select Your Net Worth / Income Bracket
            </h2>

            {investorType === 'INDIVIDUAL' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Annual Gross Income (Average Last 3 Years)</label>
                  <select
                    value={annualIncome}
                    onChange={(e) => setAnnualIncome(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-medium outline-none focus:border-[#6A4C93]"
                  >
                    <option value="50L_PLUS">≥ ₹50 Lakhs / year (Eligible)</option>
                    <option value="1CR_PLUS">≥ ₹1.00 Crore / year (Eligible)</option>
                    <option value="BELOW_50L">Below ₹50 Lakhs / year</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Total Net Worth (Excl. Primary Residence)</label>
                  <select
                    value={netWorth}
                    onChange={(e) => setNetWorth(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-medium outline-none focus:border-[#6A4C93]"
                  >
                    <option value="5CR_PLUS">≥ ₹5.00 Crores (Eligible Accredited)</option>
                    <option value="10CR_PLUS">≥ ₹10.00 Crores (High Net Worth)</option>
                    <option value="BELOW_5CR">Below ₹5.00 Crores</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-xs max-w-md">
                <label className="font-bold text-slate-700 block mb-1">Net Worth of Corporate / Trust Entity</label>
                <select
                  value={netWorth}
                  onChange={(e) => setNetWorth(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-medium outline-none focus:border-[#6A4C93]"
                >
                  <option value="50CR_PLUS">≥ ₹50.00 Crores (Eligible Institutional)</option>
                  <option value="BELOW_50CR">Below ₹50.00 Crores</option>
                </select>
              </div>
            )}
          </div>

          {/* Declarations */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={kycCompleted}
                onChange={(e) => setKycCompleted(e.target.checked)}
                className="mt-0.5 accent-[#6A4C93] rounded"
              />
              <span className="text-slate-700">
                I hold a valid Permanent Account Number (PAN) and can furnish statutory KYC credentials upon formal subscription.
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pmlaConsent}
                onChange={(e) => setPmlaConsent(e.target.checked)}
                className="mt-0.5 accent-[#6A4C93] rounded"
              />
              <span className="text-slate-700">
                I confirm the proposed capital commitment complies with Prevention of Money Laundering Act (PMLA) guidelines and originates from legitimate lawful banking sources.
              </span>
            </label>
          </div>

          {/* Result Card */}
          <div className={`p-5 rounded-2xl border transition-all ${
            isEligible
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}>
            <div className="flex items-start gap-3">
              <span className="text-2xl">{isEligible ? '🎉' : '⚠️'}</span>
              <div>
                <h3 className="text-sm font-black uppercase tracking-wide">
                  {isEligible
                    ? 'Accreditation Status: PRE-SCREENED ELIGIBLE'
                    : 'Accreditation Status: THRESHOLD NOT MET'}
                </h3>
                <p className="text-xs mt-1 leading-relaxed opacity-90">
                  {isEligible
                    ? 'Based on your self-declared credentials, you satisfy the pre-requisites for SEBI Accredited Investor status and minimum ₹1.00 Crore ticket size under Category II AIF guidelines.'
                    : 'The Category II AIF mandates minimum financial net worth of ₹5.00 Crores or annual income of ₹50 Lakhs for individuals, and ₹50 Crores for corporate entities.'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <Link
              href="/gdbiogas-aif"
              className="text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              ← Back to Fund Overview
            </Link>

            {isEligible ? (
              <Link
                href="/gdbiogas-aif/ppm"
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <span>Proceed to PPM &amp; Risk Vault</span>
                <span>➔</span>
              </Link>
            ) : (
              <button
                disabled
                className="px-5 py-3 rounded-xl bg-slate-200 text-slate-400 font-bold text-xs cursor-not-allowed"
              >
                Ineligible for AIF Workflow
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
