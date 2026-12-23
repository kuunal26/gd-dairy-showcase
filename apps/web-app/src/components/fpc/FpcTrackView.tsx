'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

interface FpcTrackViewProps {
  initialAppId?: string;
  onBack: () => void;
  onRegister: () => void;
}

export default function FpcTrackView({
  initialAppId = '',
  onBack,
  onRegister,
}: FpcTrackViewProps) {
  const [lang, setLang] = useState<'mr' | 'en'>('mr');
  const [queryInput, setQueryInput] = useState(initialAppId);
  const [loading, setLoading] = useState(false);
  const [application, setApplication] = useState<any | null>(null);
  const [errorNotice, setErrorNotice] = useState('');

  const searchApplication = async (searchVal?: string) => {
    const val = (searchVal ?? queryInput).trim();
    if (!val) {
      setErrorNotice(lang === 'mr' ? 'कृपया अर्ज क्रमांक किंवा १०-अंकी मोबाईल नंबर टाका.' : 'Please enter Application ID or 10-digit mobile.');
      return;
    }

    setLoading(true);
    setErrorNotice('');
    setApplication(null);

    try {
      const appId = val.toUpperCase();
      if (!appId.startsWith('GD-FPC-')) {
        setErrorNotice(
          lang === 'mr'
            ? 'कृपया गोपनीयतेसाठी तुमचा अर्ज क्रमांक (उदा. GD-FPC-2026-XXXXXX) प्रविष्ट करा.'
            : 'For privacy, please enter your Application ID (e.g. GD-FPC-2026-XXXXXX).'
        );
        setLoading(false);
        return;
      }

      const snap = await getDoc(doc(db, 'farmer_application_status', appId));
      if (snap.exists()) {
        const d = snap.data();
        setApplication({
          ...d,
          fullName: d.maskedName || 'Registered Applicant',
          address: { village: d.village || '', taluka: d.taluka || '' },
          milkProduction: { supplyToGDLPD: d.supplyLpd || 0 },
        });
      } else {
        setErrorNotice(
          lang === 'mr'
            ? 'कोणताही अर्ज सापडला नाही. कृपया प्रविष्ट केलेला अर्ज क्रमांक तपासा.'
            : 'No matching application found. Please verify your Application ID.'
        );
      }
    } catch (err: any) {
      console.error('Error tracking application:', err);
      setErrorNotice(err.message || 'Error fetching status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialAppId) {
      searchApplication(initialAppId);
    }
  }, [initialAppId]);

  const PIPELINE_STEPS = [
    { key: 'SUBMITTED', titleMr: 'अर्ज सादर झाला', titleEn: 'Application Submitted', icon: '📝' },
    { key: 'UNDER_REVIEW', titleMr: 'प्राथमिक छाननी', titleEn: 'Initial Review', icon: '🔍' },
    { key: 'VILLAGE_VERIFIED', titleMr: 'गाव व पात्रता पडताळणी', titleEn: 'Village & Eligibility Verified', icon: '📍' },
    { key: 'FARM_VISIT', titleMr: 'गोठा भेट व पाहणी', titleEn: 'Farm Visit Scheduled', icon: '🚜' },
    { key: 'KYC_PENDING', titleMr: 'सुरक्षित केवायसी', titleEn: 'Secure KYC', icon: '🆔' },
    { key: 'APPROVED', titleMr: 'सभासदत्व मंजूर', titleEn: 'Membership Approved', icon: '✓' },
  ];

  const getStepStatus = (stepKey: string, currentStatus: string) => {
    const order = ['SUBMITTED', 'UNDER_REVIEW', 'VILLAGE_VERIFIED', 'FARM_VISIT', 'KYC_PENDING', 'APPROVED'];
    const curIdx = order.indexOf(currentStatus) !== -1 ? order.indexOf(currentStatus) : 0;
    const stepIdx = order.indexOf(stepKey);

    if (stepIdx < curIdx) return 'COMPLETED';
    if (stepIdx === curIdx) return 'IN_PROGRESS';
    return 'PENDING';
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F8F6F2] text-[#261B14] font-sans pb-20 animate-fadeIn">
      {/* ─── HEADER ─── */}
      <header className="sticky top-0 z-30 bg-[#10243A] text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 -ml-1 rounded-lg hover:bg-white/10 text-white/90 hover:text-white border-none cursor-pointer"
            aria-label="Back"
          >
            ←
          </button>
          <div>
            <h1 className="text-sm font-black tracking-wide leading-tight">
              {lang === 'mr' ? 'अर्जाची स्थिती तपासा' : 'Track Application Status'}
            </h1>
            <p className="text-[10px] text-white/70">GD Gramshakti FPC</p>
          </div>
        </div>

        {/* Language Switch */}
        <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/20 text-xs">
          <button
            type="button"
            onClick={() => setLang('mr')}
            className={`px-2 py-0.5 rounded-full font-bold transition-all border-none cursor-pointer ${
              lang === 'mr' ? 'bg-[#367B45] text-white' : 'text-white/70'
            }`}
          >
            मराठी
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2 py-0.5 rounded-full font-bold transition-all border-none cursor-pointer ${
              lang === 'en' ? 'bg-[#367B45] text-white' : 'text-white/70'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-5 flex flex-col gap-4 w-full">
        {/* Search Input Box */}
        <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
          <label className="text-xs font-bold text-[#10243A] block">
            {lang === 'mr'
              ? 'अर्ज क्रमांक (उदा. GD-FPC-2026-XXXXXX)'
              : 'Enter Application ID (e.g. GD-FPC-2026-XXXXXX)'}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="GD-FPC-2026-XXXXXX"
              className="flex-1 px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none uppercase"
            />
            <button
              type="button"
              onClick={() => searchApplication()}
              disabled={loading}
              className="py-2.5 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] disabled:opacity-50 text-white font-bold text-xs shadow-md border-none cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>🔍</span>
                  <span>{lang === 'mr' ? 'शोधा' : 'Search'}</span>
                </>
              )}
            </button>
          </div>

          {errorNotice && (
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
              {errorNotice}
            </p>
          )}
        </div>

        {/* Application Details Card */}
        {application && (
          <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-md flex flex-col gap-4 animate-fadeIn">
            {/* Status Header */}
            <div className="flex items-center justify-between border-b border-[#DBC9B8]/60 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#261B14]/60 uppercase tracking-wider block">
                  {lang === 'mr' ? 'अर्ज क्रमांक' : 'Application ID'}
                </span>
                <span className="text-sm font-black font-mono text-[#10243A]">
                  {application.applicationId}
                </span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                {application.applicationStatus === 'SUBMITTED'
                  ? (lang === 'mr' ? 'छाननी प्रक्रिया सुरू' : 'Submitted · Under Review')
                  : application.applicationStatus}
              </span>
            </div>

            {/* Applicant Summary */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 block">
                  {lang === 'mr' ? 'शेतकऱ्याचे नाव' : 'Farmer Name'}
                </span>
                <span className="font-bold text-[#10243A]">{application.fullName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">
                  {lang === 'mr' ? 'गाव व तालुका' : 'Village & Taluka'}
                </span>
                <span className="font-bold text-[#10243A]">
                  {application.address?.village}, {application.address?.taluka?.split('(')[0]}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">
                  {lang === 'mr' ? 'प्रस्तावित दूध पुरवठा' : 'Potential Supply'}
                </span>
                <span className="font-bold text-[#367B45]">
                  {application.milkProduction?.supplyToGDLPD || 0} LPD
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">
                  {lang === 'mr' ? 'अर्ज सादर तारीख' : 'Application Date'}
                </span>
                <span className="font-bold text-[#10243A]">
                  {new Date(application.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* 6-Step Verification Timeline */}
            <div className="pt-2 border-t border-[#DBC9B8]/60">
              <span className="text-xs font-bold text-[#10243A] uppercase tracking-wider block mb-3">
                {lang === 'mr' ? 'पडताळणी प्रक्रिया प्रगती' : 'Verification Progress Timeline'}
              </span>

              <div className="flex flex-col gap-3 pl-1">
                {PIPELINE_STEPS.map((step, idx) => {
                  const status = getStepStatus(step.key, application.applicationStatus);
                  const isDone = status === 'COMPLETED';
                  const isCurrent = status === 'IN_PROGRESS';

                  return (
                    <div key={step.key} className="flex items-start gap-3 relative">
                      {idx < PIPELINE_STEPS.length - 1 && (
                        <div
                          className={`absolute left-[13px] top-[26px] w-[2px] h-[calc(100%+4px)] ${
                            isDone ? 'bg-[#367B45]' : 'bg-slate-200'
                          }`}
                        />
                      )}
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold z-10 ${
                          isDone
                            ? 'bg-[#367B45] text-white shadow-xs'
                            : isCurrent
                            ? 'bg-amber-500 text-white animate-pulse shadow-md ring-4 ring-amber-100'
                            : 'bg-slate-100 text-slate-400 border border-slate-300'
                        }`}
                      >
                        {isDone ? '✓' : step.icon}
                      </div>
                      <div className="flex-1 -mt-0.5">
                        <p className={`text-xs font-bold ${isCurrent ? 'text-amber-700 font-black' : isDone ? 'text-[#367B45]' : 'text-slate-400'}`}>
                          {lang === 'mr' ? step.titleMr : step.titleEn}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {isDone
                            ? (lang === 'mr' ? 'पूर्ण झाले' : 'Completed')
                            : isCurrent
                            ? (lang === 'mr' ? 'सध्या प्रक्रिया सुरू आहे' : 'In Progress')
                            : (lang === 'mr' ? 'प्रलंबित' : 'Pending')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Helpline Assistance */}
            <div className="p-3 rounded-xl bg-[#F0F7FD] border border-[#CDE5F8] text-xs text-[#0079BF] flex items-center justify-between">
              <div>
                <span className="font-bold block">
                  {lang === 'mr' ? 'काही प्रश्न असल्यास संपर्क करा' : 'Need help with your application?'}
                </span>
                <span className="text-[10px] text-slate-600">
                  {lang === 'mr' ? 'जीडी ग्रामशक्ती प्रतिनिधी हेल्पलाइन' : 'Field Representative Support'}
                </span>
              </div>
              <a
                href="tel:0000000000"
                className="px-3 py-1.5 rounded-lg bg-[#0079BF] text-white font-bold text-[11px] no-underline shadow-xs"
              >
                0000000000
              </a>
            </div>
          </div>
        )}

        {/* If no application tracked yet */}
        {!application && !loading && (
          <div className="text-center p-6 bg-white/60 border border-[#DBC9B8] rounded-2xl flex flex-col items-center gap-2">
            <span className="text-3xl">📋</span>
            <p className="text-xs text-[#261B14]/80 font-medium">
              {lang === 'mr'
                ? 'नवीन सभासदत्वासाठी अद्याप अर्ज केला नाही?'
                : "Haven't applied for FPC membership yet?"}
            </p>
            <button
              type="button"
              onClick={onRegister}
              className="mt-1 py-2 px-4 rounded-xl bg-[#367B45] text-white font-bold text-xs cursor-pointer border-none shadow-xs"
            >
              {lang === 'mr' ? 'नवीन अर्ज दाखल करा →' : 'Submit New Application →'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
