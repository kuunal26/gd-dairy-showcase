'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { calculateInvestmentProjection } from './investData';

export default function InvestCalculatorView() {
  const [principal, setPrincipal] = useState<number>(1000000); // ₹10 Lakhs default (Gold)
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [investorName, setInvestorName] = useState('');
  const [investorPhone, setInvestorPhone] = useState('');

  const proj = calculateInvestmentProjection(principal);

  const formatLakhs = (val: number) => {
    return `₹${(val / 100000).toFixed(2)} Lakhs`;
  };

  const formatRupees = (val: number) => {
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const handlePrintProposal = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-[#38BDF8]/30 selection:text-white pb-36">
      {/* ─── 4DX UNIVERSAL NAVBAR ─── */}
      <InvestNav />

      {/* ─── BREADCRUMB & SIBLING NAVIGATION ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <Link href="/invest" className="hover:text-[#38BDF8] transition-colors flex items-center gap-1">
              <span>←</span>
              <span>गुंतवणूक कॉकपिट</span>
            </Link>
            <span className="text-[rgba(255,255,255,0.08)]">/</span>
            <span className="text-[#38BDF8] font-bold">परतावा कॅल्क्युलेटर</span>
          </div>

          <Link
            href="/invest/documents"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37] hover:text-amber-300 transition-colors"
          >
            <span>पुढील विभाग: कायदेशीर दस्तऐवज दालन</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* ─── 4DX HERO SECTION (SPACIOUS & CINEMATIC) ─── */}
      <section className="py-20 sm:py-28 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#38BDF8]/40 text-[#38BDF8] text-xs font-bold shadow-lg shadow-cyan-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
            <span>4DX ROI SIMULATOR &amp; COLLATERAL ESTIMATOR</span>
            <span>•</span>
            <span className="text-[#D4AF37]">परतावा सिम्युलेटर</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            परतावा व तारण अंदाज सिम्युलेटर
            <span className="block text-xl sm:text-2xl md:text-3xl font-medium text-[#94A3B8] mt-2 font-mono">
              Interactive ROI Calculator
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] max-w-3xl mx-auto leading-relaxed">
            Simulate your quarterly RTGS cash distributions, land appreciation, and capital growth.
            Backed by 2X registered land mortgage (50-Acre Agricultural Land Pool @ ₹20L/Acre = ₹10 Cr total capacity) registered at Sub-Registrar Office, Satara within 120 days.
          </p>
        </div>
      </section>

      {/* Calculator Body */}
      <section className="py-8 px-4 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Interactive Controls */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="p-6 sm:p-8 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] shadow-xl">
              <span className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider block">
                Step 1: Select Capital Amount (गुंतवणूक रक्कम)
              </span>
              <div className="text-3xl sm:text-4xl font-black text-[#059669] mt-2 font-mono">
                {formatRupees(principal)}
              </div>
              <span className="text-xs text-[#94A3B8] font-medium">({formatLakhs(principal)})</span>

              {/* Range Slider */}
              <div className="mt-8">
                <input
                  type="range"
                  min={500000}
                  max={5000000}
                  step={500000}
                  value={principal}
                  onChange={(e) => setPrincipal(Number(e.target.value))}
                  className="w-full h-3 bg-[#090A0D] rounded-lg appearance-none cursor-pointer accent-[#059669] border border-white/[0.08]"
                />
                <div className="flex justify-between text-[11px] font-bold text-[#94A3B8] mt-2 font-mono">
                  <span>₹५ लाख</span>
                  <span>₹२५ लाख</span>
                  <span>₹५० लाख</span>
                </div>
              </div>

              {/* Quick Select Buttons */}
              <div className="grid grid-cols-4 gap-2 mt-5">
                {[500000, 1000000, 2500000, 5000000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setPrincipal(amt)}
                    className={`py-2 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      principal === amt
                        ? 'bg-[#059669] text-[#090A0D] font-black shadow-lg shadow-emerald-950/50 scale-105'
                        : 'bg-[#090A0D] hover:bg-[#12151D] text-[#94A3B8] border border-white/[0.08]'
                    }`}
                  >
                    ₹{amt / 100000}L
                  </button>
                ))}
              </div>

              {/* Allocation Tier Badge & Collateral Info */}
              <div className="mt-8 pt-6 border-t border-white/[0.08]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#94A3B8]">Allocated Tier:</span>
                  <span className="px-3 py-1 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] font-black text-xs border border-[#D4AF37]/40">
                    {proj.tierInfo.name} ({proj.tierInfo.labelMarathi})
                  </span>
                </div>

                <div className="mt-4 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] space-y-2 text-xs">
                  <div className="flex justify-between text-[#94A3B8]">
                    <span>Registered Land Boza:</span>
                    <span className="font-bold text-[#059669]">{proj.tierInfo.collateralAcreage} Acre (५० एकर पूल)</span>
                  </div>
                  <div className="flex justify-between text-[#94A3B8]">
                    <span>२X शेतजमीन तारण मूल्य:</span>
                    <span className="font-bold text-[#38BDF8]">{formatLakhs(proj.tierInfo.collateralValue)} (२X कव्हर)</span>
                  </div>
                  <div className="flex justify-between text-[#94A3B8]">
                    <span>Base Annual Profit Share:</span>
                    <span className="font-bold text-[#D4AF37]">{(proj.tierInfo.totalBaseReturnRate * 100).toFixed(0)}% p.a.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Proposal Generation Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-[#12151D] to-[#090A0D] border border-[#38BDF8]/40 shadow-xl">
              <h4 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <span></span>
                <span>Download Formal Proposal</span>
              </h4>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                Generate an official PDF prospectus personalized with your proposed capital allocation.
              </p>
              <button
                type="button"
                onClick={() => setShowProposalModal(true)}
                className="mt-4 w-full py-3 rounded-2xl bg-[#D4AF37] hover:bg-amber-400 text-[#090A0D] font-black text-xs shadow-lg shadow-amber-950/50 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>डाउनलोड अधिकृत गुंतवणूक प्रस्ताव</span>
              </button>
            </div>
          </div>

          {/* Right Column: Return Projections Dashboard */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Top 2 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-5 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#059669] shadow-xl transition-all">
                <span className="text-[10px] font-bold text-[#059669] uppercase tracking-wider block">
                  Quarterly RTGS Payout
                </span>
                <div className="text-xl sm:text-2xl font-black text-[#F8FAFC] mt-2 font-mono">
                  {formatRupees(proj.quarterlyPayout)}
                </div>
                <span className="text-[10px] text-[#94A3B8] block mt-1">प्रत्येक तिमाहीला १० तारखेला RTGS</span>
              </div>

              <div className="p-5 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] shadow-xl transition-all">
                <span className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider block">
                  Annual Cash Return
                </span>
                <div className="text-xl sm:text-2xl font-black text-[#38BDF8] mt-2 font-mono">
                  {formatRupees(proj.annualProfitShare)}
                </div>
                <span className="text-[10px] text-[#94A3B8] block mt-1">{(proj.tierInfo.totalBaseReturnRate * 100).toFixed(0)}% थेट नफा वितरण</span>
              </div>
            </div>

            {/* Year-by-Year Growth Table */}
            <div className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/[0.08] gap-2">
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">५ वर्षे विकास वेळापत्रक</h3>
                  <span className="text-xs text-[#94A3B8]">Compounded projection at 14.87% blended CAGR</span>
                </div>
                <span className="inline-block text-xs font-bold px-3 py-1 bg-[#059669]/20 text-[#059669] border border-[#059669]/40 rounded-full w-fit">
                  २X Collateralized (₹२० लाख/एकर)
                </span>
              </div>

              <div className="overflow-x-auto mt-4">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-[#090A0D]/80 text-[#94A3B8]">
                      <th className="py-3 px-3 font-bold">वर्ष</th>
                      <th className="py-3 px-3 font-bold">तिमाही रोख</th>
                      <th className="py-3 px-3 font-bold">एकत्रित रोख</th>
                      <th className="py-3 px-3 font-bold">तारण शेतजमीन मूल्य</th>
                      <th className="py-3 px-3 font-bold text-[#059669]">एकत्रित पोर्टफोलिओ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(255,255,255,0.08)]">
                    {proj.yearlyBreakdown.map((row) => (
                      <tr key={row.year} className={row.year === 5 ? 'bg-[#090A0D]/60 font-bold' : ''}>
                        <td className="py-3 px-3 font-bold text-[#F8FAFC]">वर्ष {row.year}</td>
                        <td className="py-3 px-3 font-mono text-[#94A3B8]">{formatRupees(proj.quarterlyPayout)} / qtr</td>
                        <td className="py-3 px-3 font-mono text-[#94A3B8]">{formatRupees(row.cumulativeCashPaid)}</td>
                        <td className="py-3 px-3 font-mono text-[#38BDF8]">{formatRupees(row.landCollateralValue)}</td>
                        <td className="py-3 px-3 font-mono font-bold text-[#059669]">
                          {formatRupees(row.cumulativeTotalValue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mathematical Notes */}
              <div className="mt-6 pt-4 border-t border-white/[0.08] text-[11px] text-[#94A3B8] space-y-1.5 leading-relaxed">
                <p>• <strong className="text-[#94A3B8]">वार्षिक नफा:</strong> दुय्यम निबंधक कार्यालयातील गहाणखतानुसार प्रत्येक तिमाहीला थेट बँकेत RTGS द्वारे जमा केला जातो.</p>
                <p>• <strong className="text-[#94A3B8]">शेतजमीन मूल्य:</strong> पश्चिम महाराष्ट्र व सातारा महामार्ग पट्ट्यातील विकासामुळे दरवर्षी ६% सुरक्षित वाढ गृहीत धरण्यात आली आहे.</p>
                <p>• <strong className="text-[#94A3B8]">पूर्व-IPO पर्याय:</strong> ७ वर्षांत पूर्ण मुद्दल पूर्व-IPO समभागांमध्ये रूपांतरित करण्याचा पर्याय.</p>
              </div>

              {/* Proceed to Application */}
              <div className="mt-8 pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-[#94A3B8]">
                  या वाटपासाठी अर्ज करण्यास तयार आहात? <strong className="text-[#F8FAFC]">{formatRupees(principal)}</strong>
                </div>
                <Link
                  href={`/invest/apply?tier=${proj.tierInfo.tier}&amount=${principal}`}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#059669] hover:bg-emerald-400 text-[#090A0D] font-black text-xs shadow-lg shadow-emerald-950/50 transition-all text-center cursor-pointer"
                >
                  डिजिटल अर्ज करा →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── PROPOSAL MODAL / PRINT VIEW ─── */}
      {showProposalModal && (
        <div className="fixed inset-0 z-50 bg-[#090A0D]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#12151D] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#38BDF8]/40 relative my-8 text-[#F8FAFC]">
            <button
              type="button"
              onClick={() => setShowProposalModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#090A0D] hover:bg-white/[0.08] text-[#94A3B8] flex items-center justify-center font-bold text-sm cursor-pointer"
            >
              ✕
            </button>

            {/* Official Proposal Letterhead */}
            <div className="border-b border-white/[0.08] pb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest block">OFFICIAL PROPOSAL</span>
                <h3 className="text-xl font-black text-[#F8FAFC]">GD GRAMSHAKTI FPC LIMITED</h3>
                <span className="text-xs text-[#94A3B8]">सातारा, महाराष्ट्र • admin@gddairy.in</span>
              </div>
              <div className="text-right text-xs">
                <span className="font-bold text-[#F8FAFC] block">दिनांक: {new Date().toLocaleDateString('mr-IN')}</span>
                <span className="text-[#38BDF8] font-semibold">Ref: GD-PROPOSAL-{(principal/100000).toFixed(0)}L</span>
              </div>
            </div>

            {/* Investor Inputs */}
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-[#94A3B8] block mb-1">नाव (Investor Name):</label>
                <input
                  type="text"
                  placeholder="उदा. श्री. राजेश पाटील"
                  value={investorName}
                  onChange={(e) => setInvestorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#94A3B8] block mb-1">मोबाईल / व्हॉट्सॲप:</label>
                <input
                  type="tel"
                  placeholder="उदा. ९८८१००००००"
                  value={investorPhone}
                  onChange={(e) => setInvestorPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            {/* Proposal Key Terms */}
            <div className="mt-4 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] text-xs space-y-2">
              <div className="flex justify-between font-bold text-[#F8FAFC]">
                <span>प्रस्तावित गुंतवणूक रक्कम:</span>
                <span className="text-base text-[#059669] font-mono">{formatRupees(principal)}</span>
              </div>
              <div className="flex justify-between text-[#94A3B8]">
                <span>सभासद श्रेणी:</span>
                <span className="font-bold text-[#F8FAFC]">{proj.tierInfo.name} ({proj.tierInfo.labelMarathi})</span>
              </div>
              <div className="flex justify-between text-[#94A3B8]">
                <span>नोंदणीकृत शेतजमीन तारण:</span>
                <span className="font-bold text-[#38BDF8]">{proj.tierInfo.collateralAcreage} Acre Land Boza (५० एकर पूल)</span>
              </div>
              <div className="flex justify-between text-[#94A3B8]">
                <span>२X तारण मूल्यांकन:</span>
                <span className="font-bold text-[#059669]">{formatLakhs(proj.tierInfo.collateralValue)} (२X कव्हर @ ₹२० लाख/एकर)</span>
              </div>
              <div className="flex justify-between text-[#94A3B8]">
                <span>तिमाही RTGS परतावा:</span>
                <span className="font-bold text-[#38BDF8]">{formatRupees(proj.quarterlyPayout)} / तिमाही</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={handlePrintProposal}
                className="px-4 py-2 rounded-xl bg-[#090A0D] hover:bg-white/[0.08] text-[#94A3B8] font-bold text-xs cursor-pointer flex items-center gap-1.5"
              >
                <span> प्रिंट / PDF जतन करा</span>
              </button>
              <Link
                href={`/invest/apply?tier=${proj.tierInfo.tier}&amount=${principal}&name=${encodeURIComponent(investorName)}&phone=${encodeURIComponent(investorPhone)}`}
                className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-emerald-400 text-[#090A0D] font-black text-xs shadow-md"
              >
                डिजिटल KYC अर्जाकडे चला →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock currentPath="/invest/calculator" />
    </div>
  );
}
