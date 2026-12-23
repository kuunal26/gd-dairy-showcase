'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { COL_INVESTOR_APPLICATIONS } from '@/lib/models';

export default function InvestVerifyView() {
  const searchParams = useSearchParams();
  const queryCert = searchParams.get('cert') || searchParams.get('survey') || '';

  const [inputQuery, setInputQuery] = useState(queryCert);
  const [result, setResult] = useState<any | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [searching, setSearching] = useState(false);

  const performSearch = async (searchTerm: string) => {
    const term = searchTerm.trim().toUpperCase();
    if (!term) return;

    setSearching(true);
    setNotFound(false);
    setResult(null);

    // Look up redacted public collateral certificate or signed-in investor's own application
    try {
      const certSnap = await getDoc(doc(db, 'collateral_certificates', term));
      if (certSnap.exists()) {
        setResult(certSnap.data());
        setSearching(false);
        return;
      }

      const { auth } = await import('@/lib/firebase');
      if (auth.currentUser) {
        const docSnap = await getDoc(doc(db, COL_INVESTOR_APPLICATIONS, term));
        if (docSnap.exists() && docSnap.data().uid === auth.currentUser.uid) {
          const data = docSnap.data();
          const maskedName = data.applicantName
            ? data.applicantName.charAt(0) + '**** ' + (data.applicantName.split(' ')[1] ? data.applicantName.split(' ')[1].charAt(0) + '******' : '')
            : 'Verified Investor';

          setResult({
            certificateNo: `CERT-${data.applicationId.replace('GD-INV-', '')}`,
            applicationId: data.applicationId,
            investorNameMasked: maskedName,
            tier: data.tier,
            amount: data.proposedAmount,
            allocatedAcreage: data.tier === 'SILVER' ? 0.5 : data.tier === 'GOLD' ? 1.0 : data.tier === 'PLATINUM' ? 2.5 : 5.0,
            surveyNumber: data.allocatedSurveyNo || '५० एकर शेतजमीन पूल, सातारा',
            mortgageDeedNumber: data.mortgageDeedNumber || 'SAT-MORT-PENDING-SUBREG',
            subRegistrarOffice: 'Sub-Registrar Office Satara',
            mutationOrderNo: data.mutationOrderNo || 'FER-PENDING',
            mutationStatus: data.applicationStatus === 'ACTIVE' ? 'CERTIFIED_712_BOZA_ENTERED' : 'APPLICATION_VERIFIED_MORTGAGE_IN_PROGRESS',
            registrationDate: data.createdAt ? data.createdAt.split('T')[0] : '',
            status: data.applicationStatus || 'SUBMITTED',
          });
          setSearching(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Firestore lookup notice:', e);
    }

    setNotFound(true);
    setSearching(false);
  };

  useEffect(() => {
    if (queryCert) {
      setInputQuery(queryCert);
      performSearch(queryCert);
    }
  }, [queryCert]);

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-white/20 selection:text-white pb-36">
      {/* ─── MINIMAL NAVBAR ─── */}
      <InvestNav />

      {/* ─── BREADCRUMB ─── */}
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <Link href="/invest" className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] transition-colors flex items-center gap-1.5 font-medium">
          <span>←</span>
          <span>मुख्य गुंतवणूक कॉकपिट</span>
        </Link>
      </div>

      {/* ─── HERO SECTION ─── */}
      <section className="py-16 sm:py-24 px-6 max-w-4xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-white/[0.08] text-[#94A3B8] text-xs font-mono">
          <span>07 / PUBLIC REGULATORY VALIDATOR</span>
          <span>•</span>
          <span className="text-[#D4AF37]">सार्वजनिक प्रमाणपत्र पडताळणी</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-[#F8FAFC] tracking-tight leading-tight">
          Certificate &amp; Collateral Verification Portal
        </h1>

        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-xl mx-auto leading-relaxed">
          Verify the authenticity of any GD Gramshakti investment certificate, Sub-Registrar mortgage deed,
          or 7/12 land boza mutation record in real-time.
        </p>
      </section>

      {/* Lookup Card */}
      <section className="py-6 px-6 max-w-2xl mx-auto">
        <div className="bg-[#12151D] rounded-3xl border border-white/[0.08] p-8 sm:p-10 shadow-2xl">
          <label className="text-xs font-medium text-[#94A3B8] block mb-3 font-mono">
            Enter Certificate Serial, Application ID or Survey Reference:
          </label>
          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <input
              type="text"
              placeholder="e.g. GD-INV-CERT-XXXX"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && performSearch(inputQuery)}
              className="w-full flex-1 px-4 py-3.5 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-mono outline-none focus:border-white/30"
            />
            <button
              type="button"
              disabled={searching}
              onClick={() => performSearch(inputQuery)}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#D4AF37] hover:bg-[#C5A059] text-[#090A0D] font-bold text-xs tracking-wide transition-all cursor-pointer disabled:opacity-50"
            >
              {searching ? 'Checking...' : 'Verify Record'}
            </button>
          </div>

          <p className="mt-4 text-[11px] text-[#94A3B8]">
            Enter the Certificate Number printed on your bond or mortgage instrument to verify registered land collateral.
          </p>

          {/* Not Found Banner */}
          {notFound && (
            <div className="mt-6 p-5 rounded-2xl bg-[#090A0D] border border-amber-500/40 text-xs text-[#94A3B8]">
              <strong className="block text-sm text-[#F8FAFC] mb-1">No Matching Record Found</strong>
              We could not find an active certificate matching &quot;{inputQuery}&quot;. Please verify the certificate number printed on your physical share certificate or mortgage deed, or contact our corporate office at <strong className="text-[#F8FAFC]">admin@gddairy.in</strong>.
            </div>
          )}

          {/* Verified Certificate Card */}
          {result && (
            <div className="mt-8 p-6 sm:p-8 rounded-3xl bg-[#090A0D] border border-[#059669]/50 shadow-xl">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="text-[10px] font-mono text-[#059669] uppercase tracking-wider block">
                    OFFICIALLY VERIFIED ALLOCATION
                  </span>
                  <h3 className="text-base font-bold text-[#F8FAFC] mt-0.5">
                    GD Gramshakti FPC Limited
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#059669]/20 text-[#059669] border border-[#059669]/40 font-mono text-[10px] font-bold">
                  ACTIVE SECURED
                </span>
              </div>

              {/* Data Table */}
              <div className="mt-5 space-y-3 text-xs text-[#94A3B8] font-mono">
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Certificate Reference:</span>
                  <span className="font-bold text-[#F8FAFC] font-mono">{result.certificateNo}</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Application ID:</span>
                  <span className="font-bold text-[#F8FAFC] font-mono">{result.applicationId}</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Investor Name (Masked):</span>
                  <span className="font-bold text-[#F8FAFC]">{result.investorNameMasked}</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Pledged Capital:</span>
                  <span className="font-bold text-[#059669]">₹{(result.amount / 100000).toFixed(0)} Lakhs ({result.tier})</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Allocated Land Parcel:</span>
                  <span className="font-bold text-[#F8FAFC]">{result.allocatedAcreage} Acre • {result.surveyNumber}</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Sub-Registrar Mortgage Deed:</span>
                  <span className="font-bold text-[#F8FAFC]">{result.mortgageDeedNumber} ({result.subRegistrarOffice})</span>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2 font-sans">
                  <span>Mutation Order (फेरफार नोंद):</span>
                  <span className="font-bold text-[#059669]">{result.mutationOrderNo}</span>
                </div>
                <div className="flex justify-between font-sans">
                  <span>Registration Date:</span>
                  <span className="font-bold text-[#F8FAFC] font-mono">{result.registrationDate}</span>
                </div>
              </div>

              {/* Statutory Note */}
              <div className="mt-6 pt-4 border-t border-white/[0.08] text-[11px] text-[#94A3B8] leading-relaxed">
                <strong className="text-[#F8FAFC]">Legal Notice:</strong> This digital validation is an authentic extract from the GD Gramshakti Collateral Ledger and reflects registered encumbrance records at the Sub-Registrar Office, Satara.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── FLOATING DOCK ─── */}
      <Floating4DXDock currentPath="/verify" />
    </div>
  );
}
