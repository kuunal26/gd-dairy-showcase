'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import { db } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { COL_INVESTOR_APPLICATIONS, InvestorTier, InvestorApplication } from '@/lib/models';
import {
  FPC_BANK_ACCOUNT,
  getTierForAmount,
  calculateInvestmentProjection,
} from './investData';

export default function InvestApplyWizardView() {
  const searchParams = useSearchParams();

  // Initial params
  const paramAmount = Number(searchParams.get('amount')) || 1000000;
  const paramName = searchParams.get('name') || '';
  const paramPhone = searchParams.get('phone') || '';

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<InvestorApplication | null>(null);

  // Form State
  // Step 1: Identity & Contact
  const [applicantName, setApplicantName] = useState(paramName);
  const [phone, setPhone] = useState(paramPhone);
  const [whatsapp, setWhatsapp] = useState(paramPhone);
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Satara');
  const [pincode, setPincode] = useState('415001');

  // Step 2: KYC & Tax
  const [panNumber, setPanNumber] = useState('');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [occupation, setOccupation] = useState('Business / Entrepreneur');

  // Step 3: Nominee (Mandatory)
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelation, setNomineeRelation] = useState('Spouse');
  const [nomineeDob, setNomineeDob] = useState('');
  const [nomineePhone, setNomineePhone] = useState('');

  // Step 4: Investment & Bank Details
  const [selectedAmount, setSelectedAmount] = useState<number>(paramAmount);
  const [paymentMode] = useState<'RTGS' | 'NEFT' | 'CHEQUE'>('RTGS');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');

  // Step 5: Declarations
  const [agreedLockin, setAgreedLockin] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedMortgageExecution, setAgreedMortgageExecution] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');

  const currentTier = getTierForAmount(selectedAmount);
  const proj = calculateInvestmentProjection(selectedAmount);

  // PAN format validation
  const isValidPan = (val: string) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(val.trim().toUpperCase());

  // Step validation
  const handleNext = () => {
    setErrorMsg('');

    if (step === 1) {
      if (!applicantName.trim()) return setErrorMsg('कृपया अर्जदाराचे संपूर्ण कायदेशीर नाव प्रविष्ट करा.');
      if (phone.trim().length < 10) return setErrorMsg('कृपया वैध १०-अंकी मोबाईल नंबर प्रविष्ट करा.');
      if (!address.trim()) return setErrorMsg('कृपया आपला कायमस्वरूपी पत्ता प्रविष्ट करा.');
      setStep(2);
    } else if (step === 2) {
      if (!panNumber.trim() || !isValidPan(panNumber)) {
        return setErrorMsg('कृपया वैध १०-अक्षरी पॅन नंबर प्रविष्ट करा (उदा. ABCDE1234F).');
      }
      if (aadhaarLast4.trim().length !== 4) {
        return setErrorMsg('कृपया आधार कार्डचे शेवटचे ४ अंक प्रविष्ट करा.');
      }
      setStep(3);
    } else if (step === 3) {
      if (!nomineeName.trim()) return setErrorMsg('वारसाचे (Nominee) नाव अनिवार्य आहे.');
      if (!nomineeRelation) return setErrorMsg('कृपया वारसाचे नाते निवडा.');
      setStep(4);
    } else if (step === 4) {
      if (!bankName.trim()) return setErrorMsg('कृपया परताव्यासाठी बँक नाव प्रविष्ट करा.');
      if (!accountNumber.trim()) return setErrorMsg('कृपया बँक खाते क्रमांक प्रविष्ट करा.');
      if (!ifsc.trim() || ifsc.trim().length < 9) return setErrorMsg('कृपया वैध बँक IFSC कोड प्रविष्ट करा.');
      setStep(5);
    }
  };

  const handleSubmitApplication = async () => {
    setErrorMsg('');
    if (!agreedLockin || !agreedTerms || !agreedMortgageExecution) {
      return setErrorMsg('कृपया सर्व कायदेशीर अटी व शर्ती मान्य करा.');
    }

    setSubmitting(true);
    try {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const generatedId = `GD-INV-2026-${randomSuffix}`;

      const applicationPayload: InvestorApplication = {
        applicationId: generatedId,
        applicantName: applicantName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        panNumber: panNumber.trim().toUpperCase(),
        maskedAadhaar: `XXXX-XXXX-${aadhaarLast4.trim()}`,
        occupation: occupation.trim(),
        address: `${address.trim()}, ${city.trim()} - ${pincode.trim()}`,
        nominee: {
          name: nomineeName.trim(),
          relationship: nomineeRelation,
          phone: nomineePhone.trim(),
          dob: nomineeDob.trim(),
        },
        tier: currentTier.tier,
        proposedAmount: selectedAmount,
        paymentMode,
        bankDetails: {
          accountNumberMasked: `XXXX${accountNumber.slice(-4)}`,
          ifsc: ifsc.trim().toUpperCase(),
          bankName: bankName.trim(),
        },
        applicationStatus: 'SUBMITTED',
        termsAccepted: true,
        termsAcceptedAt: new Date().toISOString(),
        allocatedSurveyNo: '५० एकर शेतजमीन पूल, सातारा (नोंदणीकृत साधे गहाणखत)',
        createdAt: new Date().toISOString(),
        ...( (await import('@/lib/firebase')).auth.currentUser?.uid
          ? { uid: (await import('@/lib/firebase')).auth.currentUser?.uid }
          : {} ),
      };

      await setDoc(doc(db, COL_INVESTOR_APPLICATIONS, generatedId), applicationPayload);
      setSubmittedApp(applicationPayload);
      setSubmitting(false);
    } catch (err: any) {
      console.error('Failed to submit application:', err);
      setErrorMsg('अर्ज नोंदणी त्रुटी: ' + err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-[#38BDF8]/30 selection:text-white pb-36">
      {/* ─── 4DX UNIVERSAL NAVBAR ─── */}
      <InvestNav />

      {/* ─── BREADCRUMB & SIBLING NAVIGATION ─── */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <Link href="/invest" className="hover:text-[#38BDF8] transition-colors flex items-center gap-1">
              <span>←</span>
              <span>गुंतवणूक कॉकपिट</span>
            </Link>
            <span className="text-[rgba(255,255,255,0.08)]">/</span>
            <span className="text-[#38BDF8] font-bold">डिजिटल नोंदणी अर्ज व KYC</span>
          </div>

          <Link
            href="/verify"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8] hover:text-cyan-300 transition-colors"
          >
            <span>सर्टिफिकेट पडताळणी</span>
            <span></span>
          </Link>
        </div>
      </div>

      {/* ─── 4DX HERO SECTION (SPACIOUS & CINEMATIC) ─── */}
      <section className="py-10 sm:py-14 px-4 max-w-4xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669] text-xs font-bold shadow-lg shadow-emerald-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>4DX FORMAL ALLOCATION ONBOARDING</span>
            <span>•</span>
            <span className="text-[#D4AF37]">नोंदणी कक्ष</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            डिजिटल केवायसी व गुंतवणूकदार नोंदणी अर्ज
            <span className="block text-lg sm:text-xl md:text-2xl font-medium text-[#94A3B8] mt-2 font-mono">
              Investor Allocation &amp; KYC Application
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-xl mx-auto leading-relaxed">
            Secure your registered 7/12 mortgage allocation backed by the 50-Acre Agricultural Land Pool.
            All mortgage documents are registered within 120 days at the Sub-Registrar Office, Satara.
          </p>
        </div>
      </section>

      {/* Wizard Form Body */}
      <section className="py-6 px-4 max-w-3xl mx-auto">
        {!submittedApp ? (
          <div className="bg-[#12151D]/90 rounded-3xl border border-white/[0.08] p-6 sm:p-10 shadow-2xl">
            {/* Step Progress Indicators */}
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-white/[0.08]">
              {[
                { n: 1, label: 'Identity' },
                { n: 2, label: 'KYC & Tax' },
                { n: 3, label: 'Nominee' },
                { n: 4, label: 'Bank & Tier' },
                { n: 5, label: 'Consent' },
              ].map((s) => (
                <div key={s.n} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      step === s.n
                        ? 'bg-white text-[#090A0D] text-[#090A0D] font-black shadow-lg shadow-cyan-950/50 scale-110'
                        : step > s.n
                        ? 'bg-[#059669]/20 text-[#059669] border border-[#059669]/40'
                        : 'bg-[#090A0D] text-[#94A3B8] border border-white/[0.08]'
                    }`}
                  >
                    {step > s.n ? '✓' : s.n}
                  </div>
                  <span
                    className={`text-[10px] font-bold ${
                      step === s.n ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Step 1: Investor Identity & Contact */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-[#F8FAFC]">Step 1: Applicant Identity &amp; Contact</h3>
                  <p className="text-xs text-[#94A3B8]">Provide legal name as per PAN Card and official communication address.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Full Legal Name (as on PAN): *</label>
                  <input
                    type="text"
                    placeholder="उदा. गिरीश धुमाळ / राजेश पाटील"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Mobile Number: *</label>
                    <input
                      type="tel"
                      placeholder="१०-अंकी मोबाईल नंबर"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">WhatsApp Number:</label>
                    <input
                      type="tel"
                      placeholder="व्हॉट्सॲप नंबर"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Email Address:</label>
                    <input
                      type="email"
                      placeholder="investor@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Date of Birth:</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Permanent Residential Address: *</label>
                  <textarea
                    rows={2}
                    placeholder="घर क्र., इमारत, रस्ता, परिसर, शहर"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">City / District:</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">PIN Code:</label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Regulatory KYC & Tax Verification */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-[#F8FAFC]">Step 2: Regulatory KYC &amp; Tax Verification</h3>
                  <p className="text-xs text-[#94A3B8]">Required by the Ministry of Corporate Affairs and Maharashtra Stamp Act.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Permanent Account Number (PAN): *</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="उदा. ABCDE1234F"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-mono font-bold outline-none focus:border-[#38BDF8]"
                  />
                  <span className="text-[10px] text-[#94A3B8] mt-1 block">१०-अक्षरी अधिकृत आयकर पॅन नंबर</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Aadhaar Card (Last 4 Digits): *</label>
                  <div className="flex items-center gap-2">
                    <span className="px-4 py-3 bg-[#090A0D] border border-white/[0.08] rounded-2xl text-xs font-mono text-[#94A3B8] font-bold">
                      XXXX - XXXX -
                    </span>
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="1234"
                      value={aadhaarLast4}
                      onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, ''))}
                      className="w-28 px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-mono font-bold outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <span className="text-[10px] text-[#94A3B8] mt-1 block">सुरक्षिततेसाठी केवळ शेवटचे ४ अंक नोंदवले जातात.</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Occupation / व्यवसाय:</label>
                  <select
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                  >
                    <option value="Business / Entrepreneur">Business / Entrepreneur (उद्योग / व्यवसाय)</option>
                    <option value="Agriculturalist / Farmer">Agriculturalist / Farmer (शेतकरी)</option>
                    <option value="Salaried Executive">Salaried Executive (नोकरदार)</option>
                    <option value="Professional (Doctor, CA, Lawyer)">Professional (Doctor, CA, Lawyer)</option>
                    <option value="NRI / Overseas Citizen">NRI / Overseas Citizen (अनिवासी भारतीय)</option>
                    <option value="Retired">Retired (निवृत्त)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Step 3: Nominee Declaration (Mandatory) */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#F8FAFC]">Step 3: Nominee Declaration</h3>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800">
                      Mandatory (अनिवार्य)
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">In the event of demise, the registered 7/12 mortgage lien and dividends transfer to your nominee.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Nominee Full Legal Name: *</label>
                  <input
                    type="text"
                    placeholder="वारसाचे ओळखपत्रावरील पूर्ण नाव"
                    value={nomineeName}
                    onChange={(e) => setNomineeName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Relationship with Nominee: *</label>
                    <select
                      value={nomineeRelation}
                      onChange={(e) => setNomineeRelation(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    >
                      <option value="Spouse">Spouse (पती / पत्नी)</option>
                      <option value="Son">Son (मुलगा)</option>
                      <option value="Daughter">Daughter (मुलगी)</option>
                      <option value="Mother">Mother (आई)</option>
                      <option value="Father">Father (वडील)</option>
                      <option value="Brother">Brother (भाऊ)</option>
                      <option value="Sister">Sister (बहीण)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Nominee Contact Number:</label>
                    <input
                      type="tel"
                      placeholder="वारसाचा मोबाईल क्रमांक"
                      value={nomineePhone}
                      onChange={(e) => setNomineePhone(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Nominee Date of Birth:</label>
                  <input
                    type="date"
                    value={nomineeDob}
                    onChange={(e) => setNomineeDob(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            )}

            {/* Step 4: Investment Tier & Bank Verification */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-[#F8FAFC]">Step 4: Investment Allocation &amp; Bank Details</h3>
                  <p className="text-xs text-[#94A3B8]">Provide bank account to which quarterly RTGS profit shares will be remitted.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Investment Amount: *</label>
                  <select
                    value={selectedAmount}
                    onChange={(e) => setSelectedAmount(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-bold outline-none focus:border-[#38BDF8]"
                  >
                    <option value={500000}>₹५,००,००० (Silver - ०.५ एकर ७/१२ बोजा @ ₹२०L/एकर)</option>
                    <option value={1000000}>₹१०,००,००० (Gold - १.० एकर ७/१२ बोजा + मोफत दूध)</option>
                    <option value={2500000}>₹२५,००,००० (Platinum - २.५ एकर ७/१२ बोजा + बोर्ड प्रेक्षक)</option>
                    <option value={5000000}>₹५०,००,००० (Diamond - ५.० एकर ७/१२ बोजा + फ्रँचायझी)</option>
                  </select>
                </div>

                {/* Live Return Reminder */}
                <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#94A3B8] flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#059669] block">{currentTier.name} वाटप</span>
                    <span className="text-[11px] text-[#94A3B8]">तिमाही RTGS परतावा: ₹{proj.quarterlyPayout.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Bank Name: *</label>
                    <input
                      type="text"
                      placeholder="उदा. बँक ऑफ महाराष्ट्र / HDFC"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-medium outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Bank IFSC Code: *</label>
                    <input
                      type="text"
                      maxLength={11}
                      placeholder="उदा. MAHB0000142"
                      value={ifsc}
                      onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                      className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-mono font-bold outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#94A3B8] block mb-1.5">Account Number: *</label>
                  <input
                    type="password"
                    placeholder="बँक खाते क्रमांक प्रविष्ट करा"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#090A0D] border border-white/[0.08] text-xs text-[#F8FAFC] font-mono outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            )}

            {/* Step 5: Consent & Legal Declarations */}
            {step === 5 && (
              <div className="space-y-4">
                <div className="border-b border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-[#F8FAFC]">Step 5: Consent &amp; Legal Declarations</h3>
                  <p className="text-xs text-[#94A3B8]">Please review and check each declaration before formal submission.</p>
                </div>

                <div className="space-y-3 text-xs text-[#94A3B8]">
                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] cursor-pointer hover:border-[#059669] transition-all">
                    <input
                      type="checkbox"
                      checked={agreedLockin}
                      onChange={(e) => setAgreedLockin(e.target.checked)}
                      className="mt-1 rounded accent-[#059669]"
                    />
                    <span className="leading-relaxed">
                      <strong className="text-[#F8FAFC]">७ वर्षांची गुंतवणूक व तिमाही परतावा:</strong> मला समजले आहे की मुद्दल सुरक्षिततेसाठी ५० एकर शेतजमीन २X तारण (₹२० लाख/एकर) पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदवून दिली जाईल.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] cursor-pointer hover:border-[#38BDF8] transition-all">
                    <input
                      type="checkbox"
                      checked={agreedMortgageExecution}
                      onChange={(e) => setAgreedMortgageExecution(e.target.checked)}
                      className="mt-1 rounded accent-[#38BDF8]"
                    />
                    <span className="leading-relaxed">
                      <strong className="text-[#F8FAFC]">दुय्यम निबंधक सातारा बायोमेट्रिक नोंदणी:</strong> मी दुय्यम निबंधक कार्यालय सातारा येथे नोंदणीकृत साधे गहाणखत (Simple Mortgage) करण्यास सहमत आहे.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] cursor-pointer hover:border-[#D4AF37] transition-all">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-1 rounded accent-[#D4AF37]"
                    />
                    <span className="leading-relaxed">
                      <strong className="text-[#F8FAFC]">अहस्तक्षेप नियम (Non-Interference Governance):</strong> तारणदार म्हणून मला केवळ कर्जाची सुरक्षितता असून कंपनीच्या दैनंदिन कृषी, डेअरी किंवा बायोकोल व्यवस्थापनात हस्तक्षेपाचा अधिकार नाही.
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* Navigation & Action Buttons */}
            <div className="mt-8 pt-6 border-t border-white/[0.08] flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="px-5 py-2.5 rounded-xl bg-[#090A0D] hover:bg-white/[0.08] text-[#94A3B8] font-bold text-xs cursor-pointer border border-white/[0.08]"
                >
                  ← मागील पायरी
                </button>
              ) : (
                <div />
              )}

              {step < 5 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-3 rounded-2xl bg-[#059669] hover:bg-emerald-400 text-[#090A0D] font-black text-xs shadow-lg shadow-emerald-950/50 cursor-pointer transition-all"
                >
                  पुढील पायरी {step + 1} →
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitApplication}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-amber-500 hover:from-amber-400 hover:to-[#D4AF37] text-[#090A0D] font-black text-xs shadow-lg shadow-amber-950/50 transition-all cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'अर्ज नोंदवला जात आहे...' : 'अर्ज निश्चित करा व सबमिट करा ➔'}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* ─── APPLICATION RECEIPT & BANK RTGS INSTRUCTIONS ─── */
          <div className="bg-[#12151D]/90 rounded-3xl border border-[#059669]/50 p-6 sm:p-10 shadow-2xl">
            <div className="text-center pb-6 border-b border-white/[0.08]">
              <div className="w-16 h-16 rounded-full bg-[#059669]/20 border border-[#059669]/40 text-[#059669] flex items-center justify-center text-3xl mx-auto mb-3 shadow-lg">
                ✓
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#059669] bg-[#059669]/20 px-3 py-1 rounded-full border border-[#059669]/40">
                APPLICATION SUBMITTED SUCCESSFULLY
              </span>
              <h2 className="text-2xl font-black text-[#F8FAFC] mt-3">
                GD Gramshakti Allocation Acknowledgment
              </h2>
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 bg-[#090A0D] rounded-xl text-xs font-mono font-bold text-[#94A3B8] border border-white/[0.08]">
                <span>Application ID:</span>
                <span className="text-[#059669] text-sm">{submittedApp.applicationId}</span>
              </div>
            </div>

            {/* Summary Grid */}
            <div className="mt-6 grid grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                <span className="text-[10px] text-[#94A3B8] font-bold uppercase block">Applicant</span>
                <span className="font-bold text-[#F8FAFC] text-sm block mt-1">{submittedApp.applicantName}</span>
                <span className="text-[#94A3B8] text-[11px]">{submittedApp.phone}</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                <span className="text-[10px] text-[#94A3B8] font-bold uppercase block">Secured Allocation</span>
                <span className="font-black text-[#059669] text-sm block mt-1">
                  ₹{(submittedApp.proposedAmount / 100000).toFixed(0)} Lakhs ({submittedApp.tier})
                </span>
                <span className="text-[#38BDF8] text-[11px] font-semibold">{currentTier.collateralAcreage} Acre Land Boza</span>
              </div>
            </div>

            {/* Official FPC Bank RTGS Payment Instructions */}
            <div className="mt-6 p-6 rounded-3xl bg-[#090A0D]/90 border border-[#38BDF8]/40">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <span className="text-xs font-bold text-[#F8FAFC]">Official FPC Bank Account for RTGS / NEFT</span>
                <span className="text-[10px] font-bold text-[#38BDF8] bg-[#38BDF8]/20 px-2.5 py-0.5 rounded-full border border-[#38BDF8]/30">Current A/C</span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs text-[#94A3B8] font-mono">
                <div className="flex justify-between">
                  <span className="text-[#94A3B8] font-sans">Beneficiary Name:</span>
                  <span className="font-bold text-[#F8FAFC]">{FPC_BANK_ACCOUNT.accountName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8] font-sans">Bank:</span>
                  <span className="font-bold text-[#F8FAFC]">{FPC_BANK_ACCOUNT.bankName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8] font-sans">Account Number:</span>
                  <span className="font-bold text-base text-[#059669]">{FPC_BANK_ACCOUNT.accountNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8] font-sans">IFSC Code:</span>
                  <span className="font-bold text-[#D4AF37]">{FPC_BANK_ACCOUNT.ifscCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8] font-sans">Branch:</span>
                  <span>{FPC_BANK_ACCOUNT.branch}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8] font-sans">Remark / Narration:</span>
                  <span className="font-bold text-[#38BDF8]">{submittedApp.applicationId}</span>
                </div>
              </div>
            </div>

            {/* Next Steps Notice */}
            <div className="mt-6 p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] text-xs text-[#94A3B8] space-y-2">
              <h4 className="font-bold text-[#F8FAFC]">पुढील प्रक्रिया (What Happens Next):</h4>
              <p>१. वरील बँक खात्यात Application ID रिमार्क लिहून RTGS द्वारे गुंतवणूक रक्कम जमा करा.</p>
              <p>२. आमची कायदेशीर टीम दुय्यम निबंधक कार्यालय सातारा येथे बायोमेट्रिक नोंदणीसाठी वेळ निश्चित करेल.</p>
              <p>३. पुढील १२० दिवसांत अधिकृत गाव नमुना ७/१२ बोजा उतारा आपल्या नावे सुपूर्द केला जाईल.</p>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-[#090A0D] hover:bg-white/[0.08] text-[#94A3B8] font-bold text-xs flex items-center gap-1.5 cursor-pointer border border-white/[0.08]"
              >
                <span> Print Receipt</span>
              </button>
              <Link
                href={`/verify?cert=${submittedApp.applicationId}`}
                className="px-6 py-2.5 rounded-xl bg-[#38BDF8] hover:bg-cyan-400 text-[#090A0D] font-black text-xs shadow-md"
              >
                View in Public Validator →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock currentPath="/invest/apply" />
    </div>
  );
}
