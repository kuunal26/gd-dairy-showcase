'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AifNav from './AifNav';
import { GDBIOGAS_AIF_PARAMS, V7_REGULATORY_DISCLAIMER } from '@/lib/aifData';

export default function AifApplyWizardView() {
  const [step, setStep] = useState(1);
  const [commitmentAmount, setCommitmentAmount] = useState(10000000); // ₹1 Crore
  const [form, setForm] = useState({
    legalName: 'Sample Applicant',
    panNumber: 'ABCDE1234F',
    email: 'staff1@example.com',
    phone: '9000000000',
    address: '17, Hub Building, Market Road, Khed, Satara',
    nomineeName: 'Sample Nominee',
    nomineeRelation: 'Spouse',
    bankAccountNo: '000000000000',
    bankIfsc: 'MAHB0000045',
    bankName: 'Bank of Maharashtra, Satara Main',
  });
  const [submitted, setSubmitted] = useState(false);
  const [appId, setAppId] = useState('');

  const formatCrores = (val: number) => {
    return `₹${(val / 10000000).toFixed(2)} Crores`;
  };

  const initialDrawdown = commitmentAmount * 0.25;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `AIF-APP-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setAppId(id);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <AifNav />

      {/* Header */}
      <section className="bg-gradient-to-b from-[#142C44] to-[#204467] text-white py-10 px-4 sm:px-6 border-b border-purple-900/50">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs font-bold mb-3">
            <span>✍️ PRIVATE SANDBOX APPLICATION WIZARD</span>
            <span>•</span>
            <span className="text-amber-300">Handbook V7.0 R18 Protocol</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            GDBIOGAS AIF Commitment Wizard
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Private institutional subscription workflow. Complete your entity verification, commitment sizing,
            and draft contribution agreement.
          </p>
        </div>
      </section>

      {/* Stepper Bar */}
      <div className="bg-[#0D1F31] border-b border-slate-700/60 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between text-xs font-bold text-slate-400">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-amber-300' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 1 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-700'}`}>
              1
            </span>
            <span>KYC Details</span>
          </div>
          <span className="text-slate-600">———</span>
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-amber-300' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 2 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-700'}`}>
              2
            </span>
            <span>Commitment</span>
          </div>
          <span className="text-slate-600">———</span>
          <div className={`flex items-center gap-2 ${step >= 3 ? 'text-amber-300' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step >= 3 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-700'}`}>
              3
            </span>
            <span>Escrow &amp; Agreement</span>
          </div>
        </div>
      </div>

      {/* Main Wizard Form Body */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {submitted ? (
          <div className="bg-white p-8 rounded-3xl border border-emerald-300 shadow-md text-center space-y-4">
            <span className="text-4xl block">🎉</span>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
              Sandbox Application Successfully Staged
            </span>
            <h2 className="text-2xl font-black text-slate-900">
              Subscription Recorded: {formatCrores(commitmentAmount)}
            </h2>
            <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
              Your institutional subscription record has been archived in the compliance sandbox under ID:
            </p>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 font-mono text-sm font-bold text-slate-900 inline-block px-6">
              {appId}
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left text-xs text-amber-900 space-y-1">
              <span className="font-bold block">⚠️ Fiduciary Guard Rail (Handbook Rule AIF-01):</span>
              <span>
                As per SEBI regulations, live payment collection, unit allocation, and capital drawdowns remain locked
                until formal registration and bank escrow activation. No funds have been debited.
              </span>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/investor/home"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] text-white font-black text-xs shadow-md"
              >
                Go to Investor Workspace →
              </Link>
              <Link
                href="/gdbiogas-aif"
                className="px-5 py-3 rounded-xl border border-slate-300 font-bold text-xs text-slate-700"
              >
                Back to Fund Home
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            {/* Step 1: KYC Details */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-bold text-[#6A4C93] uppercase tracking-wider block">Step 1</span>
                  <h2 className="text-xl font-black text-slate-900 mt-0.5">Investor &amp; Banking Details</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Legal Name *</label>
                    <input
                      type="text"
                      required
                      value={form.legalName}
                      onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">PAN Number *</label>
                    <input
                      type="text"
                      required
                      value={form.panNumber}
                      onChange={(e) => setForm({ ...form, panNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs uppercase font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Mobile / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="font-bold text-slate-700 block mb-1">Registered Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Bank Account Number</label>
                    <input
                      type="text"
                      value={form.bankAccountNo}
                      onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Bank IFSC Code</label>
                    <input
                      type="text"
                      value={form.bankIfsc}
                      onChange={(e) => setForm({ ...form, bankIfsc: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-[#6A4C93] hover:bg-[#7B59A7] text-white font-bold text-xs cursor-pointer"
                  >
                    Next: Sizing &amp; Drawdown →
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Commitment Sizing */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <span className="text-xs font-bold text-[#6A4C93] uppercase tracking-wider block">Step 2</span>
                  <h2 className="text-xl font-black text-slate-900 mt-0.5">Commitment Sizing &amp; Capital Calls</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Category II AIF minimum commitment is ₹1.00 Crore. Capital is drawn over the 4-year commitment period in 4 milestones.
                  </p>
                </div>

                {/* Range Slider */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-xs font-bold text-slate-600">Total Commitment Amount:</span>
                    <span className="text-2xl font-black text-[#6A4C93] font-mono">
                      {formatCrores(commitmentAmount)}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={10000000}
                    max={100000000}
                    step={10000000}
                    value={commitmentAmount}
                    onChange={(e) => setCommitmentAmount(Number(e.target.value))}
                    className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#6A4C93]"
                  />
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-2">
                    <span>₹1.00 Cr (Min)</span>
                    <span>₹5.00 Cr</span>
                    <span>₹10.00 Cr</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-4">
                    {[10000000, 25000000, 50000000, 100000000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCommitmentAmount(amt)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          commitmentAmount === amt
                            ? 'bg-[#6A4C93] text-white'
                            : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                      >
                        ₹{amt / 10000000} Cr
                      </button>
                    ))}
                  </div>
                </div>

                {/* Drawdown Simulation */}
                <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 text-xs space-y-2">
                  <span className="font-black text-purple-950 block">Proposed Drawdown Schedule:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                      <span className="text-slate-500 block">Initial Call (25%)</span>
                      <strong className="text-purple-900 block font-mono mt-0.5">{formatCrores(initialDrawdown)}</strong>
                      <span className="text-[10px] text-emerald-600 font-semibold">At First Close</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                      <span className="text-slate-500 block">Call 2 (25%)</span>
                      <strong className="text-purple-900 block font-mono mt-0.5">{formatCrores(initialDrawdown)}</strong>
                      <span className="text-[10px] text-slate-500">Month 12</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                      <span className="text-slate-500 block">Call 3 (25%)</span>
                      <strong className="text-purple-900 block font-mono mt-0.5">{formatCrores(initialDrawdown)}</strong>
                      <span className="text-[10px] text-slate-500">Month 24</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                      <span className="text-slate-500 block">Final Call (25%)</span>
                      <strong className="text-purple-900 block font-mono mt-0.5">{formatCrores(initialDrawdown)}</strong>
                      <span className="text-[10px] text-slate-500">Month 36</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    ← Back to Step 1
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-6 py-2.5 rounded-xl bg-[#6A4C93] hover:bg-[#7B59A7] text-white font-bold text-xs cursor-pointer"
                  >
                    Next: Escrow &amp; Confirm →
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Escrow & Draft Agreement Confirmation */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <span className="text-xs font-bold text-[#6A4C93] uppercase tracking-wider block">Step 3</span>
                  <h2 className="text-xl font-black text-slate-900 mt-0.5">Independent Escrow &amp; Draft Sign</h2>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900 text-white text-xs space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-purple-300">SEBI Regulated Custodian Escrow</span>
                    <span className="text-[10px] font-mono text-emerald-400">Rule AIF-02 Enforced</span>
                  </div>
                  <div className="space-y-1 text-slate-300">
                    <div>Beneficiary: <strong>GDBiogas Green Clean Energy Fund - Escrow Account</strong></div>
                    <div>Bank: <strong>Scheduled Commercial Bank (SEBI Registered Custodian)</strong></div>
                    <div>Branch: <strong>BKC Branch, Mumbai</strong></div>
                    <div>IFSC: <strong>SCBK0001099</strong> (Allocated upon live close)</div>
                  </div>
                  <p className="text-[11px] text-amber-300 pt-1 border-t border-slate-800">
                    Notice: Funds are deposited exclusively into this escrow account. No funds are accepted into GD Dairy retail or FPC accounts.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <span className="font-bold text-slate-900 block">Summary of Proposed Subscription:</span>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Investor:</span>
                    <strong className="text-slate-900">{form.legalName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Commitment:</span>
                    <strong className="text-[#6A4C93] font-mono font-black">{formatCrores(commitmentAmount)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">First Drawdown (25%):</span>
                    <strong className="text-slate-900 font-mono">{formatCrores(initialDrawdown)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tenure:</span>
                    <strong className="text-slate-900">8 Years (+2 Years Extension)</strong>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    ← Back to Step 2
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#6A4C93] to-[#8B6F2E] hover:from-[#7B59A7] hover:to-[#9E7F35] text-white font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Confirm Sandbox Subscription</span>
                    <span>✓</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
