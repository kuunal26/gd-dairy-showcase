'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { PortalLang } from './investorTranslations';

const LANG_OPTIONS: { code: PortalLang; label: string }[] = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
];

export default function InvestGovernanceView() {
  const [lang, setLang] = useState<PortalLang>('mr');

  const content = {
    mr: {
      badge: 'संस्थात्मक सुशासन व वैधानिक चौकट',
      title: 'कॉर्पोरेट गव्हर्नन्स, एफपीसी रचना व सातारा मुख्यालय',
      subtitle: 'Corporate Governance, Statutory Oversight & Satara Headquarters',
      desc: 'जीडी ग्रामशक्ती फार्मर प्रोड्युसर कंपनी लि. ही भारतीय कंपनी कायद्यांतर्गत नोंदणीकृत शेतकरी उत्पादक संस्था आहे. ४० खेड्यांतील २,०००+ शेतकरी सभासद, व्यावसायिक संचालक मंडळ आणि सातारा येथील ४,००० चौरस फूट स्वतःचे कॉर्पोरेट मुख्यालय यांच्या बळावर कंपनीचे व्यवस्थापन चालते.',
      facts: [
        { label: 'कायदेशीर स्वरूप', value: 'Farmer Producer Company (FPC)', sub: 'कंपनी कायदा, २०१३ अंतर्गत समाविष्ट' },
        { label: 'शेतकरी सभासद पाया', value: '२,०००+ शेतकरी भागधारक', sub: 'सातारा जिल्ह्यातील ४० गावे' },
        { label: 'कॉर्पोरेट मुख्यालय', value: '४,००० चौ. फूट (लेव्हल १ व २)', sub: 'अमृतधरा अपार्टमेंट, पोवई नाका, सातारा' },
        { label: 'तारण नोंदणी अधिकारक्षेत्र', value: 'दुय्यम निबंधक कार्यालय, सातारा', sub: '१२० दिवसांत ७/१२ बोजा नोंद' },
      ],
      officeHeading: 'सातारा कॉर्पोरेट मुख्यालय — अमृतधरा अपार्टमेंट, पोवई नाका',
      officeDesc: 'सातारा शहराच्या मध्यवर्ती पोवई नाका भागात स्थित ४,००० चौरस फुटांचे कॉर्पोरेट मुख्यालय हे प्रशासन, शेतकरी समन्वय आणि गुंतवणूकदार बैठकींचे केंद्र आहे.',
      officeFacilities: [
        { title: 'एक्झिक्युटिव्ह इन्व्हेस्टर लाउंज', desc: 'संस्थात्मक गुंतवणूकदार व बँक प्रतिनिधींसाठी खाजगी बैठक कक्ष आणि थेट प्रकल्प डॅशबोर्ड स्क्रीन.' },
        { title: 'कायदेशीर दस्तऐवज तपासणी कक्ष', desc: '७/१२ उतारे, गहाणखतांचे मूळ मसुदे आणि सर्च रिपोर्ट्स प्रत्यक्ष पडताळण्यासाठी समर्पित कक्ष.' },
        { title: 'शेतकरी समन्वय व प्रशिक्षण केंद्र', desc: '४० खेड्यांतील शेतकरी प्रतिनिधींसाठी डिजिटल पेमेंट ट्रॅकिंग आणि आधुनिक चारा व्यवस्थापन मार्गदर्शन.' },
        { title: 'प्रकल्प नियंत्रण कक्ष (Control Room)', desc: '२०० गाईंचा गोठा, दूध संकलन केंद्रे आणि व्हिलेज HTC प्रकल्पाचे थेट रिअल-टाइम आयओटी मॉनिटरिंग.' },
      ],
      governancePillarsHeading: 'चार प्रमुख वैधानिक सुशासन तत्त्वे',
      governancePillars: [
        {
          num: '01',
          title: 'शेतकरी-केंद्रित लोकशाही रचना',
          desc: 'कंपनीची मालकी प्राथमिक शेतकरी भागधारकांकडे आहे. नफ्यातील थेट वाटा दूध उत्पादक शेतकऱ्यांना उच्च दर व लाभांशाच्या रूपात मिळतो, ज्यामुळे कच्चा माल पुरवठा कधीही खंडित होत नाही.',
        },
        {
          num: '02',
          title: 'स्वतंत्र वैधानिक लेखापरीक्षण',
          desc: 'प्रत्येक आर्थिक वर्षाचे ताळेबंद स्वतंत्र चार्टर्ड अकाउंटंट्स फर्मकडून ऑडिट केले जातात. तिमाही वित्तीय अहवाल कंपनीच्या पोर्टलवर प्रसिद्ध केले जातात.',
        },
        {
          num: '03',
          title: '२X नोंदणीकृत कायदेशीर तारण हमी',
          desc: 'गुंतवणूकदारांची रक्कम सुरक्षित ठेवण्यासाठी ५० एकर सुपीक शेतजमिनीवर दुय्यम निबंधक कार्यालयात अधिकृत साधे गहाणखत (Simple Mortgage) नोंदवून ७/१२ वर बोजा चढवला जातो.',
        },
        {
          num: '04',
          title: '९० दिवसांची डिफॉल्ट पूर्तता नोटीस व लवाद',
          desc: 'कोणताही परतावा किंवा मुद्दल विलंब झाल्यास ९० दिवसांची कायदेशीर पूर्तता नोटीस आणि सातारा जिल्हा न्यायालयाच्या कार्यक्षेत्रात लवाद प्रक्रिया कायद्याने मान्य आहे.',
        },
      ],
      ctaTitle: 'मुख्यालयाला भेट देऊन थेट चर्चा करू इच्छिता?',
      ctaSub: 'सोमवार ते शनिवार, सकाळी १०:०० ते संध्याकाळी ७:०० वाजेपर्यंत बैठक निश्चित करा.',
      ctaBtn: 'मुख्यालय भेट निश्चित करा (admin@gddairy.in) →',
    },
    hi: {
      badge: 'संस्थागत सुशासन एवं कानूनी ढांचा',
      title: 'कॉर्पोरेट गवर्नेंस, एफपीसी संरचना एवं सातारा मुख्यालय',
      subtitle: 'Corporate Governance, Statutory Oversight & Satara Headquarters',
      desc: 'जीडी ग्रामशक्ती फार्मर प्रोड्यूसर कंपनी लि. भारतीय कंपनी अधिनियम के तहत पंजीकृत संस्था है। २,०००+ किसान शेयरधारक और सातारा स्थित ४,००० वर्ग फुट कॉर्पोरेट मुख्यालय कंपनी का मुख्य आधार हैं।',
      facts: [
        { label: 'कानूनी स्वरूप', value: 'Farmer Producer Company (FPC)', sub: 'कंपनी अधिनियम, २०१३ के अंतर्गत पंजीकृत' },
        { label: 'किसान शेयरधारक', value: '२,०००+ सदस्य किसान', sub: 'सातारा जिले के ४० गांव' },
        { label: 'कॉर्पोरेट मुख्यालय', value: '४,००० वर्ग फुट (लेवल १ व २)', sub: 'अमृतधरा अपार्टमेंट, पोवई नाका, सातारा' },
        { label: 'तारण पंजीकरण अधिकार', value: 'सब-रजिस्ट्रार कार्यालय, सातारा', sub: '१२० दिनों में ७/१२ बोझा दर्ज' },
      ],
      officeHeading: 'सातारा कॉर्पोरेट मुख्यालय — अमृतधरा अपार्टमेंट, पोवई नाका',
      officeDesc: 'सातारा शहर के मध्य स्थित ४,००० वर्ग फुट का कॉर्पोरेट मुख्यालय प्रशासन और निवेशक बैठकों का केंद्र है।',
      officeFacilities: [
        { title: 'एग्जीक्यूटिव इन्वेस्टर लाउंज', desc: 'संस्थागत निवेशकों और वित्तीय सलाहकारों के लिए निजी बैठक कक्ष।' },
        { title: 'कानूनी दस्तावेज समीक्षा कक्ष', desc: '७/१२ उद्धरण, बंधकनामा और टाइटल सर्च रिपोर्ट की भौतिक जांच।' },
        { title: 'किसान समन्वय केंद्र', desc: '४० गांवों के किसानों के लिए डिजिटल भुगतान एवं चारा प्रबंधन।' },
        { title: 'परियोजना नियंत्रण कक्ष', desc: 'डेयरी फार्म और बायोकोल संयंत्र की लाइव आईओटी मॉनिटरिंग।' },
      ],
      governancePillarsHeading: 'चार प्रमुख सुशासन सिद्धांत',
      governancePillars: [
        {
          num: '01',
          title: 'किसान-केंद्रित लोकतांत्रिक ढांचा',
          desc: 'कंपनी की प्राथमिक हिस्सेदारी किसानों के पास है। दूध उत्पादक किसानों को उच्च दर और लाभांश सीधे बैंक में दिए जाते हैं।',
        },
        {
          num: '02',
          title: 'स्वतंत्र वैधानिक ऑडिट',
          desc: 'वार्षिक खातों का चार्टर्ड अकाउंटेंट द्वारा ऑडिट कराया जाता है और पारदर्शिता सुनिश्चित की जाती है।',
        },
        {
          num: '03',
          title: '२X पंजीकृत कानूनी तारण गारंटी',
          desc: 'निवेशकों की पूंजी सुरक्षित रखने हेतु ५० एकड़ जमीन पर सब-रजिस्ट्रार कार्यालय में बंधकनामा दर्ज होता है।',
        },
        {
          num: '04',
          title: '९० दिन डिफॉल्ट समाधान एवं मध्यस्थता',
          desc: '९० दिनों का वैधानिक नोटिस और सातारा न्यायालय क्षेत्राधिकार के तहत सुरक्षित प्रक्रिया।',
        },
      ],
      ctaTitle: 'मुख्यालय का दौरा कर प्रत्यक्ष समीक्षा करना चाहते हैं?',
      ctaSub: 'सोमवार से शनिवार (१०:०० AM – ७:०० PM) बैठक बुक करें।',
      ctaBtn: 'बैठक बुक करें (admin@gddairy.in) →',
    },
    en: {
      badge: 'Corporate Governance & Fiduciary Architecture',
      title: 'Corporate Governance, FPC Structure & Satara Headquarters',
      subtitle: 'Statutory Compliance, Dual-Tier Oversight & Corporate HQ',
      desc: 'GD Gramshakti Farmer Producer Company Ltd. is incorporated under the Indian Companies Act, 2013 as a farmer-owned enterprise. Backed by 2,000+ smallholder shareholders across 40 villages, an experienced board, and a dedicated 4,000 sq. ft. corporate office in Satara.',
      facts: [
        { label: 'Statutory Constitution', value: 'Farmer Producer Company (FPC)', sub: 'Incorporated under Companies Act, 2013' },
        { label: 'Farmer Shareholder Base', value: '2,000+ Rural Shareholders', sub: 'Across 40 Satara village clusters' },
        { label: 'Corporate Headquarters', value: '4,000 sq. ft. (Level 1 & 2)', sub: 'Amrutdhara Apartment, Powai Naka, Satara' },
        { label: 'Registration Jurisdiction', value: 'Sub-Registrar Office, Satara', sub: '120-Day 7/12 mortgage completion' },
      ],
      officeHeading: 'Satara Corporate Headquarters — Amrutdhara Apartment, Powai Naka',
      officeDesc: 'Located at the primary civic nexus of Powai Naka in Satara, our 4,000 sq. ft. corporate facility houses executive management, investor documentation rooms, and the regional farmer coordination center.',
      officeFacilities: [
        { title: 'Executive Investor Lounge', desc: 'Dedicated institutional briefing suite equipped with real-time operational feeds and project analytics.' },
        { title: 'Statutory Document Vault Room', desc: 'Secure archive holding registered mortgage deeds, 30-year Non-Encumbrance Certificates, and 7/12 revenue ledgers.' },
        { title: 'Farmer Member Coordination Center', desc: 'Operational hub managing daily digital RTGS milk payments, veterinary logistics, and Napier seed distribution.' },
        { title: 'Central SCADA & IoT Command Hub', desc: 'Real-time telemetry monitoring milk chilling volumes, HTC pressure chambers, and cold storage thermal integrity.' },
      ],
      governancePillarsHeading: '4 Pillars of Institutional Governance',
      governancePillars: [
        {
          num: '01',
          title: 'Democratic Farmer Producer Ownership',
          desc: 'Unlike traditional agribusiness corporations, the farmer members who produce raw milk and biomass are equity stakeholders. This eliminates supply chain default risks and ensures raw material security.',
        },
        {
          num: '02',
          title: 'Certified Independent Statutory Audits',
          desc: 'Financial statements are audited annually by certified independent Chartered Accountants in full compliance with Indian Accounting Standards and Ministry of Corporate Affairs regulations.',
        },
        {
          num: '03',
          title: '2X Registered Simple Mortgage Security',
          desc: 'Investor capital is legally collateralized through a 2X charge on the 50-Acre Agricultural Land Pool (@ ₹20L/Acre = ₹10 Cr total capacity), executed before the Sub-Registrar, Satara, and endorsed on Village Form 7/12.',
        },
        {
          num: '04',
          title: '90-Day Fiduciary Cure & Satara Jurisdiction',
          desc: 'The tripartite contract incorporates a strict 90-day non-remediable cure period backed by pre-agreed arbitration under the Arbitration and Conciliation Act, 1996 in Satara District Court jurisdiction.',
        },
      ],
      ctaTitle: 'Schedule a Private Executive Briefing or Site Visit',
      ctaSub: 'Open Monday through Saturday (10:00 AM – 7:00 PM) by advance appointment.',
      ctaBtn: 'Book Executive Briefing (admin@gddairy.in) →',
    },
  };

  const t = content[lang];

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-[#D4AF37]/30 selection:text-white pb-36">
      {/* Universal Top Nav */}
      <InvestNav />

      {/* Breadcrumb & Language Switcher */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <Link href="/invest" className="hover:text-[#F8FAFC] transition-colors flex items-center gap-1 font-medium">
              <span>←</span>
              <span>{lang === 'mr' ? 'गुंतवणूक कॉकपिट' : lang === 'hi' ? 'निवेश कॉकपिट' : 'Investor Cockpit'}</span>
            </Link>
            <span className="text-white/10">/</span>
            <span className="text-[#D4AF37] font-bold">
              {lang === 'mr' ? 'कॉर्पोरेट गव्हर्नन्स व मुख्यालय' : lang === 'hi' ? 'गवर्नेंस एवं मुख्यालय' : 'Governance & Corporate HQ'}
            </span>
          </div>

          <div className="inline-flex items-center p-0.5 rounded-xl bg-[#12151D] border border-white/[0.08]">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  lang === opt.code
                    ? 'bg-white text-[#090A0D] shadow-xs'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="py-20 sm:py-28 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold shadow-lg shadow-amber-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
            <span>{t.badge}</span>
            <span>•</span>
            <span className="text-white">POWAI NAKA, SATARA</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            {t.title}
            <span className="block text-xl sm:text-2xl md:text-3xl font-medium text-[#94A3B8] mt-2 font-mono">
              {t.subtitle}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] max-w-3xl mx-auto leading-relaxed">
            {t.desc}
          </p>

          {/* 4 Fact Strips */}
          <div className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            {t.facts.map((f) => (
              <div
                key={f.label}
                className="p-5 rounded-2xl bg-[#12151D] border border-white/[0.08] hover:border-[#D4AF37]/50 transition-all shadow-xs"
              >
                <span className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider block">
                  {f.label}
                </span>
                <div className="text-base sm:text-lg font-bold text-[#F8FAFC] mt-1 leading-snug">
                  {f.value}
                </div>
                <span className="text-[11px] text-[#94A3B8] block mt-1 leading-snug">
                  {f.sub}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Corporate HQ Section */}
      <section className="py-12 px-4 max-w-6xl mx-auto">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#12151D] border border-white/[0.08] space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest block mb-2">
              PHYSICAL PRESENCE &amp; CORPORATE OFFICES
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
              {t.officeHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-2 leading-relaxed">
              {t.officeDesc}
            </p>
          </div>

          {/* Corporate Headquarters Exterior Architecture */}
          <div className="relative aspect-[21/9] sm:aspect-[24/9] rounded-2xl overflow-hidden border border-white/[0.08] shadow-2xl">
            <img
              src="/images/showcase/satara_corporate_hq.jpg"
              alt="GD Dairy & GD Gramshakti Corporate Headquarters, Powai Naka, Satara"
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-transparent to-transparent flex items-end p-6">
              <div className="text-xs text-[#F8FAFC] font-medium flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                <span>अमृतधरा अपार्टमेंट, लेव्हल १ व २, पोवई नाका, सातारा — ४,००० चौरस फूट स्वतःचे कॉर्पोरेट मुख्यालय</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {t.officeFacilities.map((fac) => (
              <div
                key={fac.title}
                className="p-6 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] flex flex-col justify-between"
              >
                <h4 className="text-sm sm:text-base font-bold text-[#F8FAFC]">
                  {fac.title}
                </h4>
                <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                  {fac.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <span className="text-[#94A3B8] block">मुख्यालय पत्ता (Official Address):</span>
              <strong className="text-[#F8FAFC] text-sm">
                अमृतधरा अपार्टमेंट, लेव्हल १ व २, पोवई नाका, सातारा — ४१५००१, महाराष्ट्र
              </strong>
            </div>
            <a
              href="mailto:admin@gddairy.in"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[#D4AF37] font-semibold text-xs transition-colors shrink-0"
            >
              <span>admin@gddairy.in</span>
              <span>→</span>
            </a>
          </div>
        </div>
      </section>

      {/* 4 Governance Pillars */}
      <section className="py-16 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-[#38BDF8] uppercase tracking-widest block mb-2">
            STATUTORY FIDUCIARY ARCHITECTURE
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight">
            {t.governancePillarsHeading}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.governancePillars.map((p) => (
            <div
              key={p.num}
              className="p-8 sm:p-10 rounded-3xl bg-[#12151D] border border-white/[0.08] flex flex-col justify-between space-y-4 hover:border-white/20 transition-all"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#D4AF37]">
                  {p.num}
                </span>
                <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider font-semibold">
                  STATUTORY STANDARD
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#F8FAFC] leading-snug">
                {p.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Box */}
      <section className="py-12 px-4 max-w-4xl mx-auto text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-b from-[#12151D] to-[#090A0D] border border-white/[0.08] space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
            {t.ctaTitle}
          </h3>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-xl mx-auto">
            {t.ctaSub}
          </p>
          <div className="pt-2">
            <a
              href="mailto:admin@gddairy.in?subject=Schedule%20Corporate%20Headquarters%20Visit%20in%20Satara"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#D4AF37] hover:bg-[#C5A059] text-black text-xs sm:text-sm font-bold transition-all shadow-md shadow-amber-950/40 cursor-pointer"
            >
              <span>{t.ctaBtn}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Floating 4DX Dock */}
      <Floating4DXDock />
    </div>
  );
}
