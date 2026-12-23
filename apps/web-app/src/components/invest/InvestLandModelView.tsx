'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { LAND_MODEL_SPECS } from './investData';

export default function InvestLandModelView() {
  const [activeZone, setActiveZone] = useState<'napier' | 'bamboo' | 'rotation'>('napier');

  const selectedZone =
    LAND_MODEL_SPECS.zones.find((z) => z.id === activeZone) || LAND_MODEL_SPECS.zones[0];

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
            <span className="text-[#38BDF8] font-bold">५० एकर कच्चा माल मॉडेल</span>
          </div>

          <Link
            href="/invest/collateral"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37] hover:text-amber-300 transition-colors"
          >
            <span>पुढील विभाग: २X तारण सुरक्षा</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* ─── 4DX HERO SECTION (SPACIOUS & CINEMATIC) ─── */}
      <section className="py-20 sm:py-28 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669] text-xs font-bold shadow-lg shadow-emerald-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>४DX AGRO-TECH &amp; CLEAN ENERGY</span>
            <span>•</span>
            <span className="text-[#D4AF37]">५० एकर स्वयंपूर्ण कृषी पाया</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            ५० एकर स्वयंपूर्ण कृषी पाया आणि फिडस्टॉक इंजिन
            <span className="block text-xl sm:text-2xl md:text-3xl font-medium text-[#94A3B8] mt-2 font-mono">
              50-Acre Captive Agro Model &amp; Feedstock Engine
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] max-w-3xl mx-auto leading-relaxed">
            कच्च्या मालाच्या बाहेरील दरातील चढ-उतारांपासून १००% संरक्षण. स्वतःच्या ५० एकर शेतीतून २०० गाईंसाठी हिरवा चारा आणि ४० टन HTC बायोकोल प्लांटसाठी बांबूचे उत्पादन करून कंपनी चालू ऑपरेटिंग खर्चात ४०% बचत साध्य करते.
          </p>

          {/* Quick 4DX Glowing Metrics Strip */}
          <div className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-3.5 text-left">
            <div className="p-4 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#059669] transition-all shadow-xl">
              <span className="text-[10px] text-[#059669] font-bold uppercase tracking-wider block">
                २X तारण सुरक्षा क्षेत्र
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#F8FAFC] mt-1 font-mono">
                ५० एकर
              </div>
              <span className="text-[11px] text-[#94A3B8] block mt-0.5">मु. पो. माजगाव व सातारा पट्टा</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] transition-all shadow-xl">
              <span className="text-[10px] text-[#38BDF8] font-bold uppercase tracking-wider block">
                तारण मूल्यांकन क्षमता
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#38BDF8] mt-1 font-mono">
                ₹१० कोटी
              </div>
              <span className="text-[11px] text-[#94A3B8] block mt-0.5">₹२० लाख/एकर (२X सुरक्षा पूल)</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#D4AF37] transition-all shadow-xl">
              <span className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider block">
                वार्षिक अंतर्गत बचत
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#D4AF37] mt-1 font-mono">
                ₹८४.२५ लाख
              </div>
              <span className="text-[11px] text-[#94A3B8] block mt-0.5">७ वर्षांत ₹५.९० कोटी एकूण बचत</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#059669] transition-all shadow-xl">
              <span className="text-[10px] text-[#059669] font-bold uppercase tracking-wider block">
                पाणी व सिंचन हमी
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#F8FAFC] mt-1 font-mono">
                १००% ठिबक
              </div>
              <span className="text-[11px] text-[#94A3B8] block mt-0.5">बारमाही कालवा व विहीर जोडणी</span>
            </div>
          </div>

          {/* Critical Legal Notice Card (Nisrale is HTC Project Site, NOT Collateral) */}
          <div className="p-5 rounded-2xl bg-[#12151D] border-2 border-[#D4AF37] text-xs sm:text-sm text-[#F8FAFC] text-left leading-relaxed shadow-xl space-y-1.5">
            <div className="flex items-center gap-2 font-black text-[#D4AF37]">
              <span></span>
              <span>कायदेशीर व मालमत्ता स्पष्टता (Mandatory Legal Notice):</span>
            </div>
            <p className="text-[#94A3B8]">
              कराड–चिपळूण हायवे निसराळे फाटा येथील ५ एकर रोडफ्रंट जागा (बाजार मूल्यांकन ₹५ कोटी) ही आगामी व्हिलेज HTC बायोकोल प्रकल्पाची औद्योगिक जागा असून ती कंपनीची व्यावसायिक मालमत्ता आहे (तारण नाही). गुंतवणूकदारांचे २X अधिकृत कायदेशीर तारण हे केवळ <strong className="text-[#F8FAFC] font-bold">५० एकर सुपीक शेतजमीन पूल (मूल्यांकन ₹२० लाख/एकर = ₹१० कोटी)</strong> व माजगाव येथील ५ एकर शेती जमीन आहे, ज्याचे अधिकृत गहाणखत गुंतवणूक पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदवून दिले जाते.
            </p>
          </div>
        </div>
      </section>

      {/* ─── 2. INTERACTIVE ZONE SELECTION (NAPIER, BAMBOO, ROTATION) ─── */}
      <section className="py-8 px-4 max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {LAND_MODEL_SPECS.zones.map((zone) => (
            <button
              key={zone.id}
              type="button"
              onClick={() => setActiveZone(zone.id as any)}
              className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
                activeZone === zone.id
                  ? 'bg-white text-[#090A0D] text-[#090A0D] shadow-lg shadow-cyan-950/60 scale-105'
                  : 'bg-[#12151D] hover:bg-white/[0.08] text-[#94A3B8] border border-white/[0.08]'
              }`}
            >
              <span className="text-base">{zone.id.toUpperCase()}</span>
              <span>{zone.name} ({zone.acres} एकर)</span>
            </button>
          ))}
        </div>

        {/* Selected Zone Deep Dive Card */}
        <div className="bg-[#12151D] rounded-3xl border border-white/[0.08] p-6 sm:p-10 shadow-2xl space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/[0.08]">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#059669]/20 border border-[#059669]/40 text-[#059669]">
                  {selectedZone.acres} एकर क्षेत्र वाटप
                </span>
                <span className="text-xs text-[#94A3B8] font-medium">{selectedZone.marathiName}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#F8FAFC] mt-2.5">
                {selectedZone.name}
              </h2>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-2 max-w-2xl leading-relaxed">
                {selectedZone.description}
              </p>
            </div>

            {/* Economic Impact Badge */}
            <div className="p-5 rounded-2xl bg-[#090A0D] border border-[#059669]/40 shrink-0 text-left lg:text-right shadow-xl">
              <span className="text-[11px] font-bold text-[#059669] uppercase block tracking-wider">
                वार्षिक थेट आर्थिक मूल्य
              </span>
              <div className="text-3xl sm:text-4xl font-black text-[#059669] mt-1 font-mono">
                ₹{(selectedZone.totalEconomicValue / 100000).toFixed(2)} लाख
              </div>
              <span className="text-[10px] text-[#94A3B8] block mt-0.5">प्रति वर्ष थेट अंतर्गत बचत व उत्पन्न</span>
            </div>
          </div>

          {/* High-Resolution Zone Photography */}
          <div className="relative aspect-[21/9] sm:aspect-[24/9] rounded-2xl overflow-hidden border border-white/[0.08] shadow-xl">
            <img
              src={
                activeZone === 'napier'
                  ? '/images/showcase/super_napier_farm.jpg'
                  : activeZone === 'bamboo'
                  ? '/images/showcase/bamboo_plantation_balcooa.jpg'
                  : '/images/projects/p7_land_bamboo.jpg'
              }
              alt={selectedZone.name}
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-transparent to-transparent flex items-end p-6">
              <div className="text-xs text-[#F8FAFC] font-medium flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#059669]" />
                <span>
                  {activeZone === 'napier'
                    ? '२५ एकर सुपर नेपियर गवत — बारमाही उच्च प्रथिनयुक्त हिरवा चारा'
                    : activeZone === 'bamboo'
                    ? '१५ एकर बाल्कुआ बांबू लागवड — ४० TPD बायोकोल प्रकल्पासाठी अखंड कच्चा माल'
                    : '१० एकर मका, कडवळ व रोटेशनल पीक पट्टा'}
                </span>
              </div>
            </div>
          </div>

          {/* Granular Breakdown Columns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
              <span className="text-xs font-bold text-[#38BDF8] uppercase block">१. कृषी उत्पादन क्षमता</span>
              <div className="text-base sm:text-lg font-bold text-[#F8FAFC] mt-1.5">{selectedZone.yieldAnnual}</div>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                उच्च प्रतीच्या संकरित वाणांची लागवड; दर ४५ दिवसांनी आवर्ती कापणी चक्र.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
              <span className="text-xs font-bold text-[#059669] uppercase block">२. अंतर्गत उत्पादन खर्च फायदा</span>
              <div className="text-base sm:text-lg font-bold text-[#059669] mt-1.5">
                {'internalCost' in selectedZone && selectedZone.internalCost
                  ? `${selectedZone.internalCost} विरूद्ध ${(selectedZone as any).marketCost} (बाजारभाव)`
                  : '४० टन HTC फीडस्टॉक'}
              </div>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                मध्यस्थ व दलालांशिवाय थेट शेतातून गोठ्यात व प्लांटमध्ये कच्चा माल पुरवठा.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
              <span className="text-xs font-bold text-[#D4AF37] uppercase block">३. महसूल व थेट बचत</span>
              <div className="text-base sm:text-lg font-bold text-[#D4AF37] mt-1.5">
                {'annualFeedSavings' in selectedZone && selectedZone.annualFeedSavings
                  ? `₹${((selectedZone.annualFeedSavings as number) / 100000).toFixed(0)} लाख चारा बचत`
                  : 'biocoalAnnualRevenue' in selectedZone && (selectedZone as any).biocoalAnnualRevenue
                  ? `₹${(((selectedZone as any).biocoalAnnualRevenue as number) / 100000).toFixed(0)} लाख बायोकोल महसूल`
                  : '₹३० लाख सायलेज मूल्य'}
              </div>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                अतिरिक्त सायलेज विक्री आणि औद्योगिक बॉयलरना उच्च उष्मांकाचा ग्रीन कोळसा विक्री.
              </p>
            </div>
          </div>

          {/* Technical Highlights */}
          <div className="pt-6 border-t border-white/[0.08] space-y-4">
            <h4 className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider">
              मुख्य तांत्रिक व व्यावसायिक फायदे (Key Agronomic Advantages):
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {selectedZone.highlights.map((h, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-[#090A0D]/60 border border-white/[0.08] text-xs text-[#94A3B8] flex items-start gap-2.5"
                >
                  <span className="text-[#059669] font-bold shrink-0">✓</span>
                  <span className="leading-relaxed">{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── 3. COMPARATIVE SPREAD: CAPTIVE 50-ACRE VS OPEN MARKET ─── */}
        <div className="bg-[#12151D] rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <span className="text-xs font-bold text-[#059669] uppercase tracking-wider block">
              पारदर्शक आर्थिक तुलना
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-[#F8FAFC] mt-1">
              पारंपारिक डेअरी (बाजार खरेदी) विरूद्ध जीडी डेअरी (५० एकर स्वतःची शेती)
            </h3>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              दुष्काळात किंवा किमती वाढल्या तरीही जीडी डेअरीचा नफा व रोख प्रवाह का स्थिर राहतो याचे वैज्ञानिक कारण.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#090A0D] text-[#94A3B8]">
                  <th className="py-3 px-4 font-bold">घटक / पॅरामीटर</th>
                  <th className="py-3 px-4 font-bold text-rose-400">पारंपारिक डेअरी (बाजार खरेदी)</th>
                  <th className="py-3 px-4 font-bold text-[#059669]">जीडी डेअरी (५० एकर स्वयंपूर्ण)</th>
                  <th className="py-3 px-4 font-bold text-[#D4AF37]">गुंतवणूकदारांचा फायदा</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(255,255,255,0.08)]">
                <tr className="hover:bg-[#090A0D]/50 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-[#F8FAFC]">हिरवा चारा खरेदी दर</td>
                  <td className="py-3.5 px-4 text-rose-300 font-mono">₹२,५०० ते ₹३,००० / टन</td>
                  <td className="py-3.5 px-4 text-[#059669] font-mono font-bold">₹१,२०० / टन (स्वतःची शेती)</td>
                  <td className="py-3.5 px-4 text-[#94A3B8]">५२% थेट चारा खर्च बचत</td>
                </tr>
                <tr className="hover:bg-[#090A0D]/50 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-[#F8FAFC]">HTC बायोकोल फीडस्टॉक</td>
                  <td className="py-3.5 px-4 text-rose-300">बाहेरील कचऱ्याच्या उपलब्धतेवर अवलंबून</td>
                  <td className="py-3.5 px-4 text-[#059669] font-bold">१५ एकर बांबू (३७५ टन हमखास)</td>
                  <td className="py-3.5 px-4 text-[#94A3B8]">३० वर्षे अविरत कच्चा माल</td>
                </tr>
                <tr className="hover:bg-[#090A0D]/50 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-[#F8FAFC]">दूध उत्पादन क्षमता</td>
                  <td className="py-3.5 px-4 text-rose-300">१२ ते १४ लिटर / गाय / दिवस</td>
                  <td className="py-3.5 px-4 text-[#059669] font-bold">१७ लिटर / गाय (सुपर नेपियरमुळे)</td>
                  <td className="py-3.5 px-4 text-[#94A3B8]">२१% अधिक दैनंदिन दूध महसूल</td>
                </tr>
                <tr className="hover:bg-[#090A0D]/50 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-[#F8FAFC]">तारण सुरक्षा (Collateral)</td>
                  <td className="py-3.5 px-4 text-rose-300">शून्य तारण किंवा केवळ मशिनरी</td>
                  <td className="py-3.5 px-4 text-[#059669] font-bold">५० एकर शेतजमीन (२X गहाणखत)</td>
                  <td className="py-3.5 px-4 text-[#D4AF37] font-bold">१००% मुद्दल सुरक्षित (७/१२ बोजा)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ─── ACTION BANNER & TELEPORT BUTTONS ─── */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#12151D] to-[#090A0D] border border-[#38BDF8]/40 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xl">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-base sm:text-lg font-bold text-[#F8FAFC]">
              पुढील विभाग: ३-पदरी सुरक्षा व ७/१२ नोंदणीकृत गहाणखत प्रक्रिया
            </h4>
            <p className="text-xs text-[#94A3B8]">
              १२० दिवसांत दुय्यम निबंधक कार्यालयात गहाणखत नोंदणी कशी होते ते सविस्तर पहा.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/invest/collateral"
              className="px-5 py-3 rounded-xl bg-white text-[#090A0D] text-[#090A0D] font-black text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 transition-all flex items-center gap-1.5"
            >
              <span>तारण सुरक्षा पहा</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock currentPath="/invest/land" />
    </div>
  );
}
