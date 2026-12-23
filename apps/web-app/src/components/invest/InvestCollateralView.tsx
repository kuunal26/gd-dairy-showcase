'use client';

import React from 'react';
import Link from 'next/link';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { COLLATERAL_LAYERS } from './investData';

export default function InvestCollateralView() {
  const mortgageSteps = [
    {
      step: '01',
      title: 'Digital KYC & Allocation Form',
      sub: 'अर्ज व कागदपत्रे पडताळणी',
      actor: 'Investor & GD Office',
      desc: 'Investor submits PAN, Aadhaar, bank details, and nominee declaration through the digital portal or in person at Powai Naka Satara office.',
    },
    {
      step: '02',
      title: '30-Year Title Search & NEC',
      sub: '३० वर्षांचा सर्च रिपोर्ट व निर्वेध दाखला',
      actor: 'Satara District Court Advocate',
      desc: 'Independent legal counsel issues a certified 30-year non-encumbrance report confirming 100% clear freehold title on the allocated survey parcel.',
    },
    {
      step: '03',
      title: 'Registered Mortgage Deed Drafting',
      sub: 'गहाणखत मसुदा तयार करणे',
      actor: 'Legal Counsel',
      desc: 'Deed of Simple Mortgage prepared under Maharashtra Stamp Act Article 40(b) specifying 200% collateral value, 90-day cure period, and zero management interference.',
    },
    {
      step: '04',
      title: 'Biometric Registration at Satara',
      sub: 'दुय्यम निबंधक कार्यालय बायोमेट्रिक नोंदणी',
      actor: 'Sub-Registrar Office, Satara',
      desc: 'Both parties execute the mortgage deed before the Sub-Registrar of Satara. Official registration receipt and digital stamp receipt generated.',
    },
    {
      step: '05',
      title: 'Mutation Order (फेरफार नोंद)',
      sub: 'तलाठी कार्यालय फेरफार नोंद आदेश',
      actor: 'Revenue Talathi (Satara)',
      desc: 'Sub-Registrar transmits statutory Notice under Section 154 of Maharashtra Land Revenue Code to the Village Talathi for formal mutation entry.',
    },
    {
      step: '06',
      title: 'Certified 7/12 Extract Delivery',
      sub: 'बोजा नोंदीसह अधिकृत ७/१२ उतारा',
      actor: 'Mahabhulekh / DigiLocker',
      desc: 'Investor receives government-certified Village Form VII/XII extract displaying their name and secured principal permanently in the "Other Rights" (इतर अधिकार) column.',
    },
  ];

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
            <span className="text-[#38BDF8] font-bold">२X तारण कायदेशीर सुरक्षा</span>
          </div>

          <Link
            href="/invest/calculator"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37] hover:text-amber-300 transition-colors"
          >
            <span>पुढील विभाग: परतावा कॅल्क्युलेटर</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* ─── 4DX HERO SECTION (SPACIOUS & CINEMATIC) ─── */}
      <section className="py-20 sm:py-28 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669] text-xs font-bold shadow-lg shadow-emerald-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>4DX DISPUTE-PROOF LEGAL FRAMEWORK</span>
            <span>•</span>
            <span className="text-[#D4AF37]">१००% सुरक्षित कायदेशीर चौकट</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            ७/१२ नोंदणीकृत गहाणखत व ३-स्तरीय तारण कवच
            <span className="block text-xl sm:text-2xl md:text-3xl font-medium text-[#94A3B8] mt-2 font-mono">
              7/12 Land Mortgage &amp; 3-Layer Investor Security
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] max-w-3xl mx-auto leading-relaxed">
            गुंतवणूक प्रक्रिया पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत साधे गहाणखत (Registered Simple Mortgage) व गाव नमुना ७/१२ वर अधिकृत बोजा नोंद करून गुंतवणूकदाराच्या मुद्दलीला २X कायदेशीर संरक्षण दिले जाते.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-[#94A3B8]">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669]">
              <span className="text-[#D4AF37]">✓</span> २X तारण सुरक्षा (५० एकर @ ₹२० लाख/एकर = ₹१० कोटी)
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#12151D] border border-[#38BDF8]/40 text-[#38BDF8]">
              <span className="text-[#D4AF37]">✓</span> पुढील १२० दिवसांत नोंदणीकृत गहाणखत
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#12151D] border border-[#D4AF37]/40 text-[#D4AF37]">
              <span className="text-[#059669]">✓</span> ९० दिवसांची डिफॉल्ट पूर्तता नोटीस
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#12151D] border border-white/[0.08] text-[#94A3B8]">
              <span className="text-[#38BDF8]">✓</span> ३० वर्षांचा निर्वेध सर्च रिपोर्ट (NEC)
            </span>
          </div>

          {/* Legal Notice */}
          <div className="mt-6 p-4 rounded-2xl bg-[#12151D]/90 border border-[#D4AF37]/50 max-w-4xl mx-auto text-xs text-[#94A3B8] text-left leading-relaxed shadow-xl">
            <strong className="text-[#D4AF37] block mb-1 font-bold">तारण व मालमत्ता स्पष्टता (Legal Notice):</strong>
            कराड–चिपळूण महामार्गावरील ५ एकर निसराळे फाटा जागा (मूल्यांकन ₹५ कोटी) ही आगामी व्हिलेज HTC बायोकोल प्रकल्पाची असून ती कंपनीची व्यावसायिक मालमत्ता आहे (Collateral नाही). गुंतवणूकदारांचे २X कायदेशीर तारण हे केवळ ५० एकर सुपीक शेतजमीन पूल (मूल्यांकन ₹२० लाख/एकर = ₹१० कोटी) आहे, ज्याचे दस्तऐवज पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदवून दिले जातात.
          </div>
        </div>
      </section>

      {/* ─── 1. THE 3-LAYER SECURITY HIERARCHY ─── */}
      <section className="py-12 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-bold text-[#059669] uppercase tracking-wider bg-[#059669]/20 px-3 py-1 rounded-full border border-[#059669]/40">
            Multi-Tier Protection
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-[#F8FAFC] mt-3 tracking-tight">
            Comprehensive 3-Layer Capital Defense
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-2">
            In the improbable event of operational adversity, the investor holds multiple independent legal covenants enforceable through court.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {COLLATERAL_LAYERS.map((layer) => (
            <div
              key={layer.layer}
              className="p-6 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] transition-all shadow-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#059669]/20 text-[#059669] border border-[#059669]/40 uppercase tracking-wider">
                    {layer.layer}
                  </span>
                  <span className="text-[10px] font-bold text-[#D4AF37] bg-[#D4AF37]/20 px-2.5 py-0.5 rounded-full border border-[#D4AF37]/40">
                    {layer.badge}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#F8FAFC] mt-4">{layer.title}</h3>
                <span className="text-xs font-semibold text-[#38BDF8] block mt-1">{layer.institution}</span>

                <p className="text-xs text-[#94A3B8] mt-3 leading-relaxed">{layer.description}</p>

                <div className="mt-4 p-3.5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] text-xs">
                  <span className="font-bold text-[#F8FAFC] block mb-1">Enforcement &amp; Remedy:</span>
                  <span className="text-[11px] leading-relaxed text-[#94A3B8]">{layer.remedy}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2 text-[11px] text-[#94A3B8]">
                {layer.features.map((f, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-[#059669] font-bold">✓</span>
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* ─── 2X ASSET BACKING METRICS & 15-DAY RELEASE SLA ─── */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-6 rounded-3xl bg-gradient-to-br from-[#12151D] to-[#090A0D] border border-[#059669]/50 shadow-2xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#059669] bg-[#059669]/20 px-2.5 py-0.5 rounded-full border border-[#059669]/40">
                200% Asset Coverage (२X तारण)
              </span>
              <h3 className="text-xl font-black mt-3 text-[#F8FAFC]">५० एकर शेतजमीन पूल</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                ५० एकर सुपीक शेतजमीन (मूल्यांकन ₹२० लाख/एकर = एकूण ₹१० कोटी) ही कमाल ₹५ कोटी गुंतवणूकदार पूलबद्दल २X कायदेशीर तारण म्हणून नोंदवून दिली जाते.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-white/[0.08] flex items-baseline justify-between">
              <span className="text-xs text-[#94A3B8]">प्रति ₹१० लाख गुंतवणूक:</span>
              <span className="text-sm font-black text-[#D4AF37] font-mono">१.० एकर नोंदणीकृत बोजा</span>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] shadow-xl flex flex-col justify-between transition-all">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] bg-[#38BDF8]/20 px-2.5 py-0.5 rounded-full border border-[#38BDF8]/40">
                ७/१२ गाव नमुना व फेरफार
              </span>
              <h3 className="text-xl font-black mt-3 text-[#F8FAFC]">शासकीय महसूल दस्तऐवज</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                केवळ साधी पावती नाही, तर महाराष्ट्र जमीन महसूल संहिता (MLRC) १९६६ च्या कलम १५४ अन्वये दुय्यम निबंधक सातारा कार्यालयात अधिकृत बोजा नोंद.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs font-semibold text-[#94A3B8]">
              <span>अधिकार क्षेत्र:</span>
              <span className="text-[#38BDF8] font-bold">दुय्यम निबंधक कार्यालय, सातारा</span>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[#12151D]/90 border border-[#D4AF37]/40 shadow-xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] bg-[#D4AF37]/20 px-2.5 py-0.5 rounded-full border border-[#D4AF37]/40">
                १५-दिवस मुक्ती SLA (Release)
              </span>
              <h3 className="text-xl font-black mt-3 text-[#F8FAFC]">तारण मुक्ती जलद प्रक्रिया</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                ७ वर्षांचा परतावा पूर्ण झाल्यावर अथवा गुंतवणूकदाराचे पूर्ण मुद्दल मिळाल्यावर कंपनी १५ कार्यालयीन दिवसांत गहाणमुक्ती दस्तऐवज (Deed of Release) नोंदवून ७/१२ बोजा विनामूल्य हटवते.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs font-semibold text-[#D4AF37]">
              <span>निकासी कालमर्यादा:</span>
              <span className="font-bold text-[#F8FAFC] font-mono">१५ वैधानिक दिवस</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. STEP-BY-STEP MORTGAGE REGISTRATION WORKFLOW ─── */}
      <section className="py-12 px-4 bg-[#090A0D] border-y border-[#12151D]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider bg-[#D4AF37]/20 px-3 py-1 rounded-full border border-[#D4AF37]/40">
              १२० दिवसांची कालमर्यादा (Timeline)
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#F8FAFC] mt-3 tracking-tight">
              Mortgage Registration &amp; 7/12 Boza Workflow
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-2">
              Every step is conducted strictly in accordance with the Maharashtra Land Revenue Code, 1966 and Maharashtra Stamp Act.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {mortgageSteps.map((s) => (
              <div
                key={s.step}
                className="p-5 rounded-3xl bg-[#12151D]/80 border border-white/[0.08] hover:border-[#059669] transition-all shadow-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black text-[#059669] font-mono">Step {s.step}</span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#090A0D] text-[#38BDF8] border border-white/[0.08]">
                      {s.actor}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#F8FAFC] mt-3">{s.title}</h3>
                  <span className="text-[11px] font-semibold text-[#059669] block mt-1">{s.sub}</span>
                  <p className="text-xs text-[#94A3B8] mt-2.5 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Sample 7/12 Visual Callout */}
          <div className="mt-12 p-6 rounded-3xl bg-gradient-to-r from-[#12151D] to-[#090A0D] border border-[#38BDF8]/40 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xl">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#38BDF8]/20 border border-[#38BDF8]/40 text-[#38BDF8] flex items-center justify-center text-2xl shrink-0 shadow-lg">
                
              </div>
              <div>
                <h4 className="text-base font-bold text-[#F8FAFC]">
                  Village Form 7/12 Extract Sample (सातबारा नमुना)
                </h4>
                <p className="text-xs text-[#94A3B8] mt-1 max-w-xl leading-relaxed">
                  सातारा जिल्ह्यातील माजगाव / वेचले पट्ट्यातील ५० एकर शेतजमीन गट क्रमांकावर गुंतवणूकदाराच्या नावे नोंदवले जाणारे प्रत्यक्ष शासकीय फेरफार व इतर अधिकार बोजा नमुना तपासा.
                </p>
              </div>
            </div>
            <Link
              href="/invest/documents"
              className="px-5 py-3 rounded-2xl bg-[#38BDF8] hover:bg-cyan-400 text-[#090A0D] font-black text-xs shrink-0 shadow-lg shadow-cyan-950/50 transition-all cursor-pointer"
            >
              दालनात ७/१२ मसुदा तपासा →
            </Link>
          </div>
        </div>
      </section>

      {/* ─── 3. PROTECTIVE BALANCE CLAUSES (GD DAIRY SAFEGUARDS) ─── */}
      <section className="py-12 px-4 max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <span className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider bg-[#12151D] px-3.5 py-1 rounded-full border border-white/[0.08]">
            Governance &amp; Safeguards
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#F8FAFC] mt-3 tracking-tight">
            Mutual Legal Safeguards &amp; Operational Independence
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Establishing the legal boundary between secured capital protection and agricultural operations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="p-6 rounded-3xl bg-[#12151D]/90 border border-[#059669]/40 shadow-xl">
            <div className="flex items-center gap-2 text-[#059669] font-bold mb-3">
              <span className="text-base"></span>
              <span className="text-sm">Investor Capital Protection Clauses</span>
            </div>
            <ul className="space-y-2.5 text-[#94A3B8]">
              <li className="flex items-start gap-2">
                <span className="text-[#059669] font-bold">✓</span>
                <span>Mortgage deed is registered in Sub-Registrar Office, Satara within 120 days of investment.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#059669] font-bold">✓</span>
                <span>Pre-agreed 90-day cure period for default remediation under Satara jurisdiction.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#059669] font-bold">✓</span>
                <span>Dedicated Escrow mechanism for quarterly RTGS profit distribution.</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-[#12151D]/90 border border-[#D4AF37]/40 shadow-xl">
            <div className="flex items-center gap-2 text-[#D4AF37] font-bold mb-3">
              <span className="text-base"></span>
              <span className="text-sm">Operational Independence Clauses (GD Dairy)</span>
            </div>
            <ul className="space-y-2.5 text-[#94A3B8]">
              <li className="flex items-start gap-2">
                <span className="text-[#D4AF37] font-bold">✓</span>
                <span>Mortgagee status provides debt security and does not confer day-to-day farm management interference.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#D4AF37] font-bold">✓</span>
                <span>Strict lock-in tenure with pre-scheduled liquidity options under FPC bye-laws.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#D4AF37] font-bold">✓</span>
                <span>Farming, cropping, and biocoal dispatch decisions remain solely with GD Dairy professional agronomists.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-12 text-center flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/invest/calculator"
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-[#D4AF37] text-[#090A0D] font-black text-xs shadow-lg shadow-amber-950/50 transition-all cursor-pointer"
          >
            Calculate Your Secured Return →
          </Link>
          <Link
            href="/invest/apply"
            className="px-6 py-3.5 rounded-2xl bg-[#059669] hover:bg-emerald-400 text-[#090A0D] font-black text-xs shadow-lg shadow-emerald-950/50 transition-all cursor-pointer"
          >
            Start Digital Application Form →
          </Link>
        </div>
      </section>

      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock currentPath="/invest/collateral" />
    </div>
  );
}
