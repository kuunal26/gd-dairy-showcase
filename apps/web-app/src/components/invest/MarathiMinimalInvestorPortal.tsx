'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { addDoc, collection, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PORTAL_TRANSLATIONS, PortalLang } from './investorTranslations';
import { DAY_ONE_TRANSLATIONS, LegalVaultDocItem } from './investorDayOneTranslations';
import { PROJECTS_DATA } from './projectsData';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';

interface MarathiMinimalInvestorPortalProps {
  initialSection?: string;
}

const LANG_OPTIONS: { code: PortalLang; label: string }[] = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
];

export default function MarathiMinimalInvestorPortal({
  initialSection,
}: MarathiMinimalInvestorPortalProps) {
  // Always open in Marathi by default as requested
  const [lang, setLang] = useState<PortalLang>('mr');
  const t = PORTAL_TRANSLATIONS[lang];
  const d = DAY_ONE_TRANSLATIONS[lang];

  // 1. Interactive States
  const [activeCircularNode, setActiveCircularNode] = useState(0);
  const [activeFarmingZone, setActiveFarmingZone] = useState(0);
  const [activeProject, setActiveProject] = useState(0);
  const [activeSecurityLayer, setActiveSecurityLayer] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // 2. Interactive Calculator States
  const [calculatorAmount, setCalculatorAmount] = useState<number>(1000000); // ₹10 Lakhs default (Gold)
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedVaultDoc, setSelectedVaultDoc] = useState<LegalVaultDocItem | null>(null);

  // 3. Validator Search States
  const [validatorQuery, setValidatorQuery] = useState('');
  const [validatorResult, setValidatorResult] = useState<any | null>(null);
  const [validatorSearching, setValidatorSearching] = useState(false);
  const [validatorNotFound, setValidatorNotFound] = useState(false);

  // 4. Contact Form States
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formNote, setFormNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Initial Section Scroll
  useEffect(() => {
    if (!initialSection) return;
    const timer = setTimeout(() => {
      document.getElementById(initialSection)?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
    return () => clearTimeout(timer);
  }, [initialSection]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Calculator Math (Exact Terms: 2X Collateral, ₹20L/Acre valuation)
  const calcData = useMemo(() => {
    const principal = calculatorAmount;
    const collateralValue = principal * 2; // 2X Collateral
    const allocatedAcres = Number((collateralValue / 2000000).toFixed(2)); // ₹20L per acre valuation

    // Quarterly Payout Rate based on Tier
    let quarterlyProfitRate = 0.08;
    let tierName = 'Silver Investor';
    let tierLabelLocal = lang === 'mr' ? 'चांदी सभासद' : lang === 'hi' ? 'सिल्वर निवेशक' : 'Silver Investor';
    if (principal >= 5000000) {
      quarterlyProfitRate = 0.11;
      tierName = 'Diamond Partner';
      tierLabelLocal = lang === 'mr' ? 'डायमंड भागीदार' : lang === 'hi' ? 'डायमंड भागीदार' : 'Diamond Partner';
    } else if (principal >= 2500000) {
      quarterlyProfitRate = 0.10;
      tierName = 'Platinum Investor';
      tierLabelLocal = lang === 'mr' ? 'प्लॅटिनम सभासद' : lang === 'hi' ? 'प्लेटिनम निवेशक' : 'Platinum Investor';
    } else if (principal >= 1000000) {
      quarterlyProfitRate = 0.09;
      tierName = 'Gold Investor';
      tierLabelLocal = lang === 'mr' ? 'सुवर्ण सभासद' : lang === 'hi' ? 'स्वर्ण निवेशक' : 'Gold Investor';
    }

    const annualQuarterlyCash = Math.round(principal * quarterlyProfitRate);
    const quarterlyPayout = Math.round(annualQuarterlyCash / 4);

    // 7-Year Schedule
    const schedule = [];
    let runningCash = 0;
    for (let yr = 1; yr <= 7; yr++) {
      runningCash += annualQuarterlyCash;
      const landValue = Math.round(collateralValue * Math.pow(1.06, yr));
      schedule.push({
        year: yr,
        cash: runningCash,
        landVal: landValue,
        totalVal: principal + runningCash,
      });
    }

    return {
      principal,
      collateralValue,
      allocatedAcres,
      tierName,
      tierLabelLocal,
      quarterlyProfitRate,
      quarterlyPayout,
      schedule,
    };
  }, [calculatorAmount, lang]);

  // Public Validator Search Function
  const handlePerformValidation = async (queryText?: string) => {
    const q = (queryText !== undefined ? queryText : validatorQuery).trim().toUpperCase();
    if (!q) return;

    setValidatorSearching(true);
    setValidatorNotFound(false);
    setValidatorResult(null);

    // Look up redacted public certificate document or authenticated user's own application
    try {
      const certSnap = await getDoc(doc(db, 'collateral_certificates', q));
      if (certSnap.exists()) {
        const c = certSnap.data();
        setValidatorResult({
          certificateNo: c.certificateNo || q,
          investorNameMasked: c.investorNameMasked || 'Registered Partner',
          allocatedAcreage: Number(c.allocatedAcreage || 0),
          surveyNumber: c.surveyNumber || 'Satara Registered Land Pool',
          mortgageDeedNumber: c.mortgageDeedNumber || 'Registered',
          subRegistrarOffice: c.subRegistrarOffice || 'Sub-Registrar Office, Satara',
          mutationOrderNo: c.mutationOrderNo || 'Pending Registration',
          collateralValueFormatted: c.collateralValueFormatted || 'Verified Collateral',
          status: c.status || 'ACTIVE_SECURED',
        });
        setValidatorSearching(false);
        return;
      }

      const { auth } = await import('@/lib/firebase');
      if (auth.currentUser) {
        const docSnap = await getDoc(doc(db, 'investorApplications', q));
        if (docSnap.exists() && docSnap.data().uid === auth.currentUser.uid) {
          const data = docSnap.data();
          const maskedName = data.applicantName
            ? `${data.applicantName.charAt(0)}**** ${data.applicantName.split(' ')[1] ? data.applicantName.split(' ')[1].charAt(0) + '****' : ''}`
            : 'Verified Investor';

          setValidatorResult({
            certificateNo: `CERT-${data.applicationId?.replace('GD-INV-', '') || q}`,
            investorNameMasked: maskedName,
            allocatedAcreage: Number(((data.proposedAmount * 2) / 2000000).toFixed(2)),
            surveyNumber: data.allocatedSurveyNo || 'Pending Allotment',
            mortgageDeedNumber: data.mortgageDeedNumber || 'Pending Registration',
            subRegistrarOffice: 'Sub-Registrar Office, Satara',
            mutationOrderNo: data.mutationOrderNo || 'Pending Mutation',
            collateralValueFormatted: `₹${((data.proposedAmount * 2) / 100000).toFixed(0)} Lakhs (2X)`,
            status: data.applicationStatus || 'SUBMITTED',
          });
          setValidatorSearching(false);
          return;
        }
      }
    } catch {
      // ignore permission/network errors
    }

    setValidatorNotFound(true);
    setValidatorSearching(false);
  };

  // Form Submit Handler (shoots to admin@gddairy.in)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) return;

    setSubmitting(true);
    setSubmitError('');

    const payload = {
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim() || 'Not provided',
      intended_investment: `₹${(calculatorAmount / 100000).toFixed(0)} Lakhs (${calcData.tierLabelLocal})`,
      preferred_payout: 'Quarterly RTGS Cashflow',
      allocated_collateral: `${calcData.allocatedAcres} Acres (Valuation: ₹${(calcData.collateralValue / 100000).toFixed(0)} Lakhs @ ₹20L/Acre)`,
      collateral_timeline: 'Collateral Documents Registered within 120 Days',
      language: lang,
      message: formNote.trim() || 'Requesting complete investor prospectus, land inspection, and registered deed draft.',
      office_address: '4000 sq. ft. Level 1 & 2, Amrutdhara Apartment, Powai Naka, Satara',
      submitted_at: new Date().toISOString(),
    };

    // Firestore log
    try {
      await addDoc(collection(db, 'investorInquiries'), payload);
    } catch {
      // Non-blocking
    }

    // FormSubmit email dispatch
    try {
      const response = await fetch('https://formsubmit.co/ajax/admin@gddairy.in', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ...payload,
          ...(formEmail.trim() ? { _replyto: formEmail.trim() } : {}),
          _subject: `GD Dairy Investor Allocation Request: ${formName.trim()} (${formPhone.trim()}) — ₹${(calculatorAmount / 100000).toFixed(0)}L`,
          _template: 'table',
          _captcha: 'false',
        }),
      });

      const data = await response.json().catch(() => ({}));
      const isOk = response.ok && data?.success !== false && data?.success !== 'false';

      if (isOk) {
        setSubmitted(true);
      } else {
        setSubmitError(t.contactSection.errorBanner);
      }
    } catch {
      setSubmitError(t.contactSection.errorBanner);
    } finally {
      setSubmitting(false);
    }
  };

  const currentCircular = d.circular.nodes[activeCircularNode] || d.circular.nodes[0];
  const currentFarming = t.economics.cards[activeFarmingZone] || t.economics.cards[0];
  const currentProject = t.projectsSection.items[activeProject] || t.projectsSection.items[0];
  const currentSecurityLayer = d.securityLayers.layers[activeSecurityLayer] || d.securityLayers.layers[0];

  const PROJECT_SLUGS = [
    'dairy-processing-plant',
    'nisrale-village-htc-biocoal',
    'modern-cow-dairy-farm',
    'value-added-food-processing',
    'organic-fertilizer-biochemicals',
    'agritourism-homestay-resort',
    '50-acre-land-collateral',
  ];
  const currentProjectSlug = PROJECT_SLUGS[activeProject] || PROJECT_SLUGS[0];

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-white/20 selection:text-white pb-36">
      {/* ─── 4DX UNIVERSAL NAVBAR (WITH ANIMATED HAMBURGER & DRAWER) ─── */}
      <InvestNav currentLang={lang} onLangChange={setLang} />

      {/* Quick Jump Bar for Section Anchors */}
      <div className="sticky top-20 z-40 bg-[#090A0D]/90 backdrop-blur-2xl border-b border-white/[0.06] py-3 px-6 overflow-x-auto no-scrollbar">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4 text-[#94A3B8]">
            <button type="button" onClick={() => scrollToSection('about')} className="hover:text-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer">
              {t.nav.about}
            </button>
            <button type="button" onClick={() => scrollToSection('security')} className="hover:text-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer">
              {t.nav.collateral}
            </button>
            <button type="button" onClick={() => scrollToSection('projects')} className="hover:text-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer">
              {t.nav.projects}
            </button>
            <button type="button" onClick={() => scrollToSection('calculator')} className="text-[#059669] font-bold hover:text-emerald-300 transition-colors whitespace-nowrap cursor-pointer">
              {lang === 'mr' ? 'कॅल्क्युलेटर' : lang === 'hi' ? 'कैलकुलेटर' : 'Calculator'}
            </button>
            <button type="button" onClick={() => scrollToSection('vault')} className="hover:text-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer">
              {lang === 'mr' ? 'कायदेशीर कक्ष' : lang === 'hi' ? 'लीगल वॉल्ट' : 'Legal Vault'}
            </button>
            <button type="button" onClick={() => scrollToSection('validator')} className="hover:text-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer">
              {lang === 'mr' ? 'पडताळणी' : lang === 'hi' ? 'सत्यापन' : 'Validator'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('contact')}
            className="px-3 py-1 rounded-xl bg-[#12151D] hover:bg-white/[0.08] border border-[#38BDF8]/30 text-[#38BDF8] font-semibold text-[11px] whitespace-nowrap transition-all cursor-pointer"
          >
            admin@gddairy.in
          </button>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 sm:px-8 pt-16 sm:pt-24 pb-36 space-y-28 sm:space-y-40">
        {/* ─── 2. HERO COCKPIT: MINIMAL, AUTHORITATIVE & CONVINCING ─── */}
        <section id="about" className="text-center max-w-4xl mx-auto pt-2 sm:pt-6">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] text-[#94A3B8] text-xs font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-[#059669]" />
            <span>{t.hero.badgeLeft}</span>
            <span>•</span>
            <span className="font-semibold text-[#F8FAFC]">{t.hero.badgeRight}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#F8FAFC] leading-[1.18] sm:leading-[1.15]">
            {t.hero.headlineLine1} <br />
            <span className="text-[#D4AF37] font-serif italic">{t.hero.headlineHighlight}</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg md:text-xl text-[#94A3B8] leading-relaxed max-w-3xl mx-auto font-normal">
            {t.hero.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollToSection('calculator')}
              className="px-6 py-3.5 rounded-xl bg-[#12151D] hover:bg-[#173F2B] text-white text-sm font-semibold shadow-sm hover:shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span>{lang === 'mr' ? 'परतावा व तारण कॅल्क्युलेटर' : lang === 'hi' ? 'रिटर्न एवं कोलैटरल कैलकुलेटर' : 'Calculate Your Returns'}</span>
              <span>→</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('security')}
              className="px-6 py-3.5 rounded-xl bg-[#12151D]/90 hover:bg-white/[0.08] border border-white/[0.08] text-[#F8FAFC] text-sm font-semibold shadow-xs active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span>{lang === 'mr' ? '३-स्तरीय तारण व ७/१२ बोजा' : lang === 'hi' ? '३-स्तरीय तारण व ७/१२ बोझा' : 'Inspect 3-Layer Security'}</span>
            </button>
            <Link
              href="/invest/story"
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37]/15 to-[#059669]/15 hover:from-[#D4AF37]/25 hover:to-[#059669]/25 border border-[#D4AF37]/40 text-[#F8FAFC] text-sm font-semibold shadow-xs active:scale-95 transition-all cursor-pointer flex items-center gap-2 group"
            >
              <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
              <span>{lang === 'mr' ? 'सिनेमॅटिक ५-मिनिट स्टोरी' : lang === 'hi' ? 'सिनेमैटिक ५-मिनट स्टोरी' : 'Cinematic Story Fly-In'}</span>
              <span className="text-[#D4AF37] group-hover:translate-x-0.5 transition-transform">→</span>
            </Link>
          </div>

          {/* 3 Minimal Core Fact Pillars */}
          <div className="mt-14 pt-8 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {t.hero.stats.map((st) => (
              <div
                key={st.label}
                style={{ borderLeftColor: st.accentColor }}
                className="border-l-2 pl-3.5"
              >
                <div className="text-xl sm:text-3xl font-bold text-[#F8FAFC]">{st.value}</div>
                <div className="text-xs font-semibold text-[#94A3B8] mt-1">{st.label}</div>
                <div className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">{st.sub}</div>
              </div>
            ))}
          </div>

          {/* Institutional Specialized Chapters Grid (Declutter & Expand) */}
          <div className="mt-12 pt-8 border-t border-white/[0.08]">
            <div className="flex items-center justify-between mb-6">
              <span className="text-[11px] font-mono text-[#D4AF37] uppercase tracking-[0.2em] font-bold">
                {lang === 'mr' ? 'समर्पित संस्थात्मक दालने' : lang === 'hi' ? 'समर्पित संस्थागत अनुभाग' : 'Dedicated Institutional Chapters'}
              </span>
              <span className="text-xs text-[#94A3B8]">
                {lang === 'mr' ? '६ स्वतंत्र सविस्तर पृष्ठे' : lang === 'hi' ? '६ विस्तृत पृष्ठ' : '6 Deep-Dive Portals'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
              <Link
                href="/invest/land"
                className="p-5 rounded-2xl bg-[#12151D] hover:bg-white/[0.04] border border-white/[0.08] hover:border-[#059669]/50 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#059669] uppercase tracking-wider">
                      {lang === 'mr' ? 'कच्चा माल पाया' : lang === 'hi' ? 'कच्चा माल' : 'Feedstock Engine'}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] group-hover:text-white">01 →</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-2 group-hover:text-white">
                    {lang === 'mr' ? '५० एकर स्वयंपूर्ण कृषी मॉडेल' : lang === 'hi' ? '५० एकड़ कृषि मॉडल' : '50-Acre Captive Agro Model'}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {lang === 'mr' ? 'नेपियर चारा, बाल्कुआ बांबू व माती अर्थशास्त्र तपशील.' : lang === 'hi' ? 'नेपियर घास व बांस रोपण विवरण।' : 'Super Napier grass & Bambusa Balcooa heavy biomass breakdown.'}
                  </p>
                </div>
              </Link>

              <Link
                href="/invest/collateral"
                className="p-5 rounded-2xl bg-[#12151D] hover:bg-white/[0.04] border border-white/[0.08] hover:border-[#D4AF37]/50 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                      {lang === 'mr' ? '१००% मुद्दल सुरक्षा' : lang === 'hi' ? 'पूंजी सुरक्षा' : 'Fiduciary Security'}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] group-hover:text-white">02 →</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-2 group-hover:text-white">
                    {lang === 'mr' ? '२X तारण व ७/१२ नोंदणीकृत गहाणखत' : lang === 'hi' ? '२X रजिस्टर्ड बंधकनामा' : '2X Registered Simple Mortgage'}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {lang === 'mr' ? 'दुय्यम निबंधक सातारा कार्यालयातील १२० दिवसांचे गहाणखत प्रक्रिया.' : lang === 'hi' ? 'सब-रजिस्ट्रार सातारा में १२० दिन की बंधक प्रक्रिया।' : 'Sub-Registrar Satara 120-day mortgage deed & 7/12 lien registration.'}
                  </p>
                </div>
              </Link>

              <Link
                href="/invest/calculator"
                className="p-5 rounded-2xl bg-[#12151D] hover:bg-white/[0.04] border border-white/[0.08] hover:border-[#38BDF8]/50 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider">
                      {lang === 'mr' ? 'परतावा सिम्युलेटर' : lang === 'hi' ? 'रिटर्न सिम्युलेटर' : 'Return Simulator'}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] group-hover:text-white">03 →</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-2 group-hover:text-white">
                    {lang === 'mr' ? 'परतावा व तारण कॅल्क्युलेटर' : lang === 'hi' ? 'रिटर्न एवं कोलैटरल कैलकुलेटर' : 'Return & Collateral Calculator'}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {lang === 'mr' ? '₹५ लाख ते ₹५० लाख गुंतवणुकीवर त्रैमासिक RTGS व ७-वर्षीय शेड्यूल.' : lang === 'hi' ? 'तिमाही RTGS एवं ७ वर्षीय विवरण।' : 'Quarterly RTGS cashflow & 7-year land appreciation schedule.'}
                  </p>
                </div>
              </Link>

              <Link
                href="/invest/esg"
                className="p-5 rounded-2xl bg-[#12151D] hover:bg-white/[0.04] border border-white/[0.08] hover:border-[#059669]/50 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#059669] uppercase tracking-wider">
                      {lang === 'mr' ? 'हवामान कृती' : lang === 'hi' ? 'जलवायु कार्य' : 'UN SDG Climate'}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] group-hover:text-white">04 →</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-2 group-hover:text-white">
                    {lang === 'mr' ? 'ईएसजी अहवाल व कार्बन क्रेडिट्स' : lang === 'hi' ? 'ईएसजी एवं कार्बन क्रेडिट्स' : 'ESG & Decarbonization Hub'}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {lang === 'mr' ? 'वार्षिक २५,००० MT कार्बन कपात व ₹१.०८ कोटी कार्बन क्रेडिट्स मूल्य.' : lang === 'hi' ? 'वार्षिक २५,००० टन कार्बन रोकथाम व लाभ।' : '25,000 MT CO2 offset & ₹1.08 Cr annual carbon credit yield.'}
                  </p>
                </div>
              </Link>

              <Link
                href="/invest/governance"
                className="p-5 rounded-2xl bg-[#12151D] hover:bg-white/[0.04] border border-white/[0.08] hover:border-[#D4AF37]/50 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                      {lang === 'mr' ? 'वैधानिक संस्था' : lang === 'hi' ? 'वैधानिक संरचना' : 'FPC Governance'}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] group-hover:text-white">05 →</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-2 group-hover:text-white">
                    {lang === 'mr' ? 'कॉर्पोरेट गव्हर्नन्स व सातारा मुख्यालय' : lang === 'hi' ? 'गवर्नेंस एवं सातारा मुख्यालय' : 'Governance & Satara HQ'}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {lang === 'mr' ? '२,०००+ शेतकरी भागधारक व ४,००० चौ. फूट पोवई नाका मुख्यालय.' : lang === 'hi' ? '२,०००+ किसान शेयरधारक व पोवई नाका ऑफिस।' : '2,000+ farmer shareholders & 4,000 sq. ft. Powai Naka headquarters.'}
                  </p>
                </div>
              </Link>

              <Link
                href="/invest/documents"
                className="p-5 rounded-2xl bg-[#12151D] hover:bg-white/[0.04] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider">
                      {lang === 'mr' ? 'दस्तऐवज दालन' : lang === 'hi' ? 'दस्तावेज कक्ष' : 'Prospectus Vault'}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] group-hover:text-white">06 →</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-2 group-hover:text-white">
                    {lang === 'mr' ? '१२ कायदेशीर मसुदा करार' : lang === 'hi' ? '१२ कानूनी दस्तावेज' : 'Institutional Legal Vault'}
                  </h4>
                  <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                    {lang === 'mr' ? 'त्रिपक्षीय करार, ७/१२ बोजा मसुदा व ३०-वर्षीय सर्च रिपोर्ट.' : lang === 'hi' ? 'त्रिपक्षीय अनुबंध व ३० वर्षीय सर्च रिपोर्ट।' : 'Tripartite contracts, mortgage deed formats & 30-year NEC drafts.'}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* ─── 3. CIRCULAR BIO-ECONOMY: 7 INTERLINKED REVENUE ENGINES ─── */}
        <section id="circular" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {d.circular.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {d.circular.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {d.circular.subtext}
            </p>
          </div>

          {/* Synergy Flow Ribbon */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#12151D] border border-white/[0.08] text-xs text-[#94A3B8] font-medium leading-relaxed">
            <span className="font-bold text-[#F8FAFC] block sm:inline mb-1 sm:mb-0 mr-2">
              {lang === 'mr' ? 'एकात्मिक चक्रीय समीकरण:' : lang === 'hi' ? 'सर्कुलर इकोसिस्टम समीकरण:' : 'Circular Synergy Equation:'}
            </span>
            <span>{d.circular.synergyFormula}</span>
          </div>

          {/* 5-Node Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/[0.08] no-scrollbar">
            {d.circular.nodes.map((node, idx) => (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveCircularNode(idx)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 ${
                  activeCircularNode === idx
                    ? 'bg-[#12151D] text-[#F8FAFC] border border-white/20 shadow-xs'
                    : 'bg-[#12151D]/60 hover:bg-[#12151D] text-[#94A3B8] border border-white/[0.08]'
                }`}
              >
                <span className="font-mono text-[10px] text-[#D4AF37] font-bold">{node.icon}</span>
                <span>{node.stepNumber}</span>
              </button>
            ))}
          </div>

          {/* Active Node Detail Card */}
          <div className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <span className="inline-block px-2.5 py-1 rounded-full bg-[#12151D] text-[#D4AF37] text-[11px] font-bold">
                  {currentCircular.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-2 flex items-center gap-2">
                  <span className="font-mono text-xs text-[#D4AF37] font-bold px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08]">{currentCircular.icon}</span>
                  <span>{currentCircular.title}</span>
                </h3>
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#059669] bg-[#090A0D]/80 px-3 py-1.5 rounded-xl border border-white/[0.08]">
                {currentCircular.capacity}
              </div>
            </div>

            <p className="mt-4 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              {currentCircular.outputSummary}
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block mb-1">
                  {lang === 'mr' ? 'चक्रीय इनपुट (कच्चा माल)' : lang === 'hi' ? 'सर्कुलर इनपुट (कच्चा माल)' : 'Circular Input'}
                </span>
                <p className="text-[#94A3B8] leading-relaxed">{currentCircular.circularInput}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                <span className="text-[10px] font-bold text-[#059669] uppercase tracking-wider block mb-1">
                  {lang === 'mr' ? 'चक्रीय आउटपुट (उत्पादने)' : lang === 'hi' ? 'सर्कुलर आउटपुट (उत्पाद)' : 'Circular Output'}
                </span>
                <p className="text-[#94A3B8] leading-relaxed">{currentCircular.circularOutput}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                <span className="text-[10px] font-bold text-[#F8FAFC] uppercase tracking-wider block mb-1">
                  {lang === 'mr' ? 'आर्थिक परिणाम व नफा' : lang === 'hi' ? 'आर्थिक प्रभाव एवं लाभ' : 'Financial Impact'}
                </span>
                <p className="text-[#94A3B8] font-semibold leading-relaxed">{currentCircular.financialImpact}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 4. 3-LAYER SECURITY HIERARCHY & 120-DAY EXECUTION TIMELINE ─── */}
        <section id="security" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {d.securityLayers.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {d.securityLayers.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {d.securityLayers.subtext}
            </p>
          </div>

          {/* 3 Security Layer Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {d.securityLayers.layers.map((layer, idx) => (
              <div
                key={layer.id}
                onClick={() => setActiveSecurityLayer(idx)}
                className={`p-6 sm:p-7 rounded-2xl transition-all cursor-pointer flex flex-col justify-between ${
                  activeSecurityLayer === idx
                    ? 'bg-[#12151D]/90 border-2 border-[#0F2A1D] shadow-md -translate-y-1'
                    : 'bg-[#12151D]/90 border border-white/[0.08] hover:border-[#B4C5BA] shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#D4AF37] uppercase tracking-wider">
                      {layer.layer}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#12151D] text-[#F8FAFC]">
                      {layer.badge}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC] mt-2.5 leading-snug">
                    {layer.title}
                  </h3>

                  <div className="mt-2 text-[11px] text-[#94A3B8] font-medium">
                    {layer.institution}
                  </div>

                  <p className="mt-3 text-xs text-[#94A3B8] leading-relaxed">
                    {layer.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-white/[0.08] space-y-1.5 text-xs">
                    {layer.features.map((f, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[11px] text-[#94A3B8]">
                        <span className="text-[#059669] font-bold">✓</span>
                        <span className="leading-tight">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-white/[0.08] text-[11px] text-[#D4AF37] font-semibold leading-relaxed">
                  {layer.remedy}
                </div>
              </div>
            ))}
          </div>

          {/* 120-Day Execution Timeline (Step-by-Step) */}
          <div className="mt-12 space-y-6">
            <div className="max-w-2xl">
              <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                {d.securityLayers.timelineEyebrow}
              </span>
              <h3 className="text-xl sm:text-3xl font-bold text-[#F8FAFC] mt-1">
                {d.securityLayers.timelineHeading}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                {d.securityLayers.timelineSubtext}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {d.securityLayers.timelineSteps.map((s) => (
                <div
                  key={s.step}
                  className="p-5 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 rounded-xl bg-[#12151D] text-[#FAF9F5] flex items-center justify-center font-bold text-xs">
                        0{s.step}
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#12151D] text-[#94A3B8]">
                        {s.timeline}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#F8FAFC]">{s.title}</h4>
                    <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">{s.desc}</p>
                  </div>
                  <div className="mt-4 pt-2.5 border-t border-white/[0.08] text-[10px] font-bold text-[#059669]">
                    {s.badge}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <Link
                href="/invest/collateral"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-[#E5C378] text-xs font-bold transition-all shadow-xs"
              >
                <span></span>
                <span>
                  {lang === 'mr'
                    ? '२X तारण सुरक्षा व गहाणखत प्रक्रियेचे स्वतंत्र सविस्तर पान उघडा'
                    : lang === 'hi'
                    ? '२X कोलेटरल सुरक्षा व पंजीकरण प्रक्रिया का समर्पित पेज खोलें'
                    : 'Open Dedicated 2X Collateral Security & Mortgage Page'}
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ─── 5. VERIFIED LAND LOCATIONS, PROJECTED ASSETS & CORPORATE OFFICE ─── */}
        <section id="land" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {t.landPortfolio.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {t.landPortfolio.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {t.landPortfolio.subtext}
            </p>
          </div>

          {/* Current Land Portfolio Cards */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#94A3B8] uppercase tracking-wide">
              {t.landPortfolio.currentHeading}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {t.landPortfolio.currentLands.map((land) => (
                <div
                  key={land.title}
                  className="p-6 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[#D4AF37] text-[10px] font-bold">
                      {land.badge}
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-[#F8FAFC] mt-3">
                      {land.title}
                    </h4>
                    <p className="text-xs text-[#94A3B8] mt-1">{land.location}</p>
                    <div className="mt-4 pt-3 border-t border-white/[0.08] space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#94A3B8]">{land.area}</span>
                        <span className="font-bold text-[#059669] text-right">
                          {land.valuation}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-[11px] text-[#94A3B8] leading-relaxed bg-[#090A0D]/80 p-2.5 rounded-xl border border-white/[0.08]">
                    {land.note}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Projected Assets & Office Location Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Projected Expansion */}
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#94A3B8] uppercase tracking-wide">
                  {t.landPortfolio.projectedHeading}
                </h3>
                <div className="mt-4 divide-y divide-white/[0.06]">
                  {t.landPortfolio.projectedLands.map((proj) => (
                    <div
                      key={proj.category}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#F8FAFC]">{proj.area}</span>
                          <span className="text-xs font-semibold text-[#94A3B8]">
                            • {proj.category}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#94A3B8] mt-0.5">{proj.location}</div>
                      </div>
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-[#12151D] text-[#94A3B8] text-[11px] font-semibold shrink-0 self-start sm:self-center">
                        {proj.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Official Corporate Office Card */}
            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#12151D] border border-white/[0.08] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                  {t.landPortfolio.officeHeading}
                </h3>
                <h4 className="text-lg font-bold text-[#F8FAFC] mt-2">
                  {t.landPortfolio.officeDetails.title}
                </h4>
                <div className="mt-3 inline-block px-3 py-1 rounded-lg bg-[#12151D] text-[#E5C378] text-xs font-bold">
                  {t.landPortfolio.officeDetails.sqft}
                </div>
                <p className="mt-3 text-sm font-semibold text-[#F8FAFC] leading-relaxed">
                  {t.landPortfolio.officeDetails.address}
                </p>
              </div>
              <p className="mt-4 pt-3 border-t border-white/[0.08] text-xs text-[#94A3B8] leading-relaxed">
                {t.landPortfolio.officeDetails.note}
              </p>
            </div>
          </div>
        </section>

        {/* ─── 6. 50-ACRE RAW MATERIAL & FARMING MODEL (SAVINGS & BIOMASS) ─── */}
        <section id="farming" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {t.economics.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {t.economics.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {t.economics.subtext}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {t.economics.cards.map((card, idx) => (
              <div
                key={card.crop}
                onClick={() => setActiveFarmingZone(idx)}
                className={`p-6 rounded-2xl bg-[#12151D]/90 border shadow-xs flex flex-col justify-between cursor-pointer transition-all ${
                  activeFarmingZone === idx ? 'border-2 border-[#0F2A1D] shadow-md' : 'border-white/[0.08]'
                }`}
              >
                <div>
                  <div
                    style={{ color: card.accentColor }}
                    className="flex items-center justify-between text-xs font-bold"
                  >
                    <span>{card.area}</span>
                    <span>{card.crop}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#F8FAFC] mt-2">{card.title}</h3>
                  <div className="mt-4 space-y-2 text-xs text-[#94A3B8]">
                    {card.rows.map((r) => (
                      <div key={r.label} className="flex justify-between py-1 border-b border-white/[0.08]">
                        <span>{r.label}</span>
                        <span className="font-bold text-[#F8FAFC]">{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-6 pt-3 border-t border-white/[0.08]">
                  <div className="text-[11px] text-[#94A3B8]">{card.savingLabel}</div>
                  <div
                    style={{ color: card.accentColor }}
                    className="text-xl font-bold"
                  >
                    {card.savingValue}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 7-Year Savings Banner */}
          <div className="p-6 sm:p-7 rounded-2xl bg-[#12151D] border border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wide">
                {t.economics.totalLabel}
              </div>
              <div className="text-sm text-[#94A3B8] mt-1">{t.economics.totalBreakdown}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
                {t.economics.totalAnnual}{' '}
                <span className="text-sm font-normal text-[#94A3B8]">{t.economics.perYear}</span>
              </div>
              <div className="text-xs font-semibold text-[#059669]">{t.economics.total7Yr}</div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Link
              href="/invest/land"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-[#E5C378] text-xs font-bold transition-all shadow-xs"
            >
              <span></span>
              <span>
                {lang === 'mr'
                  ? '५० एकर स्वयंपूर्ण शेतीचे सविस्तर तांत्रिक मॉडेल उघडा'
                  : lang === 'hi'
                  ? '५० एकड़ मॉडल का विस्तृत पेज खोलें'
                  : 'Open 50-Acre Detailed Agro Model Page'}
              </span>
              <span>→</span>
            </Link>
          </div>
        </section>

        {/* ─── 7. 7 PHYSICAL BUSINESS PROJECTS ─── */}
        <section id="projects" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {t.projectsSection.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {t.projectsSection.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {t.projectsSection.subtext}
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/[0.08] no-scrollbar">
            {t.projectsSection.items.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveProject(idx)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeProject === idx
                    ? 'bg-[#12151D] text-white shadow-xs'
                    : 'bg-[#12151D]/90 hover:bg-white/[0.08] text-[#94A3B8] border border-white/[0.08]'
                }`}
              >
                {t.projectsSection.tabPrefix} {p.id}
              </button>
            ))}
          </div>

          <div className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-0">
            <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto min-h-[260px] bg-slate-900">
              <img
                src={currentProject.image}
                alt={currentProject.title}
                className="w-full h-full object-cover"
                loading="eager"
              />
              <div className="absolute top-3 left-3 bg-[#0F2A1D]/90 text-[#E5C378] text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-xs">
                {currentProject.tag}
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] leading-tight">
                  {currentProject.title}
                </h3>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-[#94A3B8] font-medium">
                    {currentProject.capacity}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#12151D] text-[#D4AF37] font-semibold">
                    {currentProject.revenue}
                  </span>
                </div>

                <p className="mt-4 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                  {currentProject.summary}
                </p>

                <div className="mt-5 space-y-2">
                  {currentProject.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs sm:text-[13px] text-[#94A3B8]">
                      <span className="text-[#059669] font-bold">✓</span>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
                <span>
                  {t.projectsSection.counterLabel} {currentProject.id} / 7
                </span>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/projects/${currentProjectSlug}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-[#E5C378] text-xs font-bold transition-all shadow-xs"
                  >
                    <span></span>
                    <span>
                      {lang === 'mr'
                        ? 'या प्रकल्पाचे स्वतंत्र सविस्तर पान उघडा'
                        : lang === 'hi'
                        ? 'इस प्रोजेक्ट का समर्पित पेज खोलें'
                        : 'View Dedicated Project Page'}
                    </span>
                    <span>→</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveProject((prev) => (prev + 1) % t.projectsSection.items.length)
                    }
                    className="font-bold text-[#F8FAFC] hover:underline cursor-pointer py-1"
                  >
                    {t.projectsSection.nextProject}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ─── ALL 7 DEDICATED PROJECT DOSSIERS DIRECT ACCESS GRID ─── */}
          <div className="pt-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block">
                  {lang === 'mr' ? 'स्वतंत्र तांत्रिक अहवाल' : lang === 'hi' ? 'समर्पित प्रोजेक्ट दस्तावेज' : 'Dedicated Project Dossiers'}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC]">
                  {lang === 'mr'
                    ? 'सर्व ७ प्रत्यक्ष प्रकल्पांची स्वतंत्र सविस्तर पाने'
                    : lang === 'hi'
                    ? 'सभी ७ प्रत्यक्ष परियोजनाओं के समर्पित वेब पेज'
                    : 'Inspect All 7 Commercial Project Pages'}
                </h3>
              </div>
              <span className="text-xs text-[#94A3B8]">
                {lang === 'mr'
                  ? 'संपूर्ण तांत्रिक व कायदेशीर तपशील पाहण्यासाठी क्लिक करा'
                  : lang === 'hi'
                  ? 'तकनीकी व कानूनी विवरण देखने के लिए क्लिक करें'
                  : 'Click any card to inspect full technical dossier'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {PROJECTS_DATA.map((proj) => (
                <Link
                  key={proj.slug}
                  href={`/projects/${proj.slug}`}
                  className="group p-4 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#876527] hover:shadow-md transition-all flex flex-col justify-between space-y-3 cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-900 relative">
                      <img
                        src={proj.image}
                        alt={proj.title[lang]}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#0F2A1D]/90 text-[#E5C378] text-[9px] font-bold backdrop-blur-xs">
                        {lang === 'mr' ? `प्रकल्प ०${proj.id}` : lang === 'hi' ? `प्रोजेक्ट ०${proj.id}` : `Project 0${proj.id}`}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block">
                        {proj.badge[lang]}
                      </span>
                      <h4 className="text-xs sm:text-sm font-bold text-[#F8FAFC] group-hover:text-[#059669] transition-colors line-clamp-2 mt-0.5 leading-snug">
                        {proj.title[lang]}
                      </h4>
                    </div>

                    <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {proj.summary[lang]}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-[11px] font-bold text-[#F8FAFC]">
                    <span className="text-[#059669]">{proj.capex}</span>
                    <span className="group-hover:translate-x-1 transition-transform text-[#D4AF37] flex items-center gap-1">
                      <span>{lang === 'mr' ? 'तपशील पहा' : lang === 'hi' ? 'पेज देखें' : 'Inspect'}</span>
                      <span>→</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 8. INTERACTIVE RETURN & COLLATERAL CALCULATOR ─── */}
        <section id="calculator" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {d.calculator.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {d.calculator.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {d.calculator.subtext}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Controls: Amount Slider */}
            <div className="lg:col-span-5 space-y-6">
              <div className="p-6 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                    {d.calculator.selectAmountLabel}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#12151D] text-[#F8FAFC] text-xs font-bold">
                    {calcData.tierLabelLocal}
                  </span>
                </div>

                <div className="text-3xl sm:text-4xl font-black text-[#F8FAFC] font-mono">
                  ₹{(calculatorAmount / 100000).toFixed(0)} Lakhs
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min={500000}
                  max={5000000}
                  step={500000}
                  value={calculatorAmount}
                  onChange={(e) => setCalculatorAmount(Number(e.target.value))}
                  className="w-full h-2.5 bg-[#12151D] rounded-lg appearance-none cursor-pointer accent-[#0F2A1D]"
                />
                <div className="flex justify-between text-[11px] font-bold text-[#94A3B8]">
                  <span>₹5L</span>
                  <span>₹25L</span>
                  <span>₹50L+</span>
                </div>

                {/* Quick Select Buttons */}
                <div className="grid grid-cols-4 gap-2 pt-2">
                  {[500000, 1000000, 2500000, 5000000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCalculatorAmount(amt)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        calculatorAmount === amt
                          ? 'bg-[#12151D] text-white border border-white/20 shadow-xs'
                          : 'bg-white/[0.05] hover:bg-white/[0.1] text-[#94A3B8] border border-white/[0.08]'
                      }`}
                    >
                      ₹{amt / 100000}L
                    </button>
                  ))}
                </div>

                {/* Action: Open Formal Proposal Modal */}
                <button
                  type="button"
                  onClick={() => setShowProposalModal(true)}
                  className="w-full py-3 rounded-xl bg-[#D4AF37] hover:bg-[#C5A059] text-black font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>{d.calculator.proposalModalTitle}</span>
                </button>
              </div>
            </div>

            {/* Right Output: Real-Time Collateral & Schedule */}
            <div className="lg:col-span-7 space-y-5">
              {/* Highlight KPI Strip */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs">
                  <span className="text-[11px] font-bold text-[#D4AF37] uppercase tracking-wide block">
                    {d.calculator.allocatedLandLabel}
                  </span>
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mt-1">
                    {calcData.allocatedAcres} Acres
                  </div>
                  <span className="text-[11px] text-[#94A3B8] mt-0.5 block">
                    {d.calculator.collateralValuationLabel}: ₹{(calcData.collateralValue / 100000).toFixed(0)} Lakhs (2X)
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-[#12151D] text-white shadow-xs">
                  <span className="text-[11px] font-bold text-[#E5C378] uppercase tracking-wide block">
                    {d.calculator.quarterlyPayoutLabel}
                  </span>
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#E5C378] mt-1">
                    ₹{calcData.quarterlyPayout.toLocaleString('en-IN')}
                  </div>
                  <span className="text-[11px] text-[#B4C5BA] mt-0.5 block">
                    {lang === 'mr' ? 'दर तिमाही RTGS' : lang === 'hi' ? 'हर तिमाही RTGS' : 'Quarterly RTGS'} ({(calcData.quarterlyProfitRate * 100).toFixed(0)}% p.a.)
                  </span>
                </div>
              </div>

              {/* 7-Year Growth Schedule Table */}
              <div className="bg-[#12151D]/90 rounded-2xl border border-white/[0.08] p-5 shadow-xs overflow-x-auto">
                <h4 className="text-xs font-bold text-[#94A3B8] uppercase tracking-wide mb-3">
                  {lang === 'mr' ? '७ वर्षांचे वर्षनिहाय भांडवल वाढ वेळापत्रक:' : lang === 'hi' ? '७ वर्षों का वर्षवार रिटर्न शेड्यूल:' : '7-Year Capital Schedule:'}
                </h4>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                      <th className="py-2">{d.calculator.tableHeaders.year}</th>
                      <th className="py-2 text-right">{d.calculator.tableHeaders.cumulativeCash}</th>
                      <th className="py-2 text-right">{d.calculator.tableHeaders.landCollateral}</th>
                      <th className="py-2 text-right font-bold text-[#F8FAFC]">{d.calculator.tableHeaders.netValue}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {calcData.schedule.map((row) => (
                      <tr key={row.year} className="hover:bg-[#090A0D]/80">
                        <td className="py-2.5 font-bold text-[#F8FAFC]">{row.year}</td>
                        <td className="py-2.5 text-right font-mono text-[#94A3B8]">
                          ₹{(row.cash / 100000).toFixed(2)}L
                        </td>
                        <td className="py-2.5 text-right font-mono text-[#059669]">
                          ₹{(row.landVal / 100000).toFixed(2)}L
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold text-[#D4AF37]">
                          ₹{(row.totalVal / 100000).toFixed(2)}L
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <Link
                  href="/invest/calculator"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-[#E5C378] text-xs font-bold transition-all shadow-xs"
                >
                  <span></span>
                  <span>
                    {lang === 'mr'
                      ? 'स्वतंत्र परतावा सिम्युलेटर व PDF प्रस्ताव डाउनलोड पान उघडा'
                      : lang === 'hi'
                      ? 'समर्पित कैलकुलेटर व PDF प्रपोजल पेज खोलें'
                      : 'Open Dedicated ROI Simulator & PDF Proposal Page'}
                  </span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 9. INVESTMENT TIERS (SILVER, GOLD, PLATINUM, DIAMOND) ─── */}
        <section id="tiers" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {t.tiersSection.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {t.tiersSection.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {t.tiersSection.subtext}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.tiersSection.tiers.map((tier, idx) => {
              const amounts = [500000, 1000000, 2500000, 5000000];
              const isSelected = calculatorAmount === amounts[idx];
              return (
                <div
                  key={tier.name}
                  onClick={() => setCalculatorAmount(amounts[idx])}
                  className={`p-6 rounded-2xl transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#12151D]/90 border-2 border-[#0F2A1D] shadow-md -translate-y-1'
                      : 'bg-[#12151D]/90 border border-white/[0.08] hover:border-[#B4C5BA] shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D4AF37]">
                        {tier.popular ? tier.popularBadge : tier.tierLabel}
                      </span>
                      <input
                        type="radio"
                        name="tierSelect"
                        checked={isSelected}
                        onChange={() => setCalculatorAmount(amounts[idx])}
                        className="accent-[#0F2A1D]"
                      />
                    </div>

                    <h3 className="text-lg font-bold text-[#F8FAFC] mt-2">{tier.name}</h3>
                    <div className="text-2xl font-black text-[#F8FAFC] mt-2">{tier.amount}</div>

                    <div className="mt-4 pt-3 border-t border-white/[0.08] space-y-2 text-xs">
                      <div>
                        <span className="text-[#94A3B8] block">
                          {t.tiersSection.collateralLabel}
                        </span>
                        <strong className="text-[#F8FAFC]">{tier.collateralAcre}</strong>
                      </div>
                      <div>
                        <span className="text-[#94A3B8] block">
                          {t.tiersSection.valuationLabel}
                        </span>
                        <strong className="text-[#059669]">{tier.collateralValue}</strong>
                      </div>
                      <div className="pt-2 border-t border-dashed border-white/[0.08]">
                        <span className="text-[#94A3B8] block">
                          {t.tiersSection.quarterlyLabel}
                        </span>
                        <strong className="text-sm sm:text-base text-[#D4AF37] font-extrabold block mt-0.5">
                          {tier.quarterlyPayout}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCalculatorAmount(amounts[idx]);
                      scrollToSection('contact');
                    }}
                    className={`mt-6 w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#12151D] text-white border border-white/20 shadow-xs'
                        : 'bg-white/[0.05] text-[#94A3B8] hover:bg-white/[0.1] border border-white/[0.08]'
                    }`}
                  >
                    {t.tiersSection.selectCta}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-3">
            <Link
              href="/invest/apply"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#12151D] hover:bg-white/[0.08] border border-white/[0.08] text-[#D4AF37] text-xs sm:text-sm font-bold transition-all shadow-xs"
            >
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#D4AF37]">05</span>
              <span>
                {lang === 'mr'
                  ? '५-टप्पी डिजिटल KYC ऑनबोर्डिंग अर्ज सुरू करा'
                  : lang === 'hi'
                  ? '५-चरणीय डिजिटल KYC आवेदन शुरू करें'
                  : 'Start 5-Step Digital KYC Onboarding Wizard'}
              </span>
              <span>→</span>
            </Link>
          </div>
        </section>

        {/* ─── 10. INSTITUTIONAL LEGAL VAULT & 12-DOCUMENT MASTER CHECKLIST ─── */}
        <section id="vault" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {d.legalVault.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {d.legalVault.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {d.legalVault.subtext}
            </p>
          </div>

          {/* 4 Core Legal Documents Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {d.legalVault.docs.map((docItem) => (
              <div
                key={docItem.id}
                className="p-6 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs flex flex-col justify-between hover:border-[#1B6D45] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#12151D] text-[#F8FAFC] uppercase tracking-wider">
                      {docItem.category}
                    </span>
                    <span className="text-xs font-mono text-[#94A3B8]">
                      {docItem.pages} Pages • {docItem.fileSize}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#F8FAFC] mt-3">{docItem.title}</h3>
                  <span className="text-xs text-[#059669] font-medium block mt-0.5">
                    {docItem.titleLocal}
                  </span>

                  <p className="text-xs text-[#94A3B8] mt-2.5 leading-relaxed">{docItem.summary}</p>

                  {/* Clauses Preview Snippet */}
                  <div className="mt-4 p-3 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] space-y-1.5 text-xs">
                    <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block">
                      {lang === 'mr' ? 'प्रमुख वैधानिक कलमे:' : lang === 'hi' ? 'प्रमुख वैधानिक धाराएं:' : 'Key Clauses:'}
                    </span>
                    {docItem.clauses.slice(0, 2).map((c, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[#94A3B8] text-[11px]">
                        <span className="text-[#059669] font-bold">§</span>
                        <span className="leading-tight">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-white/[0.08] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setSelectedVaultDoc(docItem)}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-[#F8FAFC] border border-white/[0.08] font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>{d.legalVault.previewBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedVaultDoc(docItem)}
                    className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#C5A059] text-black font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <span>{d.legalVault.downloadBtn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 12-Document Mandatory Checklist Accordion / Grid */}
          <div className="mt-10 p-6 sm:p-8 rounded-3xl bg-[#12151D] border border-white/[0.08] space-y-6">
            <div>
              <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                {d.legalVault.checklistEyebrow}
              </span>
              <h3 className="text-lg sm:text-2xl font-bold text-[#F8FAFC] mt-1">
                {d.legalVault.checklistHeading}
              </h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
                {d.legalVault.checklistSubtext}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {d.legalVault.checklist.map((item) => (
                <div
                  key={item.num}
                  className="p-3.5 rounded-xl bg-[#12151D]/90 border border-white/[0.08] text-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#D4AF37]">
                      <span>#{item.num}</span>
                      <span className="text-[#059669]">{item.stage}</span>
                    </div>
                    <div className="font-bold text-[#F8FAFC] mt-1">{item.title}</div>
                    <div className="text-[11px] text-[#94A3B8] mt-0.5">{item.titleLocal}</div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-white/[0.08] flex items-center justify-between text-[10px] text-[#94A3B8]">
                    <span>{item.authority}</span>
                    <span className="font-semibold text-[#F8FAFC]">{item.importance}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3">
              <Link
                href="/invest/documents"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-[#E5C378] text-xs font-bold transition-all shadow-xs"
              >
                <span></span>
                <span>
                  {lang === 'mr'
                    ? 'सर्व १२ कायदेशीर दस्तऐवज व मसुदे (PDF कक्ष) उघडा'
                    : lang === 'hi'
                    ? 'सभी १२ कानूनी दस्तावेज व ड्राफ्ट्स पेज खोलें'
                    : 'Open All 12 Legal Documents & Drafts Vault'}
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ─── 11. PUBLIC 7/12 BOZA & CERTIFICATE VALIDATOR ─── */}
        <section id="validator" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {d.validator.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {d.validator.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {d.validator.subtext}
            </p>
          </div>

          <div className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xs space-y-6">
            {/* Search Input Box */}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={validatorQuery}
                onChange={(e) => setValidatorQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePerformValidation()}
                placeholder={d.validator.placeholder}
                className="flex-1 px-4 py-3 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] text-sm text-[#F8FAFC] focus:outline-hidden focus:border-[#0F2A1D] transition-colors"
              />
              <button
                type="button"
                onClick={() => handlePerformValidation()}
                disabled={validatorSearching}
                className="px-6 py-3 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-white text-xs font-bold transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {validatorSearching ? d.validator.searchingBtn : d.validator.verifyBtn}
              </button>
            </div>

            <p className="text-[11px] text-[#94A3B8]">
              Enter your registered Collateral Certificate ID to inspect statutory land charge verification.
            </p>

            {/* Validation Result Display */}
            {validatorResult && (
              <div className="mt-6 p-6 rounded-2xl bg-[#090A0D]/80 border-2 border-[#1B6D45] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#059669]" />
                    <span className="text-xs font-bold text-[#059669] uppercase tracking-wide">
                      {d.validator.verifiedBadge}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#F8FAFC]">
                    {validatorResult.certificateNo}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[#94A3B8] block">{d.validator.cardLabels.investorName}</span>
                    <strong className="text-[#F8FAFC] text-sm">{validatorResult.investorNameMasked}</strong>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block">{d.validator.cardLabels.surveyNo}</span>
                    <strong className="text-[#F8FAFC]">{validatorResult.surveyNumber} ({validatorResult.allocatedAcreage} Acres)</strong>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block">{d.validator.cardLabels.collateralCoverage}</span>
                    <strong className="text-[#059669] font-bold">{validatorResult.collateralValueFormatted}</strong>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block">{d.validator.cardLabels.mortgageDeed}</span>
                    <strong className="font-mono text-[#F8FAFC]">{validatorResult.mortgageDeedNumber}</strong>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block">{d.validator.cardLabels.mutationFerfar}</span>
                    <strong className="font-mono text-[#F8FAFC]">{validatorResult.mutationOrderNo}</strong>
                  </div>
                  <div>
                    <span className="text-[#94A3B8] block">{d.validator.cardLabels.subRegistrar}</span>
                    <strong className="text-[#F8FAFC]">{validatorResult.subRegistrarOffice}</strong>
                  </div>
                </div>
              </div>
            )}

            {validatorNotFound && (
              <div className="p-4 rounded-xl bg-red-950/30 border border-red-900/50 text-xs text-red-400">
                {d.validator.notFoundText}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#12151D] hover:bg-[#153B29] text-[#E5C378] text-xs font-bold transition-all shadow-xs"
              >
                <span></span>
                <span>
                  {lang === 'mr'
                    ? 'स्वतंत्र पब्लिक सर्टिफिकेट व कोलॅटरल व्हॅलिडेटर उघडा'
                    : lang === 'hi'
                    ? 'समर्पित सर्टिफिकेट वैलिडेटर पेज खोलें'
                    : 'Open Dedicated Certificate & Collateral Validator'}
                </span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ─── 12. 6-STEP STATUTORY ONBOARDING PROCESS (120 DAYS) ─── */}
        <section id="process" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {t.processSection.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {t.processSection.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {t.processSection.subtext}
            </p>
          </div>

          <div className="space-y-4">
            {t.processSection.steps.map((s) => (
              <div
                key={s.step}
                className="p-5 sm:p-6 rounded-2xl bg-[#12151D]/90 border border-white/[0.08] flex items-start gap-4 shadow-xs"
              >
                <div className="w-9 h-9 rounded-xl bg-[#12151D] text-[#E5C378] font-bold text-sm flex items-center justify-center shrink-0">
                  {s.step}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#F8FAFC]">{s.title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ─── 13. FREQUENTLY ASKED INVESTOR QUESTIONS (FAQS) ─── */}
        <section id="faq" className="scroll-mt-24 space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
              {t.faqSection.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
              {t.faqSection.heading}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              {t.faqSection.subtext}
            </p>
          </div>

          <div className="space-y-3">
            {t.faqSection.items.map((f, idx) => (
              <div
                key={f.q}
                className="rounded-2xl bg-[#12151D]/90 border border-white/[0.08] overflow-hidden shadow-xs transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-5 text-left font-bold text-sm sm:text-base text-[#F8FAFC] flex items-center justify-between gap-4 cursor-pointer hover:bg-[#090A0D]/80"
                >
                  <span>{f.q}</span>
                  <span className="text-base text-[#D4AF37] shrink-0 font-bold">
                    {openFaq === idx ? '−' : '+'}
                  </span>
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-[#94A3B8] leading-relaxed border-t border-white/[0.08] whitespace-pre-line">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ─── 14. DIRECT CONSULTATION FORM (SHOOTS TO admin@gddairy.in) ─── */}
        <section id="contact" className="scroll-mt-24 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                  {t.contactSection.eyebrow}
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
                  {t.contactSection.heading}
                </h2>
                <p className="mt-3 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                  {t.contactSection.subtext}
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#12151D] border border-white/[0.08] space-y-4 text-xs text-[#94A3B8]">
                <div>
                  <span className="font-bold text-[#F8FAFC] block">{t.contactSection.officeLabel}</span>
                  <p className="mt-1 leading-relaxed">{t.contactSection.officeAddress}</p>
                </div>
                <div className="pt-3 border-t border-white/[0.08]">
                  <span className="font-bold text-[#F8FAFC] block">{t.contactSection.emailLabel}</span>
                  <a
                    href="mailto:admin@gddairy.in"
                    className="mt-1 text-sm font-bold text-[#059669] hover:underline block"
                  >
                    admin@gddairy.in
                  </a>
                </div>
              </div>
            </div>

            {/* Official Inquiry Form */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-8 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] shadow-xs">
                {submitted ? (
                  <div className="text-center py-8 space-y-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#059669] flex items-center justify-center mx-auto text-2xl font-bold">
                      ✓
                    </div>
                    <h3 className="text-xl font-bold text-[#F8FAFC]">
                      {t.contactSection.successTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto leading-relaxed">
                      {t.contactSection.successBodyPrefix} <strong>admin@gddairy.in</strong> {t.contactSection.successBodySuffix}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-4 px-5 py-2.5 rounded-xl bg-[#12151D] text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      {t.contactSection.newInquiryBtn}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#F8FAFC]">
                        {t.contactSection.formTitle}
                      </h3>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{t.contactSection.formSub}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#94A3B8] mb-1">
                          {t.contactSection.nameLabel} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder={t.contactSection.namePlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#F8FAFC] focus:outline-hidden focus:border-[#0F2A1D]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#94A3B8] mb-1">
                          {t.contactSection.phoneInputLabel} *
                        </label>
                        <input
                          type="tel"
                          required
                          value={formPhone}
                          onChange={(e) => setFormPhone(e.target.value)}
                          placeholder={t.contactSection.phonePlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#F8FAFC] focus:outline-hidden focus:border-[#0F2A1D]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#94A3B8] mb-1">
                        {t.contactSection.emailInputLabel}
                      </label>
                      <input
                        type="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder={t.contactSection.emailPlaceholder}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#F8FAFC] focus:outline-hidden focus:border-[#0F2A1D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#94A3B8] mb-1">
                        {t.contactSection.amountLabel}
                      </label>
                      <div className="p-2.5 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#F8FAFC] font-bold flex justify-between">
                        <span>₹{(calculatorAmount / 100000).toFixed(0)} Lakhs ({calcData.tierLabelLocal})</span>
                        <span className="text-[#059669]">{calcData.allocatedAcres} Acres (2X Cover)</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#94A3B8] mb-1">
                        {t.contactSection.noteLabel}
                      </label>
                      <textarea
                        rows={3}
                        value={formNote}
                        onChange={(e) => setFormNote(e.target.value)}
                        placeholder={t.contactSection.notePlaceholder}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#F8FAFC] focus:outline-hidden focus:border-[#0F2A1D]"
                      />
                    </div>

                    {submitError && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                        {submitError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 rounded-xl bg-[#12151D] hover:bg-[#173F2B] text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? t.contactSection.submittingBtn : t.contactSection.submitBtn}
                    </button>

                    <p className="text-[11px] text-[#94A3B8] text-center">
                      {t.contactSection.privacyNote}
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ─── 15. PROPOSAL MODAL (PRINT-FRIENDLY FORMAL PROPOSAL) ─── */}
      {showProposalModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#12151D]/90 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8">
            <button
              type="button"
              onClick={() => setShowProposalModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 text-lg font-bold cursor-pointer"
            >
              ✕
            </button>

            <div className="border-b border-white/[0.08] pb-4">
              <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block">
                {d.calculator.proposalModalSub}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-1">
                {d.calculator.proposalModalTitle}
              </h3>
            </div>

            <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Capital Allocation:</span>
                <strong className="text-[#F8FAFC] font-mono text-sm">₹{(calculatorAmount / 100000).toFixed(2)} Lakhs</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Registered Land Collateral:</span>
                <strong className="text-[#059669] font-bold">{calcData.allocatedAcres} Acres (2X Cover)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Land Benchmark Valuation:</span>
                <strong className="text-[#F8FAFC]">₹{(calcData.collateralValue / 100000).toFixed(2)} Lakhs (@ ₹20L/Acre)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Return:</span>
                <strong className="text-[#D4AF37]">
                  {`Quarterly RTGS (₹${calcData.quarterlyPayout.toLocaleString('en-IN')} / Qtr)`}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Statutory Legal Deadline:</span>
                <strong className="text-[#F8FAFC]">Collateral Documents Completed within 120 Days</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94A3B8]">Head Office:</span>
                <span className="text-[#F8FAFC]">Level 1 & 2, Amrutdhara Apt, Powai Naka, Satara</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-[#12151D] text-white text-xs font-bold hover:bg-[#153B29] transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span></span>
                <span>{d.calculator.proposalPrintBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowProposalModal(false)}
                className="px-4 py-2.5 rounded-xl bg-white/[0.05] text-[#94A3B8] text-xs font-semibold hover:bg-white/[0.1] border border-white/[0.08] transition-all cursor-pointer"
              >
                {d.calculator.proposalCloseBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 16. CLAUSE VIEWER MODAL (LEGAL VAULT DRAFTS) ─── */}
      {selectedVaultDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#12151D]/90 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8">
            <button
              type="button"
              onClick={() => setSelectedVaultDoc(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 text-lg font-bold cursor-pointer"
            >
              ✕
            </button>

            <div className="border-b border-white/[0.08] pb-4">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#12151D] text-[#F8FAFC] uppercase tracking-wider">
                {selectedVaultDoc.category}
              </span>
              <h3 className="text-xl font-bold text-[#F8FAFC] mt-2">
                {selectedVaultDoc.title}
              </h3>
              <p className="text-xs text-[#059669] mt-0.5">{selectedVaultDoc.titleLocal}</p>
            </div>

            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {selectedVaultDoc.summary}
            </p>

            <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] space-y-2.5 text-xs">
              <span className="text-[11px] font-bold text-[#F8FAFC] uppercase tracking-wider block">
                {d.legalVault.clauseModalTitle}:
              </span>
              {selectedVaultDoc.clauses.map((c, idx) => (
                <div key={idx} className="flex items-start gap-2 text-[#94A3B8] text-xs leading-relaxed">
                  <span className="text-[#059669] font-bold">§</span>
                  <span>{c}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-[#94A3B8]">
                {selectedVaultDoc.pages} Pages • {selectedVaultDoc.fileSize}
              </span>
              <button
                type="button"
                onClick={() => setSelectedVaultDoc(null)}
                className="px-5 py-2.5 rounded-xl bg-[#12151D] text-white text-xs font-bold hover:bg-[#153B29] transition-all cursor-pointer"
              >
                {d.calculator.proposalCloseBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 17. CORPORATE MINIMAL FOOTER ─── */}
      <footer className="border-t border-white/[0.08] bg-[#090A0D]/80 py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[#94A3B8]">
          <div className="text-center sm:text-left space-y-1">
            <div className="font-bold text-[#F8FAFC] text-sm">{t.footer.companyName}</div>
            <p>{t.footer.regLine}</p>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-[#94A3B8] hover:text-[#F8FAFC] font-semibold transition-colors cursor-pointer"
            >
              {t.footer.backToTop}
            </button>
            <Link
              href="/"
              className="font-bold text-[#059669] hover:underline transition-colors"
            >
              {t.footer.retailLink} →
            </Link>
          </div>
        </div>
      </footer>
      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock currentPath="/invest" />
    </div>
  );
}
