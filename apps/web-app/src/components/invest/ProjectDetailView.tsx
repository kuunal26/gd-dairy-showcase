'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { ProjectDetail, PROJECTS_DATA } from './projectsData';
import { PortalLang } from './investorTranslations';

interface ProjectDetailViewProps {
  project: ProjectDetail;
}

const LANG_OPTIONS: { code: PortalLang; label: string }[] = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
];

function localizeValue(text: string, lang: PortalLang): string {
  if (lang === 'mr') return text;
  if (lang === 'hi') {
    return text
      .replace(/महिने/g, 'महीने')
      .replace(/दिवस/g, 'दिन')
      .replace(/वर्ष/g, 'वर्ष')
      .replace(/नफा/g, 'लाभ')
      .replace(/तारण/g, 'कोलेटरल')
      .replace(/क्षमता/g, 'क्षमता');
  }
  return text
    .replace(/₹([०-९\d.]+)\s*कोटी/g, '₹$1 Cr')
    .replace(/₹([०-९\d.]+)\s*लाख/g, '₹$1 Lakh')
    .replace(/कोटी/g, 'Cr')
    .replace(/लाख/g, 'Lakh')
    .replace(/महिने\s*([०-९\d]+)–([०-९\d]+)/g, 'Months $1–$2')
    .replace(/महिने\s*([०-९\d]+)\+/g, 'Months $1+')
    .replace(/दिवस\s*([०-९\d]+)–([०-९\d]+)/g, 'Days $1–$2')
    .replace(/दिवस\s*([०-९\d]+)\+/g, 'Days $1+')
    .replace(/वर्ष\s*([०-९\d]+)/g, 'Year $1')
    .replace(/वर्ष/g, 'Yr')
    .replace(/कार्बन क्रेडिट्स/g, 'Carbon Credits')
    .replace(/सर्वाधिक नफा मार्जिन/g, 'Peak EBITDA Margin')
    .replace(/निव्वळ नफा मार्जिन/g, 'Net EBITDA Margin')
    .replace(/नफा मार्जिन/g, 'Operating Margin')
    .replace(/कायदेशीर तारण सुरक्षा \(१००% मुद्दल सुरक्षित\)/g, 'Statutory 2X Collateral (100% Principal Backed)')
    .replace(/तारण क्षमता/g, 'Collateral Capacity')
    .replace(/बचत/g, 'Savings')
    .replace(/एकूण मूल्य/g, 'Total Value')
    .replace(/[०-९]/g, (d) => '0123456789'['०१२३४५६७८९'.indexOf(d)]);
}

export default function ProjectDetailView({ project }: ProjectDetailViewProps) {
  const [lang, setLang] = useState<PortalLang>('mr');

  const currentIndex = PROJECTS_DATA.findIndex((p) => p.slug === project.slug);
  const prevProject =
    PROJECTS_DATA[(currentIndex - 1 + PROJECTS_DATA.length) % PROJECTS_DATA.length];
  const nextProject = PROJECTS_DATA[(currentIndex + 1) % PROJECTS_DATA.length];

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-[#38BDF8]/30 selection:text-white pb-36">
      {/* ─── 4DX UNIVERSAL NAVBAR ─── */}
      <InvestNav />

      {/* ─── BREADCRUMB, SIBLING NAV & LANGUAGE TOGGLE ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <Link href="/invest#projects" className="hover:text-[#38BDF8] transition-colors flex items-center gap-1 font-medium">
              <span>←</span>
              <span>{lang === 'mr' ? 'सर्व ७ प्रकल्प' : lang === 'hi' ? 'सभी ७ प्रोजेक्ट' : 'All 7 Projects'}</span>
            </Link>
            <span className="text-[rgba(255,255,255,0.08)]">/</span>
            <span className="text-[#38BDF8] font-bold">प्रकल्प ०{project.id}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Selector */}
            <div className="inline-flex items-center p-0.5 rounded-xl bg-[#12151D] border border-white/[0.08]">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    lang === opt.code
                      ? 'bg-white text-[#090A0D] shadow-md shadow-emerald-950/40'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <a
              href="mailto:admin@gddairy.in"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#12151D] hover:bg-white/[0.08] border border-white/[0.08] text-[#38BDF8] text-xs font-semibold transition-all cursor-pointer"
            >
              
              <span>admin@gddairy.in</span>
            </a>
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-12">
        {/* ─── PROJECT HERO HEADER ─── */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669] text-xs font-bold shadow-md shadow-emerald-950/30">
              {project.badge[lang]}
            </span>
            <span className="text-xs text-[#94A3B8] flex items-center gap-1">
              
              <span>{project.location[lang]}</span>
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#12151D] text-[#38BDF8] border border-[#38BDF8]/30 font-mono">
              प्रकल्प ०{project.id} / ०७
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            {project.title[lang]}
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed max-w-4xl">
            {project.subtitle[lang]}
          </p>

          {/* Key KPI Strip */}
          <div className="pt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] transition-all shadow-xl">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                {lang === 'mr' ? 'प्रकल्प क्षमता' : lang === 'hi' ? 'संयंत्र क्षमता' : 'Operational Capacity'}
              </span>
              <div className="text-base sm:text-lg font-bold text-[#F8FAFC] mt-1.5 font-mono">
                {project.capacity[lang]}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#059669] transition-all shadow-xl">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                {lang === 'mr' ? 'भांडवली गुंतवणूक' : lang === 'hi' ? 'पूंजी निवेश' : 'Capital Expenditure'}
              </span>
              <div className="text-base sm:text-lg font-bold text-[#059669] mt-1.5 font-mono">
                {localizeValue(project.capex, lang)}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#D4AF37] transition-all shadow-xl">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                {lang === 'mr' ? 'अपेक्षित वार्षिक महसूल' : lang === 'hi' ? 'वार्षिक राजस्व' : 'Annual Revenue'}
              </span>
              <div className="text-base sm:text-lg font-bold text-[#D4AF37] mt-1.5 font-mono">
                {localizeValue(project.revenue, lang)}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] transition-all shadow-xl">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                {lang === 'mr' ? 'नफा प्रमाण' : lang === 'hi' ? 'लाभ मार्जिन' : 'Operating Margin'}
              </span>
              <div className="text-base sm:text-lg font-bold text-[#38BDF8] mt-1.5 font-mono">
                {localizeValue(project.ebitda, lang)}
              </div>
            </div>
          </div>
        </section>

        {/* ─── HERO PHOTO & VISUAL ─── */}
        <section className="rounded-3xl overflow-hidden border border-white/[0.08] bg-[#090A0D] shadow-2xl aspect-[16/9] max-h-[460px] relative">
          <img
            src={project.image}
            alt={project.title[lang]}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-4 left-4 right-4 bg-[#090A0D]/90 backdrop-blur-md p-4 rounded-2xl border border-white/[0.08] text-white text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xl">
            <span className="flex items-center gap-1.5">
              
              <span className="text-[#94A3B8]">{project.location[lang]}</span>
            </span>
            <span className="font-mono text-[#D4AF37] font-bold">GD Dairy Agro Park • Project 0{project.id}</span>
          </div>
        </section>

        {/* ─── LEGAL CLARIFICATION NOTICE (CRITICAL FOR NISRALE & COLLATERAL) ─── */}
        {project.legalNotice && (
          <div className="p-5 sm:p-6 rounded-3xl bg-[#12151D]/90 border border-[#D4AF37]/50 text-xs sm:text-sm text-[#94A3B8] leading-relaxed shadow-xl">
            <strong className="text-[#D4AF37] block mb-1 font-bold text-sm">
              {lang === 'mr' ? 'कायदेशीर व मालमत्ता स्पष्टता (Legal Notice):' : lang === 'hi' ? 'कानूनी एवं संपत्ति स्पष्टीकरण:' : 'Legal & Asset Notice:'}
            </strong>
            <p className="mt-1 leading-relaxed">{project.legalNotice[lang]}</p>
          </div>
        )}

        {/* ─── EXECUTIVE OVERVIEW & PURPOSE ─── */}
        <section className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xl space-y-6">
          <div>
            <span className="text-xs font-bold text-[#059669] uppercase tracking-wider block">
              {lang === 'mr' ? 'प्रकल्प सविस्तर परिचय' : lang === 'hi' ? 'परियोजना विस्तृत विवरण' : 'Executive Overview'}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-1.5">
              {lang === 'mr' ? 'प्रकल्पाची रचना, उद्दिष्ट आणि व्यावसायिक महत्त्व' : lang === 'hi' ? 'परियोजना की संरचना एवं महत्व' : 'Project Architecture & Commercial Objective'}
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed whitespace-pre-line">
            {project.overview[lang]}
          </p>

          {/* Highlights Checklist */}
          <div className="pt-5 border-t border-white/[0.08] space-y-3">
            <h3 className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wide">
              {lang === 'mr' ? 'महत्त्वाची ठळक वैशिष्ट्ये:' : lang === 'hi' ? 'प्रमुख विशेषताएं:' : 'Key Highlights:'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#94A3B8]">
              {project.highlights[lang].map((h, i) => (
                <div key={i} className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                  <span className="text-[#059669] font-bold">✓</span>
                  <span className="leading-relaxed">{h}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── TECHNICAL SPECIFICATIONS TABLE ─── */}
        <section className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xl space-y-4">
          <span className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider block">
            {lang === 'mr' ? 'तांत्रिक मापदंड' : lang === 'hi' ? 'तकनीकी विनिर्देश' : 'Technical Specifications'}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
            {lang === 'mr' ? 'इंजिनिअरिंग व उत्पादन तपशील' : lang === 'hi' ? 'इंजीनियरिंग एवं उत्पादन विवरण' : 'Engineering & Production Parameters'}
          </h2>

          <div className="divide-y divide-[rgba(255,255,255,0.08)] text-xs">
            {project.technicalSpecs.map((spec, i) => (
              <div key={i} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <span className="font-semibold text-[#94A3B8]">{spec.label[lang]}</span>
                <span className="font-bold text-[#F8FAFC] sm:text-right font-mono">{spec.value[lang]}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ─── PHOTOREALISTIC ENGINEERING & FACILITY SHOWCASE ─── */}
        {project.galleryImages && project.galleryImages.length > 0 && (
          <section className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xl space-y-6">
            <div>
              <span className="text-xs font-bold text-[#059669] uppercase tracking-wider block">
                {lang === 'mr' ? 'प्रत्यक्ष छायाचित्रे व पायाभूत सुविधा' : lang === 'hi' ? 'वास्तविक तस्वीरें एवं सुविधाएं' : 'Facility & Technical Showcase'}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-1">
                {lang === 'mr' ? 'प्रकल्प पायाभूत सुविधा व यंत्रसामग्री' : lang === 'hi' ? 'परियोजना बुनियादी ढांचा व मशीनरी' : 'Operational Infrastructure & Plant Views'}
              </h2>
            </div>

            <div className={`grid grid-cols-1 ${project.galleryImages.length > 1 ? 'md:grid-cols-2' : ''} gap-5`}>
              {project.galleryImages.map((img, idx) => (
                <div key={idx} className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#090A0D] flex flex-col justify-between group">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img
                      src={img.url}
                      alt={img.caption[lang]}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 bg-[#090A0D]/90 border-t border-white/[0.06]">
                    <span className="text-xs text-[#94A3B8] font-medium leading-relaxed block">
                      {img.caption[lang]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── CIRCULAR INTEGRATION (INPUTS & OUTPUTS) ─── */}
        <section className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xl space-y-4">
          <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider block">
            {lang === 'mr' ? 'चक्रीय अर्थव्यवस्थेशी जोडणी' : lang === 'hi' ? 'सर्कुलर मॉडल एकीकरण' : 'Circular Economy Synergy'}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
            {lang === 'mr' ? 'शून्य कचरा व इन-हाउस कच्चा माल पुरवठा' : lang === 'hi' ? 'शून्य अपशिष्ट एवं कच्चा माल आपूर्ति' : 'Zero-Waste Inflow & Outflow Integration'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
            <div className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
              <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block mb-1.5">
                {lang === 'mr' ? 'या प्रकल्पाला मिळणारा इनपुट (कच्चा माल):' : lang === 'hi' ? 'आने वाला कच्चा माल (इनपुट):' : 'Circular Input Feedstock:'}
              </span>
              <p className="text-[#94A3B8] leading-relaxed mt-1">
                {project.circularInput[lang]}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
              <span className="text-[10px] font-bold text-[#059669] uppercase tracking-wider block mb-1.5">
                {lang === 'mr' ? 'या प्रकल्पातून इतर युनिट्सना जाणारे आउटपुट:' : lang === 'hi' ? 'उत्पादित आउटपुट:' : 'Circular Output to Other Units:'}
              </span>
              <p className="text-[#94A3B8] leading-relaxed mt-1">
                {project.circularOutput[lang]}
              </p>
            </div>
          </div>
        </section>

        {/* ─── EXECUTION MILESTONES ─── */}
        <section className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-8 shadow-xl space-y-4">
          <span className="text-xs font-bold text-[#059669] uppercase tracking-wider block">
            {lang === 'mr' ? 'अंमलबजावणी वेळापत्रक' : lang === 'hi' ? 'क्रियान्वयन समयसीमा' : 'Implementation Roadmap'}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
            {lang === 'mr' ? 'टप्प्याटप्प्याने उभारणी व उत्पादन टप्पे' : lang === 'hi' ? 'चरणबद्ध संस्थापना एवं उत्पादन' : 'Phased Commissioning Milestones'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {project.milestones.map((m, i) => (
              <div key={i} className="p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] flex flex-col justify-between">
                <div>
                  <span className="px-2.5 py-1 rounded-full bg-[#12151D] text-[#38BDF8] border border-[#38BDF8]/30 text-[10px] font-bold font-mono">
                    {localizeValue(m.timeline, lang)}
                  </span>
                  <h4 className="text-sm font-bold text-[#F8FAFC] mt-3">{m.title[lang]}</h4>
                  <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">{m.desc[lang]}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ─── PREVIOUS / NEXT PROJECT NAVIGATION (ZERO-FRICTION MATRIX) ─── */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-white/[0.08] pt-8 gap-4 text-xs">
          <Link
            href={`/projects/${prevProject.slug}`}
            className="w-full sm:w-auto p-3.5 rounded-2xl bg-[#12151D] hover:bg-white/[0.08] border border-white/[0.08] text-[#94A3B8] hover:text-[#F8FAFC] font-bold flex items-center justify-center sm:justify-start gap-2 transition-all"
          >
            <span>←</span>
            <span>{prevProject.title[lang].split(':')[0]}</span>
          </Link>

          <Link
            href="/invest#projects"
            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#090A0D] hover:bg-[#12151D] border border-[#38BDF8]/40 text-[#38BDF8] font-bold text-center transition-all"
          >
            {lang === 'mr' ? 'सर्व ७ प्रकल्प पहा' : lang === 'hi' ? 'सभी ७ प्रोजेक्ट देखें' : 'View All 7 Projects'}
          </Link>

          <Link
            href={`/projects/${nextProject.slug}`}
            className="w-full sm:w-auto p-3.5 rounded-2xl bg-[#12151D] hover:bg-white/[0.08] border border-white/[0.08] text-[#D4AF37] hover:text-amber-300 font-bold flex items-center justify-center sm:justify-end gap-2 transition-all"
          >
            <span>{nextProject.title[lang].split(':')[0]}</span>
            <span>→</span>
          </Link>
        </div>

        {/* ─── DIRECT INQUIRY CTA ─── */}
        <section className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-[#12151D] to-[#090A0D] border border-[#38BDF8]/40 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-2xl">
          <div>
            <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider block">
              {lang === 'mr' ? 'गुंतवणूक व प्रकल्प पाहणी' : lang === 'hi' ? 'निवेश एवं स्थल निरीक्षण' : 'Investor Consultation'}
            </span>
            <h3 className="text-lg sm:text-2xl font-black mt-1.5 text-[#F8FAFC]">
              {lang === 'mr' ? 'या प्रकल्पाबाबत सविस्तर माहिती व भेट निश्चित करा' : lang === 'hi' ? 'इस प्रोजेक्ट के लिए विस्तृत जानकारी प्राप्त करें' : 'Schedule a Technical Briefing on This Project'}
            </h3>
            <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
              {lang === 'mr' ? 'अधिकृत ईमेल: admin@gddairy.in • कॉर्पोरेट ऑफिस: अमृतधरा अपार्टमेंट, पोवई नाका, सातारा' : lang === 'hi' ? 'ईमेल: admin@gddairy.in • कार्यालय: अमृतधरा अपार्टमेंट, पोवई नाका, सातारा' : 'Official Email: admin@gddairy.in • Office: Level 1 & 2 Amrutdhara Apt, Powai Naka, Satara'}
            </p>
          </div>

          <a
            href={`mailto:admin@gddairy.in?subject=${encodeURIComponent(`Inquiry regarding ${project.title.en}`)}`}
            className="px-6 py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-amber-400 text-[#090A0D] font-black text-xs shrink-0 transition-all shadow-lg shadow-amber-950/50 cursor-pointer"
          >
            {lang === 'mr' ? 'ईमेलद्वारे माहिती मागवा →' : lang === 'hi' ? 'ईमेल भेजें →' : 'Send Direct Inquiry →'}
          </a>
        </section>
      </main>

      {/* ─── CORPORATE MINIMAL FOOTER ─── */}
      <footer className="border-t border-white/[0.08] bg-[#090A0D] py-10 px-4 sm:px-6 mt-16">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <div className="text-center sm:text-left space-y-1">
            <div className="font-bold text-[#F8FAFC] text-sm">जीडी डेअरी • जीडी ग्रामशक्ती फार्मर प्रोड्युसर कंपनी लि.</div>
            <p className="text-[11px] text-[#94A3B8]">कॉर्पोरेट ऑफिस: ४,००० चौ. फूट (लेव्हल १ व २), अमृतधरा अपार्टमेंट, पोवई नाका, सातारा — ४१५००१</p>
          </div>
          <Link href="/invest" className="font-bold text-[#38BDF8] hover:underline">
            ← {lang === 'mr' ? 'मुख्य गुंतवणूकदार दालन' : lang === 'hi' ? 'मुख्य निवेशक पोर्टल' : 'Main Investor Portal'}
          </Link>
        </div>
      </footer>

      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock />
    </div>
  );
}
