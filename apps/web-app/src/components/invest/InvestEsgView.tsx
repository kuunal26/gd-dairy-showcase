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

export default function InvestEsgView() {
  const [lang, setLang] = useState<PortalLang>('mr');

  const content = {
    mr: {
      badge: 'शाश्वत विकास व ईएसजी फ्रेमवर्क',
      title: 'पर्यावरण संवर्धन, कार्बन क्रेडिट्स व चक्रीय जैव-अर्थव्यवस्था',
      subtitle: 'ESG Impact, Decarbonization & Circular Bioeconomy',
      desc: 'जीडी ग्रुपचे प्रत्येक युनिट संयुक्त राष्ट्रसंघाच्या शाश्वत विकास उद्दिष्टांशी (UN SDGs) सुसंगत आहे. ४० TPD बायोकोल प्रकल्पामुळे वर्षाला २५,००० टन कार्बन उत्सर्जन रोखले जाते, तर सेंद्रिय खतामुळे ५० एकर जमिनीची सुपीकता पुनर्स्थापित होते.',
      metrics: [
        { label: 'वार्षिक कार्बन ऑफसेट', value: '२५,०००+ MT CO2e', sub: 'कोळशाच्या ज्वलनाला पर्यावरणपूरक पर्याय' },
        { label: 'वार्षिक कार्बन क्रेडिट्स उत्पन्न', value: '₹१.०८ कोटी', sub: 'आंतरराष्ट्रीय कार्बन रजिस्ट्री मूल्य' },
        { label: 'सेंद्रिय NPK खत उत्पादन', value: '८ टन/दिवस', sub: 'रासायनिक खतांचा वापर १००% बंद' },
        { label: 'ग्रामीण कचरा पुनर्वापर', value: '४० TPD ओला कचरा', sub: 'शून्य प्रदूषण (Zero Discharge)' },
      ],
      pillarsHeading: 'चार प्रमुख ईएसजी स्तंभ (4 Core ESG Pillars)',
      pillars: [
        {
          num: '01',
          tag: 'पर्यावरण • ई (Environmental)',
          title: 'जीवाश्म इंधनाला १००% धूरमुक्त ग्रीन बायोकोल पर्याय',
          details: 'Hydrothermal Carbonization (HTC) तंत्रज्ञान १८०–२२०°C उच्च दाबाखाली शेण व कृषी कचऱ्याचे रूपांतर ६,२०० kcal/kg उच्च उष्मांकाच्या कोळशात करते. पारंपारिक दगडी कोळशाच्या तुलनेत हे शून्य-धूर इंधन असून सिमेंट व वीज प्रकल्पांचे कार्बन फूटप्रिंट ६०% ने घटवते.',
          impact: 'वर्षाला १४,६०० टन उच्च दर्जाचा बायोकोल निर्मिती.',
        },
        {
          num: '02',
          tag: 'सेंद्रिय माती संवर्धन • ई (Environmental)',
          title: 'रासायनिकमुक्त शेती व सेंद्रिय पोषण चक्र',
          details: 'HTC प्रक्रियेत उप-उत्पादन म्हणून मिळणारे सेंद्रिय NPK 4-3-2 खत थेट ५० एकर शेतीला पुरवले जाते. यामुळे रासायनिक DAP व युरियाचा वापर शून्यावर येतो आणि भूगर्भातील पाणी व मातीचे आरोग्य कायमस्वरूपी सुरक्षित राहते.',
          impact: '५० एकर सुपीक पाणलोट जमिनीचे संवर्धन व १००% रासायनिकमुक्त चारा.',
        },
        {
          num: '03',
          tag: 'सामाजिक सक्षमीकरण • एस (Social)',
          title: 'सातारा जिल्ह्यातील २,०००+ शेतकरी कुटुंबांना शाश्वत उत्पन्न',
          details: 'जीडी ग्रामशक्ती FPC द्वारे ४० खेड्यांतील लहान शेतकऱ्यांना दुधाला खात्रीशीर दैनिक दर, सेंद्रिय चारा तंत्रज्ञान आणि थेट बँक खात्यात पारदर्शक RTGS पेमेंट दिले जाते. ग्रामीण तरुणांसाठी गोशाळा व बायोकोल प्रकल्पात स्थानिक रोजगार निर्माण होतो.',
          impact: '२,०००+ स्थानिक शेतकरी सदस्य व १००+ थेट ग्रामीण रोजगार.',
        },
        {
          num: '04',
          tag: 'संस्थात्मक पारदर्शकता • जी (Governance)',
          title: 'पारदर्शक लेखापरीक्षण व वैधानिक नोंदणीकृत तारण',
          details: 'कंपनीचे वार्षिक ताळेबंद वैधानिक चार्टर्ड अकाउंटंट्सद्वारे तपासले जातात. गुंतवणूकदारांच्या मुद्दलीला २X कायदेशीर तारण (५० एकर शेतजमीन) दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत व ७/१२ बोजा नोंदीद्वारे सुरक्षित ठेवले जाते.',
          impact: '१००% वैधानिक अनुपालन व १००% विवादमुक्त कायदेशीर चौकट.',
        },
      ],
      sdgHeading: 'संयुक्त राष्ट्र शाश्वत विकास उद्दिष्टे (UN SDG Alignment)',
      sdgs: [
        { code: 'SDG 7', name: 'स्वच्छ व परवडणारी ऊर्जा', desc: 'दगडी कोळशाला पर्याय म्हणून उच्च उष्मांकाचा ग्रीन बायोकोल पुरवठा.' },
        { code: 'SDG 8', name: 'दर्जेदार काम व आर्थिक वृद्धी', desc: 'सातारा जिल्ह्यातील ग्रामीण शेतकरी व तरुणांसाठी शाश्वत उपजीविका.' },
        { code: 'SDG 12', name: 'जबाबदार उपभोग व उत्पादन', desc: 'गोठ्यातील शेण व कचऱ्याचा १००% पुनर्वापर करून शून्य-कचरा चक्र.' },
        { code: 'SDG 13', name: 'हवामान कृती (Climate Action)', desc: 'वार्षिक २५,००० टन हरितगृह वायूंचे उत्सर्जन रोखणे.' },
        { code: 'SDG 15', name: 'जमिनीवरील जीवन (Life on Land)', desc: 'सेंद्रिय खताद्वारे मातीची सुपीकता पुनर्स्थापित करणे व भूजल संवर्धन.' },
      ],
      ctaTitle: 'संस्थात्मक ईएसजी अहवाल व कार्बन क्रेडिट्स ताळेबंद हवा आहे?',
      ctaSub: 'आमच्या अधिकृत ईएसजी डेस्कशी संपर्क साधा.',
      ctaBtn: 'ईएसजी अहवाल मागवा (admin@gddairy.in) →',
    },
    hi: {
      badge: 'सतत विकास एवं ईएसजी ढांचा',
      title: 'पर्यावरण संरक्षण, कार्बन क्रेडिट्स एवं चक्रीय जैव-अर्थव्यवस्था',
      subtitle: 'ESG Impact, Decarbonization & Circular Bioeconomy',
      desc: 'जीडी समूह की प्रत्येक इकाई संयुक्त राष्ट्र सतत विकास लक्ष्यों (UN SDGs) के अनुरूप है। ४० TPD बायोकोल संयंत्र से प्रतिवर्ष २५,००० टन कार्बन उत्सर्जन रुकता है।',
      metrics: [
        { label: 'वार्षिक कार्बन ऑफसेट', value: '२५,०००+ MT CO2e', sub: 'कोयले का पर्यावरण-अनुकूल विकल्प' },
        { label: 'वार्षिक कार्बन क्रेडिट आय', value: '₹१.०८ करोड़', sub: 'अंतरराष्ट्रीय कार्बन रजिस्ट्री मूल्य' },
        { label: 'जैविक NPK खाद उत्पादन', value: '८ टन/दिन', sub: 'रासायनिक उर्वरक १००% बंद' },
        { label: 'ग्रामीण अपशिष्ट पुनर्चक्रण', value: '४० TPD गीला कचरा', sub: 'शून्य प्रदूषण (Zero Discharge)' },
      ],
      pillarsHeading: 'चार प्रमुख ईएसजी स्तंभ (4 Core ESG Pillars)',
      pillars: [
        {
          num: '01',
          tag: 'पर्यावरण • ई (Environmental)',
          title: 'जीवाश्म ईंधन का १००% धुआंरहित ग्रीन बायोकोल विकल्प',
          details: 'Hydrothermal Carbonization (HTC) तकनीक १८०–२२०°C उच्च दबाव में गोबर और कृषि अपशिष्ट को ६,२०० kcal/kg उच्च उष्मा वाले कोयले में बदलती है।',
          impact: 'प्रतिवर्ष १४,६०० टन उच्च गुणवत्ता वाला बायोकोल उत्पादन।',
        },
        {
          num: '02',
          tag: 'मृदा संरक्षण • ई (Environmental)',
          title: 'रासायनिक-मुक्त कृषि एवं जैविक पोषण चक्र',
          details: 'HTC प्रक्रिया के सह-उत्पाद NPK 4-3-2 जैविक उर्वरक को सीधे ५० एकड़ खेत में उपयोग किया जाता है। रासायनिक यूरिया और डीएपी का उपयोग शून्य होता है।',
          impact: '५० एकड़ उपजाऊ भूमि का संरक्षण व १००% रासायनिक-मुक्त चारा।',
        },
        {
          num: '03',
          tag: 'सामाजिक सशक्तिकरण • एस (Social)',
          title: 'सातारा के २,०००+ किसान परिवारों को स्थायी आय',
          details: 'जीडी ग्रामशक्ती FPC द्वारा ४० गांवों के छोटे किसानों को दूध का निश्चित दैनिक मूल्य और पारदर्शी RTGS भुगतान दिया जाता है।',
          impact: '२,०००+ स्थानीय किसान सदस्य एवं १००+ प्रत्यक्ष ग्रामीण रोजगार।',
        },
        {
          num: '04',
          tag: 'संस्थागत सुशासन • जी (Governance)',
          title: 'पारदर्शी ऑडिट एवं कानूनी पंजीकृत तारण',
          details: 'कंपनी के वित्तीय विवरणों का वैधानिक चार्टर्ड अकाउंटेंट द्वारा ऑडिट किया जाता है। निवेशकों की पूंजी २X पंजीकृत भूमि बंधक द्वारा सुरक्षित है।',
          impact: '१००% वैधानिक अनुपालन एवं विवाद-मुक्त कानूनी ढांचा।',
        },
      ],
      sdgHeading: 'संयुक्त राष्ट्र सतत विकास लक्ष्य (UN SDG Alignment)',
      sdgs: [
        { code: 'SDG 7', name: 'स्वच्छ एवं किफायती ऊर्जा', desc: 'कोयले के विकल्प में उच्च उष्मा वाला ग्रीन बायोकोल।' },
        { code: 'SDG 8', name: 'उत्कृष्ट कार्य एवं आर्थिक वृद्धि', desc: 'ग्रामीण किसानों और युवाओं के लिए स्थायी आजीविका।' },
        { code: 'SDG 12', name: 'जिम्मेदार उपभोग एवं उत्पादन', desc: 'गोबर व अपशिष्ट का १००% चक्रीय पुनर्चक्रण।' },
        { code: 'SDG 13', name: 'जलवायु कार्रवाई (Climate Action)', desc: 'वार्षिक २५,००० टन ग्रीनहाउस गैस उत्सर्जन रोकथाम।' },
        { code: 'SDG 15', name: 'भूमि पर जीवन (Life on Land)', desc: 'जैविक खाद द्वारा मिट्टी की उर्वरता बहाली।' },
      ],
      ctaTitle: 'संस्थागत ईएसजी रिपोर्ट एवं कार्बन ऑडिट विवरण चाहिए?',
      ctaSub: 'हमारे आधिकारिक ईएसजी डेस्क से संपर्क करें।',
      ctaBtn: 'ईएसजी रिपोर्ट का अनुरोध करें (admin@gddairy.in) →',
    },
    en: {
      badge: 'ESG Architecture & Climate Metrics',
      title: 'Decarbonization, Carbon Credits & Circular Bioeconomy',
      subtitle: 'Institutional ESG Impact & UN SDG Alignment',
      desc: 'Engineered from ground up to deliver institutional-grade Environmental, Social, and Governance performance. Our 40 TPD HTC Biocoal facility displaces 25,000 MT of CO2 annually while recycling rural agricultural residues into high-value organic inputs.',
      metrics: [
        { label: 'Annual Carbon Offset', value: '25,000+ MT CO2e', sub: 'Verified fossil coal displacement' },
        { label: 'Annual Carbon Credit Yield', value: '₹1.08 Crores', sub: 'International carbon registry pricing' },
        { label: 'Organic Bio-Fertilizer Output', value: '8 TPD Organic NPK', sub: '100% synthetic chemical elimination' },
        { label: 'Rural Residue Upcycled', value: '40 TPD Wet Biomass', sub: 'Zero-discharge circular engineering' },
      ],
      pillarsHeading: '4 Core ESG Impact Pillars',
      pillars: [
        {
          num: '01',
          tag: 'Environmental • Scope 1 & 2 Decarbonization',
          title: 'Fossil Coal Replacement via 6,200 kcal/kg Green Biocoal',
          details: 'Subcritical Hydrothermal Carbonization (HTC) operates at 180–220°C under pressure to convert cattle dung and crop residues into smokeless, dense biocoal with a gross calorific value exceeding 6,200 kcal/kg. Heavy industrial cement and power plants reduce their direct carbon emissions by up to 60%.',
          impact: '14,600 metric tons of clean industrial biocoal generated annually.',
        },
        {
          num: '02',
          tag: 'Environmental • Regenerative Agriculture',
          title: 'Total Chemical Elimination & Soil Microbiome Restoration',
          details: 'The aqueous reactor effluent yields 8 tons of balanced organic NPK 4-3-2 fertilizer daily, directly enriching our captive 50-acre agro estate. Synthetic urea and diammonium phosphate (DAP) purchases are completely avoided, protecting groundwater tables and regional ecology.',
          impact: '50 acres of prime arable land managed under 100% chemical-free protocols.',
        },
        {
          num: '03',
          tag: 'Social • Rural Economic Upliftment',
          title: 'Direct Economic Integration for 2,000+ Farmer Families',
          details: 'Operating through GD Gramshakti Farmer Producer Company Ltd., smallholder farmers across 40 Satara villages receive guaranteed daily milk procurement prices, subsidized veterinary care, and direct electronic RTGS payments. Local youth gain engineering and operations employment.',
          impact: '2,000+ member farm households with over 100 direct rural industrial jobs.',
        },
        {
          num: '04',
          tag: 'Governance • Fiduciary Oversight',
          title: 'Statutory Transparency & 2X Sub-Registrar Collateral Protection',
          details: 'Corporate accounts and operational metrics undergo rigorous quarterly audits by certified Chartered Accountants. Investor capital is legally protected via a 2X registered simple mortgage recorded at the Sub-Registrar Office, Satara, and inscribed on Village Form 7/12.',
          impact: 'Zero legal disputes, 100% statutory adherence, dispute-proof governance.',
        },
      ],
      sdgHeading: 'United Nations Sustainable Development Goals (UN SDGs)',
      sdgs: [
        { code: 'SDG 7', name: 'Affordable and Clean Energy', desc: 'High-calorific green biocoal directly replacing fossil coal in industrial boilers.' },
        { code: 'SDG 8', name: 'Decent Work and Economic Growth', desc: 'Dignified rural employment, daily cashflows, and skill building for farmers.' },
        { code: 'SDG 12', name: 'Responsible Consumption & Production', desc: 'Zero-waste circular economy transforming cattle dung and agro residues into assets.' },
        { code: 'SDG 13', name: 'Climate Action', desc: 'Preventing 25,000 metric tons of greenhouse gas emissions annually.' },
        { code: 'SDG 15', name: 'Life on Land', desc: 'Restoring soil organic matter and eliminating chemical runoffs into regional watersheds.' },
      ],
      ctaTitle: 'Request Institutional ESG Dossier & Carbon Audit Reports',
      ctaSub: 'Connect directly with our corporate fiduciary desk.',
      ctaBtn: 'Request ESG Report (admin@gddairy.in) →',
    },
  };

  const t = content[lang];

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-[#059669]/30 selection:text-white pb-36">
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
            <span className="text-[#059669] font-bold">
              {lang === 'mr' ? 'ईएसजी व कार्बन ऑफसेट' : lang === 'hi' ? 'ईएसजी एवं कार्बन' : 'ESG & Decarbonization'}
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
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669] text-xs font-bold shadow-lg shadow-emerald-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>{t.badge}</span>
            <span>•</span>
            <span className="text-[#D4AF37]">UN SDG ALIGNED</span>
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

          {/* 4 Metric Strips */}
          <div className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            {t.metrics.map((m) => (
              <div
                key={m.label}
                className="p-5 rounded-2xl bg-[#12151D] border border-white/[0.08] hover:border-[#059669]/50 transition-all shadow-xs"
              >
                <span className="text-[10px] text-[#059669] font-bold uppercase tracking-wider block">
                  {m.label}
                </span>
                <div className="text-xl sm:text-2xl font-black text-[#F8FAFC] mt-1 font-mono">
                  {m.value}
                </div>
                <span className="text-[11px] text-[#94A3B8] block mt-0.5 leading-snug">
                  {m.sub}
                </span>
              </div>
            ))}
          </div>

          {/* High-Resolution HTC Reactor Facility Visual */}
          <div className="mt-8 rounded-3xl overflow-hidden border border-white/[0.08] shadow-2xl relative aspect-[21/9] sm:aspect-[24/9]">
            <img
              src="/images/showcase/htc_reactor_industrial.jpg"
              alt="40 TPD Subcritical HTC Biocoal Clean Energy Reactor Facility"
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/95 via-transparent to-transparent flex items-end p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2 text-xs">
                <div>
                  <span className="font-mono text-[10px] text-[#059669] uppercase tracking-wider block font-bold">
                    SUBCRITICAL HYDROTHERMAL CARBONIZATION (HTC)
                  </span>
                  <span className="text-[#F8FAFC] font-bold text-sm">
                    ४० TPD बायोमास प्रक्रिया संयंत्र — वर्षाला २५,००० MT कार्बन उत्सर्जन कपात
                  </span>
                </div>
                <span className="text-[11px] text-[#D4AF37] font-mono shrink-0">
                  Zero Fossil Emissions • 6,200 kcal/kg GCV
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 ESG Pillars */}
      <section className="py-12 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest block mb-2">
            INSTITUTIONAL FRAMEWORK
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight">
            {t.pillarsHeading}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.pillars.map((p) => (
            <div
              key={p.num}
              className="p-8 sm:p-10 rounded-3xl bg-[#12151D] border border-white/[0.08] flex flex-col justify-between space-y-6 hover:border-white/20 transition-all"
            >
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <span className="text-xs font-bold text-[#059669] uppercase tracking-wider">
                    {p.tag}
                  </span>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#D4AF37]">
                    {p.num}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#F8FAFC] mt-4 leading-snug">
                  {p.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#94A3B8] mt-3 leading-relaxed">
                  {p.details}
                </p>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-[#94A3B8]">
                  {lang === 'mr' ? 'मोजता येणारा प्रभाव:' : lang === 'hi' ? 'मापने योग्य प्रभाव:' : 'Measurable Impact:'}
                </span>
                <span className="font-semibold text-[#059669] text-right font-mono">
                  {p.impact}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* UN SDG Section */}
      <section className="py-16 px-4 max-w-6xl mx-auto">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#12151D] border border-white/[0.08] space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold text-[#38BDF8] uppercase tracking-widest block mb-2">
              GLOBAL BENCHMARK
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
              {t.sdgHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {t.sdgs.map((s) => (
              <div
                key={s.code}
                className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#059669]/20 text-[#059669] border border-[#059669]/30 inline-block mb-2">
                    {s.code}
                  </span>
                  <h4 className="text-sm font-bold text-[#F8FAFC] leading-snug">
                    {s.name}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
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
              href="mailto:admin@gddairy.in?subject=Institutional%20ESG%20and%20Carbon%20Audit%20Inquiry"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-bold transition-all shadow-md shadow-emerald-950/40 cursor-pointer"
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
