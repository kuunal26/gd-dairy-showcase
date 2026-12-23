'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, doc, setDoc, getDoc, getDocs, query, where } from 'firebase/firestore';
import {
  SATARA_TALUKAS,
  PROPOSED_MEMBERSHIP_FEE,
  FPC_TERMS_CLAUSES,
} from './fpcData';
import { sendFast2SmsOtp, verifyFast2SmsOtp } from '@/lib/sms';

interface FpcRegisterWizardProps {
  onBack: () => void;
  onSuccess: (appId: string) => void;
  onTrack: (appId?: string) => void;
}

export default function FpcRegisterWizard({
  onBack,
  onSuccess,
  onTrack,
}: FpcRegisterWizardProps) {
  const [lang, setLang] = useState<'mr' | 'en'>('mr');
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);

  // ─── STEP 1: MOBILE OTP ───
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [isMobileVerified, setIsMobileVerified] = useState(false);
  const [otpSending, setOtpSending] = useState(false);

  // ─── STEP 2: PERSONAL INFO ───
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [altMobile, setAltMobile] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState('Satara (सातारा)');
  const [taluka, setTaluka] = useState(SATARA_TALUKAS[0]);
  const [village, setVillage] = useState('');
  const [pincode, setPincode] = useState('415001');
  const [address, setAddress] = useState('');

  // ─── STEP 3: AGRICULTURAL INFO ───
  const [occupation, setOccupation] = useState<'Dairy & Agriculture' | 'Dairy Farmer' | 'Agricultural Farmer' | 'Other'>('Dairy & Agriculture');
  const [experienceYears, setExperienceYears] = useState('5');
  const [farmingType, setFarmingType] = useState('Mixed Dairy & Farming');
  const [landAcres, setLandAcres] = useState('2');
  const [landOwnership, setLandOwnership] = useState('Self-owned');
  const [majorCrops, setMajorCrops] = useState('Sugarcane, Jowar, Fodder');
  const [existingCoop, setExistingCoop] = useState('None');

  // ─── STEP 4: LIVESTOCK & DAIRY ───
  const [cowCount, setCowCount] = useState('2');
  const [buffaloCount, setBuffaloCount] = useState('1');
  const [lactatingCows, setLactatingCows] = useState('2');
  const [lactatingBuffaloes, setLactatingBuffaloes] = useState('1');
  const [cattleBreeds, setCattleBreeds] = useState('HF, Jersey, Murrah');
  const [cowMilkLPD, setCowMilkLPD] = useState('20');
  const [buffaloMilkLPD, setBuffaloMilkLPD] = useState('8');
  const [morningLPD, setMorningLPD] = useState('16');
  const [eveningLPD, setEveningLPD] = useState('12');
  const [supplyToGDLPD, setSupplyToGDLPD] = useState('25');
  const [currentBuyer, setCurrentBuyer] = useState('Local Collection Centre');
  const [currentRate, setCurrentRate] = useState('38');
  const [milkingMethod, setMilkingMethod] = useState('Manual (हात दोहन)');
  const [chillingFacility, setChillingFacility] = useState('No');

  // ─── STEP 5: REQUIRED SERVICES ───
  const [selectedServices, setSelectedServices] = useState<string[]>([
    'Milk procurement (दूध संकलन)',
    'Cattle feed (पशुखाद्य)',
    'Organic fertilizers (सेंद्रिय खते / स्लरी)',
    'Cow dung procurement for biogas (बायोगॅस शेण खरेदी)',
  ]);

  // ─── STEP 6: MEMBERSHIP INFO ───
  const [interestedInMembership, setInterestedInMembership] = useState(true);
  const [interestedInMilkSupply, setInterestedInMilkSupply] = useState(true);
  const [preferredShift, setPreferredShift] = useState<'Morning' | 'Evening' | 'Both'>('Both');
  const [expectedJoiningDate, setExpectedJoiningDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [referralCode, setReferralCode] = useState('');

  // ─── STEP 7: TERMS & CONSENT ───
  const [consentAccurate, setConsentAccurate] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);
  const [consentProcessing, setConsentProcessing] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(true); // Optional
  const [expandedClause, setExpandedClause] = useState<string | null>(null);

  // Auto-calculated totals
  const totalLivestock = (parseInt(cowCount) || 0) + (parseInt(buffaloCount) || 0);
  const totalDailyMilk = (parseFloat(cowMilkLPD) || 0) + (parseFloat(buffaloMilkLPD) || 0);

  // Send OTP
  const handleSendOtp = async () => {
    const clean = mobile.trim().replace(/\D/g, '');
    if (clean.length !== 10) {
      setErrorMsg(lang === 'mr' ? 'कृपया वैध १०-अंकी मोबाईल नंबर टाका.' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    setErrorMsg('');
    setOtpSending(true);

    try {
      const res = await sendFast2SmsOtp(clean);
      if (res.success) {
        setOtpSent(true);
      } else {
        setErrorMsg(res.message || (lang === 'mr' ? 'ओटीपी पाठवता आला नाही.' : 'Unable to dispatch OTP.'));
      }
    } catch (e: any) {
      setErrorMsg(e?.message || 'Unable to reach OTP gateway.');
    } finally {
      setOtpSending(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    const clean = mobile.trim().replace(/\D/g, '');
    const code = otpInput.trim();
    if (code.length !== 6) {
      setErrorMsg(lang === 'mr' ? '६-अंकी ओटीपी प्रविष्ट करा.' : 'Please enter 6-digit verification code.');
      return;
    }
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await verifyFast2SmsOtp(clean, code);
      if (res.verified) {
        setIsMobileVerified(true);
        setStep(2);
      } else {
        setErrorMsg(res.message || (lang === 'mr' ? 'अवैध ओटीपी कोड.' : 'Invalid OTP.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleService = (srv: string) => {
    setSelectedServices((prev) =>
      prev.includes(srv) ? prev.filter((s) => s !== srv) : [...prev, srv]
    );
  };

  // Submit Application
  const handleSubmitApplication = async () => {
    if (!consentAccurate || !consentTerms || !consentProcessing) {
      setErrorMsg(lang === 'mr' ? 'कृपया सर्व आवश्यक अटी व संमती बॉक्स निवडा.' : 'Please agree to all mandatory terms & declarations.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      // Generate standard Application ID: GD-FPC-2026-XXXXXX
      const randomSeq = String(Math.floor(100000 + Math.random() * 900000));
      const generatedAppId = `GD-FPC-2026-${randomSeq}`;

      const applicationData = {
        applicationId: generatedAppId,
        mobile: mobile.trim().replace(/\D/g, ''),
        fullName: fullName.trim(),
        dob,
        altMobile: altMobile.trim(),
        email: email.trim(),
        address: {
          village: village.trim(),
          taluka,
          district,
          pincode,
          residentialAddress: address.trim(),
        },
        agriculturalDetails: {
          occupation,
          experienceYears: Number(experienceYears) || 0,
          farmingType,
          landAcres: Number(landAcres) || 0,
          landOwnership,
          majorCrops,
          existingCoop,
        },
        livestockDetails: {
          cows: Number(cowCount) || 0,
          buffaloes: Number(buffaloCount) || 0,
          lactatingCows: Number(lactatingCows) || 0,
          lactatingBuffaloes: Number(lactatingBuffaloes) || 0,
          breeds: cattleBreeds,
          totalLivestock,
        },
        milkProduction: {
          cowMilkLPD: Number(cowMilkLPD) || 0,
          buffaloMilkLPD: Number(buffaloMilkLPD) || 0,
          totalDailyMilk,
          morningLPD: Number(morningLPD) || 0,
          eveningLPD: Number(eveningLPD) || 0,
          supplyToGDLPD: Number(supplyToGDLPD) || 0,
          currentBuyer,
          currentRate: Number(currentRate) || 0,
          milkingMethod,
          chillingFacility,
        },
        serviceInterests: selectedServices,
        membershipDetails: {
          proposedAmount: PROPOSED_MEMBERSHIP_FEE,
          paymentStatus: 'PHASE1_UNPAID', // Payment disabled in Phase 1
          interestedInMembership,
          interestedInMilkSupply,
          preferredShift,
          expectedJoiningDate,
          referralCode: referralCode.trim() || null,
        },
        consents: {
          accurateInfo: consentAccurate,
          termsAccepted: consentTerms,
          dataProcessing: consentProcessing,
          marketingAccepted: consentMarketing,
          acceptedAt: new Date().toISOString(),
          termsVersion: '1.0',
          language: lang,
        },
        applicationStatus: 'SUBMITTED', // Structured workflow initial status
        verificationStatus: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Save full record to protected farmerApplications and redacted status mirror
      await setDoc(doc(db, 'farmerApplications', generatedAppId), applicationData);
      await setDoc(doc(db, 'farmer_application_status', generatedAppId), {
        applicationId: generatedAppId,
        applicationStatus: 'SUBMITTED',
        verificationStatus: 'PENDING',
        maskedName: fullName.trim() ? `${fullName.trim().charAt(0)}***` : 'Registered Farmer',
        village: applicationData.address?.village || '',
        taluka: applicationData.address?.taluka || '',
        supplyLpd: applicationData.milkProduction?.supplyToGDLPD || 0,
        createdAt: applicationData.createdAt,
      });

      setSubmittedAppId(generatedAppId);
      onSuccess(generatedAppId);
    } catch (err: any) {
      console.error('Submit application error:', err);
      setErrorMsg(err.message || 'Error submitting application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // SUCCESS SCREEN
  if (submittedAppId) {
    return (
      <div className="flex flex-col min-h-screen bg-[#F8F6F2] text-[#261B14] font-sans px-4 py-8 items-center justify-center animate-fadeIn">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#DBC9B8] p-6 shadow-2xl text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#367B45] flex items-center justify-center text-3xl shadow-inner">
            ✓
          </div>

          <div>
            <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
              {lang === 'mr' ? 'नोंदणी यशस्वी!' : 'Application Submitted!'}
            </span>
            <h2 className="text-xl font-black text-[#10243A] mt-1">
              {lang === 'mr' ? 'आपला अर्ज यशस्वीरीत्या प्राप्त झाला आहे.' : 'Application Successfully Received'}
            </h2>
            <p className="text-xs text-[#261B14]/80 mt-2 leading-relaxed">
              {lang === 'mr'
                ? 'अर्जाची पडताळणी झाल्यानंतर जीडी ग्रामशक्तीचे प्रतिनिधी आपल्याशी संपर्क साधतील.'
                : 'GD Gramshakti field representatives will contact you shortly after preliminary verification.'}
            </p>
          </div>

          {/* Application ID Card */}
          <div className="w-full p-4 rounded-2xl bg-[#F8F6F2] border border-[#DBC9B8] flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-[#261B14]/70 uppercase tracking-wider">
              {lang === 'mr' ? 'आपला अर्ज क्रमांक (Application ID)' : 'Your Application ID'}
            </span>
            <span className="text-lg font-black font-mono text-[#10243A] tracking-wider select-all">
              {submittedAppId}
            </span>
            <span className="text-[10px] text-slate-500">
              {lang === 'mr' ? 'हा क्रमांक स्थिती तपासण्यासाठी जपून ठेवा' : 'Save this ID to track your status'}
            </span>
          </div>

          {/* Phase 1 payment notice */}
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-left text-xs text-blue-900 w-full">
            <p className="font-bold flex items-center gap-1">
              <span>ℹ️</span>
              <span>{lang === 'mr' ? 'शुल्क भरण्याची आवश्यकता नाही' : 'No Upfront Payment Required'}</span>
            </p>
            <p className="text-[11px] mt-0.5 text-blue-800">
              {lang === 'mr'
                ? 'टप्पा १ मध्ये सभासद शुल्क संकलन बंद आहे. पडताळणी व मंजुरीनंतरच अधिकृत चॅनेलद्वारे भरणा होईल.'
                : 'Phase 1 onboarding is registration-only. Fee is payable solely upon formal board approval.'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 w-full mt-2">
            <button
              type="button"
              onClick={() => onTrack(submittedAppId)}
              className="w-full py-3.5 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-black text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer border-none"
            >
              <span>🔍</span>
              <span>{lang === 'mr' ? 'अर्जाची स्थिती तपासा' : 'Track Application Status'}</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-[#10243A] font-bold text-xs border border-slate-300 cursor-pointer"
            >
              {lang === 'mr' ? 'मुख्य पृष्ठावर परत जा' : 'Back to Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F8F6F2] text-[#261B14] font-sans pb-28 animate-fadeIn">
      {/* ─── WIZARD TOP HEADER ─── */}
      <header className="sticky top-0 z-30 bg-[#10243A] text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={step > 1 ? () => setStep(step - 1) : onBack}
            className="p-1.5 -ml-1 rounded-lg hover:bg-white/10 text-white/90 hover:text-white border-none cursor-pointer"
            aria-label="Back"
          >
            ←
          </button>
          <div>
            <h1 className="text-sm font-black tracking-wide leading-tight">
              {lang === 'mr' ? 'शेतकरी सभासद नोंदणी' : 'FPC Farmer Registration'}
            </h1>
            <p className="text-[10px] text-white/70">
              {lang === 'mr' ? `टप्पा ${step} / ८` : `Step ${step} of 8`}
            </p>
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

      {/* ─── STEP PROGRESS BAR ─── */}
      <div className="w-full bg-[#E5DFD5] h-1.5 sticky top-[57px] z-20">
        <div
          className="bg-[#367B45] h-1.5 transition-all duration-300"
          style={{ width: `${(step / 8) * 100}%` }}
        />
      </div>

      <main className="max-w-xl mx-auto px-4 py-5 flex flex-col gap-4 w-full">
        {/* Error notification */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between animate-fadeIn">
            <span>{errorMsg}</span>
            <button
              onClick={() => setErrorMsg('')}
              className="text-red-500 font-bold ml-2 bg-transparent border-none cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* ═════════ STEP 1: MOBILE OTP ═════════ */}
        {step === 1 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs">
              <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                {lang === 'mr' ? 'पायरी १: मोबाईल पडताळणी' : 'Step 1: Mobile Verification'}
              </span>
              <h2 className="text-lg font-black text-[#10243A] mt-0.5">
                {lang === 'mr' ? 'आपला मोबाईल क्रमांक टाका' : 'Enter Your Mobile Number'}
              </h2>
              <p className="text-xs text-[#261B14]/70 mt-1">
                {lang === 'mr'
                  ? 'अर्जाची स्थिती आणि दूध संकलन पावत्या याच क्रमांकावर एसएमएसद्वारे मिळतील.'
                  : 'You will receive daily milk collection slips & verification updates on this number.'}
              </p>

              <div className="flex flex-col gap-3 mt-4">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'मोबाईल नंबर' : '10-Digit Mobile Number'}
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-2.5 bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-700">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="98XXXXXXXX"
                      disabled={otpSent}
                      className="flex-1 px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-sm font-bold text-[#10243A] outline-none focus:border-[#367B45]"
                    />
                  </div>
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpSending || mobile.length !== 10}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] disabled:opacity-50 text-white font-bold text-xs shadow-md cursor-pointer border-none flex items-center justify-center gap-2"
                  >
                    {otpSending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>📲</span>
                        <span>{lang === 'mr' ? 'ओटीपी पाठवा (Send OTP)' : 'Send OTP via Fast2SMS'}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex flex-col gap-3 pt-2 border-t border-[#DBC9B8]/50 animate-fadeIn">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#367B45] font-semibold">
                        ✓ {lang === 'mr' ? 'ओटीपी पाठवला आहे' : 'OTP dispatched'} (+91 {mobile})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpInput('');
                        }}
                        className="text-[#10243A] underline font-bold bg-transparent border-none cursor-pointer p-0"
                      >
                        {lang === 'mr' ? 'बदला' : 'Change'}
                      </button>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#261B14] block mb-1">
                        {lang === 'mr' ? '६-अंकी पडताळणी कोड' : '6-Digit Verification Code'}
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit OTP"
                        className="w-full px-3 py-2.5 bg-white border border-[#367B45] rounded-xl text-center text-lg font-mono font-bold tracking-widest text-[#10243A] outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={loading || otpInput.length !== 6}
                      className="w-full py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] disabled:opacity-50 text-white font-bold text-xs shadow-md cursor-pointer border-none flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>✓</span>
                          <span>{lang === 'mr' ? 'ओटीपी सत्यापित करा व पुढे जा' : 'Verify & Continue'}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═════════ STEP 2: PERSONAL INFORMATION ═════════ */}
        {step === 2 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी २: वैयक्तिक माहिती' : 'Step 2: Personal Information'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? 'शेतकऱ्याचे संपूर्ण नाव व पत्ता' : 'Farmer Details & Address'}
                </h2>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'पूर्ण नाव (आधार कार्डप्रमाणे) *' : 'Full Name (as per Aadhaar) *'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="उदा. रमेश तानाजी पवार"
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'जन्मतारीख *' : 'Date of Birth *'}
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'पर्यायी मोबाईल' : 'Alt Mobile'}
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={altMobile}
                    onChange={(e) => setAltMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="9XXXXXXXXX"
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'जिल्हा *' : 'District *'}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  >
                    <option value="Satara (सातारा)">Satara (सातारा)</option>
                    <option value="Sangli (सांगली)">Sangli (सांगली)</option>
                    <option value="Pune (पुणे)">Pune (पुणे)</option>
                    <option value="Kolhapur (कोल्हापूर)">Kolhapur (कोल्हापूर)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'तालुका *' : 'Taluka *'}
                  </label>
                  <select
                    value={taluka}
                    onChange={(e) => setTaluka(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  >
                    {SATARA_TALUKAS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'गाव *' : 'Village *'}
                  </label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="उदा. खेड, आरळे, शेणोली"
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'पिनकोड *' : 'PIN Code *'}
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="415001"
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'घरचा पत्ता / वस्ती' : 'Residential Address / Vasti'}
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="उदा. पाटीलमळा, पोस्ट खेड"
                  className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-medium text-[#10243A] outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!fullName.trim() || !village.trim()) {
                    setErrorMsg(lang === 'mr' ? 'कृपया पूर्ण नाव आणि गाव प्रविष्ट करा.' : 'Please enter full name and village.');
                    return;
                  }
                  setErrorMsg('');
                  setStep(3);
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-bold text-xs shadow-md cursor-pointer border-none"
              >
                {lang === 'mr' ? 'पुढील पायरी: कृषी माहिती →' : 'Next: Agricultural Details →'}
              </button>
            </div>
          </div>
        )}

        {/* ═════════ STEP 3: AGRICULTURAL DETAILS ═════════ */}
        {step === 3 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी ३: कृषी माहिती' : 'Step 3: Agricultural Information'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? 'शेती व व्यवसाय तपशील' : 'Farming & Land Details'}
                </h2>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'मुख्य व्यवसाय *' : 'Primary Occupation *'}
                </label>
                <select
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value as any)}
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                >
                  <option value="Dairy & Agriculture">दुग्ध व शेती व्यवसाय (Dairy & Agriculture)</option>
                  <option value="Dairy Farmer">केवळ दुग्ध उत्पादक (Dairy Farmer)</option>
                  <option value="Agricultural Farmer">केवळ शेती उत्पादक (Agricultural Farmer)</option>
                  <option value="Other">इतर कृषी उत्पादक (Other)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'अनुभव (वर्षे)' : 'Experience (Yrs)'}
                  </label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'शेती जमीन (एकर)' : 'Land (Acres)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={landAcres}
                    onChange={(e) => setLandAcres(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'जमिनीचा प्रकार' : 'Land Ownership Type'}
                </label>
                <select
                  value={landOwnership}
                  onChange={(e) => setLandOwnership(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                >
                  <option value="Self-owned">स्वतःची मालकी (Self-owned)</option>
                  <option value="Family-owned">कौटुंबिक / वडिलोपार्जित (Family-owned)</option>
                  <option value="Leased">खंडाने / भाडेतत्त्वावर (Leased)</option>
                  <option value="No agricultural land">शेतजमीन नाही (केवळ गोठा / पशू) (No agricultural land)</option>
                </select>
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  * शेतजमीन नसलेले दुग्ध उत्पादक शेतकरीसुद्धा पात्र आहेत.
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'मुख्य पिके / चारा पिके' : 'Major Crops Produced'}
                </label>
                <input
                  type="text"
                  value={majorCrops}
                  onChange={(e) => setMajorCrops(e.target.value)}
                  placeholder="उदा. ऊस, सोयाबीन, ज्वारी, मका चारा"
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'सध्याची सहकारी संस्था / दूध डेअरी' : 'Existing Cooperative / Dairy'}
                </label>
                <input
                  type="text"
                  value={existingCoop}
                  onChange={(e) => setExistingCoop(e.target.value)}
                  placeholder="उदा. स्थानिक दूध संस्था किंवा काहीही नाही"
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep(4);
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-bold text-xs shadow-md cursor-pointer border-none"
              >
                {lang === 'mr' ? 'पुढील पायरी: दुग्ध व पशुधन तपशील →' : 'Next: Livestock & Milk Production →'}
              </button>
            </div>
          </div>
        )}

        {/* ═════════ STEP 4: LIVESTOCK & MILK PRODUCTION ═════════ */}
        {step === 4 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी ४: दुग्ध व पशुधन तपशील' : 'Step 4: Dairy & Livestock Details'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? 'जनावरांची संख्या व दैनिक दूध उत्पादन' : 'Herd Size & Daily Milk Production'}
                </h2>
              </div>

              {/* Conditional Skip Banner for purely agricultural farmers */}
              {occupation === 'Agricultural Farmer' && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <span>ℹ️ {lang === 'mr' ? 'आपण केवळ शेती व्यवसाय निवडला आहे. आपल्याकडे जनावरे नसल्यास ० ठेवून पुढे जाऊ शकता.' : 'You can keep livestock numbers as 0 if exclusively an agricultural producer.'}</span>
                </div>
              )}

              {/* Livestock Counts */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'गायींची संख्या' : 'Total Cows'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cowCount}
                    onChange={(e) => setCowCount(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'दुभत्या गायी' : 'Lactating Cows'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={lactatingCows}
                    onChange={(e) => setLactatingCows(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'म्हशींची संख्या' : 'Total Buffaloes'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={buffaloCount}
                    onChange={(e) => setBuffaloCount(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'दुभत्या म्हशी' : 'Lactating Buffaloes'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={lactatingBuffaloes}
                    onChange={(e) => setLactatingBuffaloes(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'जनावरांची जात' : 'Cattle Breeds'}
                </label>
                <input
                  type="text"
                  value={cattleBreeds}
                  onChange={(e) => setCattleBreeds(e.target.value)}
                  placeholder="उदा. एचएफ, जर्सी, मुऱ्हा, जाफराबादी, खिलार"
                  className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                />
              </div>

              {/* Milk Production Figures */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DBC9B8]/50">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'गाय दूध (लिटर/दिवस)' : 'Cow Milk (LPD)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cowMilkLPD}
                    onChange={(e) => setCowMilkLPD(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'म्हैस दूध (लिटर/दिवस)' : 'Buffalo Milk (LPD)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={buffaloMilkLPD}
                    onChange={(e) => setBuffaloMilkLPD(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F0F7FD] border border-[#CDE5F8] flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-[#0079BF] block">
                    {lang === 'mr' ? 'एकूण दैनिक दूध उत्पादन' : 'Calculated Daily Production'}
                  </span>
                  <span className="text-[11px] text-slate-600">
                    {totalLivestock} {lang === 'mr' ? 'एकूण जनावरे' : 'livestock'}
                  </span>
                </div>
                <span className="text-lg font-black text-[#0079BF] font-mono">
                  {totalDailyMilk} LPD
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'जीडी ग्रामशक्तीला देऊ इच्छित दूध (लिटर/दिवस) *' : 'Available for Supply to GD Gramshakti (LPD) *'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={supplyToGDLPD}
                  onChange={(e) => setSupplyToGDLPD(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border-2 border-[#367B45] rounded-xl text-sm font-bold text-[#10243A] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'सध्याचा संकलन दर (₹)' : 'Current Rate (₹/L)'}
                  </label>
                  <input
                    type="number"
                    value={currentRate}
                    onChange={(e) => setCurrentRate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#261B14] block mb-1">
                    {lang === 'mr' ? 'दोहन पद्धत' : 'Milking Method'}
                  </label>
                  <select
                    value={milkingMethod}
                    onChange={(e) => setMilkingMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                  >
                    <option value="Manual (हात दोहन)">हात दोहन (Manual)</option>
                    <option value="Machine (मशीन दोहन)">मशीन दोहन (Milking Machine)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep(5);
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-bold text-xs shadow-md cursor-pointer border-none"
              >
                {lang === 'mr' ? 'पुढील पायरी: अपेक्षित सेवा निवडा →' : 'Next: Required FPC Services →'}
              </button>
            </div>
          </div>
        )}

        {/* ═════════ STEP 5: REQUIRED SERVICES ═════════ */}
        {step === 5 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी ५: अपेक्षित एफपीसी सेवा' : 'Step 5: Required FPC Services'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? 'आपणास कोणत्या सेवांमध्ये रस आहे?' : 'Select Services You Need'}
                </h2>
                <p className="text-xs text-[#261B14]/70 mt-0.5">
                  {lang === 'mr' ? 'एकापेक्षा जास्त पर्याय निवडू शकता' : 'You can select multiple options'}
                </p>
              </div>

              <div className="flex flex-col gap-2 mt-2">
                {[
                  'Milk procurement (दूध संकलन)',
                  'Cattle feed (सकस पशुखाद्य)',
                  'Napier grass (नेपियर हिरवा चारा)',
                  'Silage (मका सायलेज गाठी)',
                  'Veterinary assistance (पशुवैद्यकीय उपचार)',
                  'Organic fertilizers (सेंद्रिय खते / स्लरी)',
                  'Agricultural produce selling (शेतमाल विक्री साहाय्य)',
                  'Cow dung procurement for biogas (बायोगॅससाठी शेण खरेदी)',
                  'Government scheme assistance (शासकीय योजना व अनुदान)',
                  'Agricultural training (आधुनिक दुग्धशाळा प्रशिक्षण)',
                  'Farmer membership (कायदेशीर सभासदत्व व समभाग)',
                ].map((srv) => {
                  const isChecked = selectedServices.includes(srv);
                  return (
                    <label
                      key={srv}
                      className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-[#F0FDF4] border-[#367B45] text-[#166534] font-bold shadow-2xs'
                          : 'bg-[#F8F6F2] border-[#DBC9B8] text-[#261B14] hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleService(srv)}
                        className="w-4 h-4 rounded text-[#367B45] focus:ring-[#367B45]"
                      />
                      <span className="text-xs leading-tight">{srv}</span>
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep(6);
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-bold text-xs shadow-md cursor-pointer border-none"
              >
                {lang === 'mr' ? 'पुढील पायरी: सभासदत्व तपशील →' : 'Next: Membership Details →'}
              </button>
            </div>
          </div>
        )}

        {/* ═════════ STEP 6: MEMBERSHIP INFO ═════════ */}
        {step === 6 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी ६: सभासदत्व माहिती' : 'Step 6: Membership Information'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? 'सभासदत्व व पुरवठा नियोजन' : 'Membership & Supply Schedule'}
                </h2>
              </div>

              {/* Proposed fee display */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#10243A] to-[#1A3654] text-white flex items-center justify-between">
                <div>
                  <span className="text-xs text-white/80 block">
                    {lang === 'mr' ? 'प्रस्तावित वार्षिक सभासदत्व' : 'Proposed Annual Membership'}
                  </span>
                  <span className="text-xl font-black text-emerald-400">₹{PROPOSED_MEMBERSHIP_FEE}</span>
                </div>
                <span className="text-[10px] bg-[#367B45] text-white px-2 py-1 rounded-full font-bold">
                  {lang === 'mr' ? 'टप्पा १ मध्ये मोफत अर्ज' : 'Phase 1 Registration Free'}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'आपणास दूध पुरवठा कोणत्या वेळेत करायचा आहे?' : 'Preferred Collection Shift'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Morning', 'Evening', 'Both'] as const).map((shift) => (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => setPreferredShift(shift)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        preferredShift === shift
                          ? 'bg-[#367B45] text-white border-[#367B45]'
                          : 'bg-[#F8F6F2] border-[#DBC9B8] text-[#10243A]'
                      }`}
                    >
                      {shift === 'Morning' && (lang === 'mr' ? '🌅 सकाळ' : 'Morning')}
                      {shift === 'Evening' && (lang === 'mr' ? '🌇 संध्याकाळ' : 'Evening')}
                      {shift === 'Both' && (lang === 'mr' ? '🔄 दोन्ही वेळ' : 'Both Shifts')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'दूध पुरवठा सुरू करण्याची अंदाजे तारीख' : 'Expected Date of Milk Supply'}
                </label>
                <input
                  type="date"
                  value={expectedJoiningDate}
                  onChange={(e) => setExpectedJoiningDate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#261B14] block mb-1">
                  {lang === 'mr' ? 'रेफरल कोड किंवा प्रतिनिधी क्रमांक (ऐच्छिक)' : 'Referral / Representative Code (Optional)'}
                </label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="उदा. GD-REP-01 किंवा मित्र शेतकरी"
                  className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#DBC9B8] rounded-xl text-xs font-bold text-[#10243A] outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep(7);
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-bold text-xs shadow-md cursor-pointer border-none"
              >
                {lang === 'mr' ? 'पुढील पायरी: अटी व संमतीपत्र →' : 'Next: Terms & Declarations →'}
              </button>
            </div>
          </div>
        )}

        {/* ═════════ STEP 7: TERMS & CONDITIONS ═════════ */}
        {step === 7 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी ७: अटी व कायदेशीर संमती' : 'Step 7: Terms & Declarations'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? '१४ कलमी नियमावली व संमती' : '14-Clause Governance & Consent'}
                </h2>
                <p className="text-xs text-[#261B14]/70 mt-0.5">
                  {lang === 'mr' ? 'कृपया अटी वाचा आणि आवश्यक संमती द्या' : 'Please review the clauses and tick the mandatory consents.'}
                </p>
              </div>

              {/* Expandable Clauses Preview */}
              <div className="max-h-[220px] overflow-y-auto divide-y divide-[#DBC9B8]/50 border border-[#DBC9B8] rounded-xl p-2 bg-[#F8F6F2] text-xs">
                {FPC_TERMS_CLAUSES.map((c) => {
                  const isExp = expandedClause === c.number;
                  return (
                    <div key={c.number} className="py-2">
                      <button
                        type="button"
                        onClick={() => setExpandedClause(isExp ? null : c.number)}
                        className="w-full flex items-center justify-between text-left font-bold text-[#10243A] hover:text-[#367B45] bg-transparent border-none cursor-pointer p-0"
                      >
                        <span>
                          {c.number} {lang === 'mr' ? c.titleMr : c.titleEn}
                        </span>
                        <span className="text-slate-400 font-normal">{isExp ? '▲' : '▼'}</span>
                      </button>
                      {isExp && (
                        <ul className="list-disc list-inside mt-1.5 space-y-1 text-[11px] text-[#261B14]/80 pl-1">
                          {(lang === 'mr' ? c.contentMr : c.contentEn).map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 3 Mandatory Consent Checkboxes + 1 Optional */}
              <div className="flex flex-col gap-2.5 pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentAccurate}
                    onChange={(e) => setConsentAccurate(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#367B45] focus:ring-[#367B45]"
                  />
                  <span className="text-xs text-[#10243A] leading-tight font-medium">
                    {lang === 'mr'
                      ? 'मी खात्री करतो की अर्जात भरलेली सर्व माहिती सत्य व अचूक आहे. *'
                      : 'I confirm that the information provided is accurate and true. *'}
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentTerms}
                    onChange={(e) => setConsentTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#367B45] focus:ring-[#367B45]"
                  />
                  <span className="text-xs text-[#10243A] leading-tight font-medium">
                    {lang === 'mr'
                      ? 'मी जीडी ग्रामशक्ती एफपीसीचे सर्व १४ कलमी नियम व अटी वाचल्या असून मला त्या मान्य आहेत. *'
                      : 'I have read and agree to all 14 clauses of GD Gramshakti FPC terms. *'}
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentProcessing}
                    onChange={(e) => setConsentProcessing(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#367B45] focus:ring-[#367B45]"
                  />
                  <span className="text-xs text-[#10243A] leading-tight font-medium">
                    {lang === 'mr'
                      ? 'माझ्या अर्जाच्या पडताळणीसाठी व संपर्क साधण्यासाठी माहितीच्या प्रक्रियेस माझी संमती आहे. *'
                      : 'I consent to the processing of my information for verification & communication. *'}
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1 border-t border-[#DBC9B8]/40">
                  <input
                    type="checkbox"
                    checked={consentMarketing}
                    onChange={(e) => setConsentMarketing(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#367B45] focus:ring-[#367B45]"
                  />
                  <span className="text-[11px] text-[#261B14]/70 leading-tight">
                    {lang === 'mr'
                      ? 'मला व्हॉट्सॲप / एसएमएसद्वारे शेतीविषयक मार्गदर्शन व योजनांचे संदेश मिळण्यास हरकत नाही. (ऐच्छिक)'
                      : 'I agree to receive agricultural updates and advisory via SMS/WhatsApp. (Optional)'}
                  </span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!consentAccurate || !consentTerms || !consentProcessing) {
                    setErrorMsg(lang === 'mr' ? 'कृपया वरील ३ आवश्यक संमती बॉक्स निवडा.' : 'Please tick all 3 mandatory consent boxes.');
                    return;
                  }
                  setErrorMsg('');
                  setStep(8);
                }}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#367B45] hover:bg-[#2B6337] text-white font-bold text-xs shadow-md cursor-pointer border-none"
              >
                {lang === 'mr' ? 'पुढील पायरी: अर्ज पुनरावलोकन (Review) →' : 'Next: Review & Submit →'}
              </button>
            </div>
          </div>
        )}

        {/* ═════════ STEP 8: REVIEW & SUBMIT ═════════ */}
        {step === 8 && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-white border border-[#DBC9B8] shadow-xs flex flex-col gap-4">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider">
                  {lang === 'mr' ? 'पायरी ८: अर्ज पुनरावलोकन' : 'Step 8: Review & Submit'}
                </span>
                <h2 className="text-lg font-black text-[#10243A]">
                  {lang === 'mr' ? 'अर्जाची पडताळणी करा' : 'Review Application Summary'}
                </h2>
                <p className="text-xs text-[#261B14]/70 mt-0.5">
                  {lang === 'mr' ? 'माहिती तपासा आणि अंतिम अर्ज सादर करा.' : 'Review your entered details before final submission.'}
                </p>
              </div>

              {/* Summary Sections */}
              <div className="flex flex-col gap-2.5 text-xs">
                {/* Personal */}
                <div className="p-3 rounded-xl bg-[#F8F6F2] border border-[#DBC9B8] flex flex-col gap-1">
                  <div className="flex items-center justify-between font-bold text-[#10243A]">
                    <span>👤 {lang === 'mr' ? 'शेतकऱ्याची माहिती' : 'Personal Info'}</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[#367B45] underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      {lang === 'mr' ? 'बदला' : 'Edit'}
                    </button>
                  </div>
                  <p><strong>{fullName}</strong> · +91 {mobile}</p>
                  <p className="text-slate-600">{village}, {taluka}, {district} ({pincode})</p>
                </div>

                {/* Farming & Livestock */}
                <div className="p-3 rounded-xl bg-[#F8F6F2] border border-[#DBC9B8] flex flex-col gap-1">
                  <div className="flex items-center justify-between font-bold text-[#10243A]">
                    <span>🐄 {lang === 'mr' ? 'शेती व पशुधन' : 'Farming & Herd'}</span>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="text-[#367B45] underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      {lang === 'mr' ? 'बदला' : 'Edit'}
                    </button>
                  </div>
                  <p><strong>{occupation}</strong> ({landAcres} acres · {landOwnership})</p>
                  <p className="text-slate-600">
                    {totalLivestock} जनावरे ({cowCount} गायी, {buffaloCount} म्हशी) · {totalDailyMilk} LPD उत्पादन
                  </p>
                  <p className="text-[#367B45] font-bold">
                    जीडी पुरवठा: {supplyToGDLPD} LPD ({preferredShift})
                  </p>
                </div>

                {/* Selected Services */}
                <div className="p-3 rounded-xl bg-[#F8F6F2] border border-[#DBC9B8] flex flex-col gap-1">
                  <div className="flex items-center justify-between font-bold text-[#10243A]">
                    <span>🌾 {lang === 'mr' ? 'अपेक्षित सेवा' : 'Selected Services'}</span>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="text-[#367B45] underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      {lang === 'mr' ? 'बदला' : 'Edit'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedServices.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px]"
                      >
                        {s.split('(')[0]}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Fee Status */}
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-center justify-between">
                  <div>
                    <span className="font-bold block">
                      {lang === 'mr' ? 'वार्षिक सभासदत्व शुल्क' : 'Annual Membership Fee'}
                    </span>
                    <span className="text-[11px] text-blue-700">
                      {lang === 'mr' ? 'मंजुरीनंतर देय (आता भरण्याची गरज नाही)' : 'Payable post-approval (No payment now)'}
                    </span>
                  </div>
                  <span className="text-lg font-black text-blue-900">₹{PROPOSED_MEMBERSHIP_FEE}</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleSubmitApplication}
                disabled={loading}
                className="w-full mt-2 py-4 px-4 rounded-xl bg-gradient-to-r from-[#367B45] to-[#2B6337] hover:from-[#2B6337] hover:to-[#22502C] text-white font-black text-base shadow-xl cursor-pointer border-none flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>📤</span>
                    <span>{lang === 'mr' ? 'अर्ज सादर करा (Submit Application)' : 'Submit Application'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
