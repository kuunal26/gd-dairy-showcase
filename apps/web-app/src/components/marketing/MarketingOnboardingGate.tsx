'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  FileCheck2,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  LogOut,
  Lock,
  Sparkles,
  Gift,
} from 'lucide-react';
import { MarketingRegistrationRecord } from '@/lib/models';
import {
  BA_REGISTRATION_FEE_INR,
  BA_TERMS_VERSION,
  completeMarketingRegistration,
  completeWaivedMarketingRegistration,
  getPendingMarketingRegistrationByOrder,
  normalizePhone10,
  savePendingMarketingRegistration,
} from '@/lib/staff';
import { launchCashfreeRedirect, verifyCashfreeOrder } from '@/lib/cashfreePayment';

interface MarketingOnboardingGateProps {
  staff: {
    id: string;
    name: string;
    phone: string;
    referralCode?: string;
    upiId?: string;
  };
  initialRecord?: MarketingRegistrationRecord | null;
  verifyingOrderId?: string | null;
  onCompleted: (record: MarketingRegistrationRecord) => void;
  onLogout?: () => void;
}

const CLAUSES = [
  {
    num: '1',
    title: 'एकल वैयक्तिक व्यवसाय सहयोगी भूमिका (Single Individual Business Associate Role)',
    text: 'मी GD Dairy, GD Gramshakti FPC आणि GDBIOGAS यांचा स्वतंत्र एकल वैयक्तिक व्यवसाय सहयोगी (Independent Single Individual Business Associate) म्हणून काम करीत असून ही कंपनीची नियमित नोकरी किंवा पगाराचे पद नाही याची मला पूर्ण जाणीव आहे.',
  },
  {
    num: '2',
    title: 'एकदाच ₹५० नोंदणी व पोर्टल सक्रियीकरण शुल्क (One-Time ₹50 Cashfree Registration Fee)',
    text: 'माझा बिझनेस असोसिएट कोड, ग्राहक CRM डॅशबोर्ड आणि अधिकृत डिजिटल करार सक्रिय करण्यासाठी मी एकदाच ₹५० (पन्नास रुपये) नॉन-रिफंडेबल नोंदणी शुल्क अधिकृत Cashfree Payment Gateway द्वारे ऑनलाईन भरणे बंधनकारक आहे.',
  },
  {
    num: '3',
    title: 'उत्पन्नाची हमी नाही (Performance-Based Service Fee · No Fixed Income Guarantee)',
    text: '८-मार्गी उत्पन्न योजनेत दर्शविलेले मोबदले (उदा. पात्र मासिक दूध ग्राहकावर ₹५०, शेतकरी सर्व्हेक्षण/KYC सहाय्य, समन्वय व बुकिंग सेवा शुल्क) हे केवळ प्रत्यक्ष कामाच्या उद्दिष्टांवर व पडताळणीवर आधारित संभाव्य मोबदले आहेत; ही कोणतीही निश्चित पगार किंवा हमीची योजना नाही.',
  },
  {
    num: '4',
    title: 'रोख व्यवहारास सक्त बंदी (Zero-Cash & No Personal Account Transfers)',
    text: 'मी कोणत्याही ग्राहक, शेतकरी, वितरक किंवा प्रकल्प भागीदाराकडून कंपनीच्या नावाने रोख रक्कम अथवा स्वतःच्या वैयक्तिक खात्यावर/UPI वर पैसे स्वीकारणार नाही. सर्व व्यवहार केवळ कंपनीच्या अधिकृत पोर्टल (gddairy.in) किंवा कंपनीच्या अधिकृत बँक खात्यातच होतील.',
  },
  {
    num: '5',
    title: 'कायदेशीर व नियामक अनुपालन (RBI, SEBI & Ethical Representation)',
    text: 'कोणतीही अनधिकृत ठेव किंवा बेकायदेशीर आर्थिक परताव्याचे आमिष मी कोणालाही देणार नाही. केवळ कंपनीने पोर्टलवर दिलेली अधिकृत माहिती, उत्पादने, शेतकरी सर्व्हेक्षण आणि प्रकल्प समन्वय सेवा नियमांनुसार सादर करेन.',
  },
  {
    num: '6',
    title: 'कर कपात (TDS) व बँक/UPI देयके (Statutory TDS & Verified Payouts)',
    text: 'माझे सर्व मान्य सेवा शुल्क व प्रोत्साहन देयके आयकर कायद्यानुसार लागू टीडीएस (TDS) वजा करून माझ्या नोंदणीकृत UPI आयडी किंवा बँक खात्यावर जमा केली जातील.',
  },
];

export default function MarketingOnboardingGate({
  staff,
  initialRecord,
  verifyingOrderId,
  onCompleted,
  onLogout,
}: MarketingOnboardingGateProps) {
  const cleanPhone = normalizePhone10(staff.phone);
  const referralCode = staff.referralCode || 'GD50';
  const isWaived = Boolean(initialRecord?.feeWaived);

  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptFee, setAcceptFee] = useState(false);
  const [signature, setSignature] = useState(
    initialRecord?.pendingSignatureText || initialRecord?.signatureText || ''
  );
  const [upiInput, setUpiInput] = useState(
    staff.upiId || initialRecord?.pendingUpiId || initialRecord?.upiId || `${cleanPhone}@upi`
  );
  const [pendingOrderId, setPendingOrderId] = useState<string>(
    verifyingOrderId || initialRecord?.pendingOrderId || ''
  );

  const [verifying, setVerifying] = useState(Boolean(verifyingOrderId));
  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [completedBanner, setCompletedBanner] = useState<MarketingRegistrationRecord | null>(null);

  const runOrderVerification = async (orderIdToCheck: string, isAutoReturn = false) => {
    const cleanOrder = (orderIdToCheck || '').trim();
    if (!cleanOrder) return;

    setVerifying(true);
    setErrorMsg('');
    setStatusNotice('Checking ₹50 payment status with Cashfree...');

    try {
      const result = await verifyCashfreeOrder(cleanOrder);

      if (result.success && result.paid && Number(result.order_amount || 0) >= BA_REGISTRATION_FEE_INR) {
        const pendingMeta = await getPendingMarketingRegistrationByOrder(cleanOrder);
        const finalSignature =
          signature.trim() ||
          pendingMeta?.pendingSignatureText ||
          initialRecord?.pendingSignatureText ||
          staff.name;
        const finalUpi =
          upiInput.trim() ||
          pendingMeta?.pendingUpiId ||
          initialRecord?.pendingUpiId ||
          staff.upiId;

        const record = await completeMarketingRegistration({
          staffId: staff.id,
          name: staff.name,
          phone: cleanPhone,
          referralCode,
          upiId: finalUpi,
          signatureText: finalSignature,
          orderId: result.order_id || cleanOrder,
          cfOrderId: result.cf_order_id ? String(result.cf_order_id) : '',
          amountPaid: Number(result.order_amount || BA_REGISTRATION_FEE_INR),
        });

        setCompletedBanner(record);
        setStatusNotice('');
        setTimeout(() => {
          onCompleted(record);
        }, 1200);
        return;
      }

      const orderStatus = result.order_status || 'PENDING';
      setPendingOrderId(cleanOrder);
      setStatusNotice('');
      if (isAutoReturn) {
        setErrorMsg(
          `Payment was not completed yet (Order: ${cleanOrder} · Cashfree Status: ${orderStatus}). Complete your ₹${BA_REGISTRATION_FEE_INR} payment via Cashfree to activate your account, or click "Check Paid Status" if amount was already debited.`
        );
      } else {
        setErrorMsg(
          `Cashfree reports order ${cleanOrder} status is "${orderStatus}" (not PAID yet). Please complete payment to unlock the desk.`
        );
      }
    } catch (err: any) {
      setStatusNotice('');
      setErrorMsg(err?.message || 'Unable to verify payment status right now. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (verifyingOrderId) {
      runOrderVerification(verifyingOrderId, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verifyingOrderId]);

  const handleAcceptAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!acceptTerms || (!isWaived && !acceptFee)) {
      setErrorMsg(
        isWaived
          ? 'कृपया अटी व शर्ती मान्य करण्यासाठी संमती बॉक्स निवडा.'
          : 'कृपया दोन्ही संमती बॉक्स (Terms & ₹50 Registration Fee) निवडा.'
      );
      return;
    }

    if (signature.trim().length < 2) {
      setErrorMsg('कृपया डिजिटल स्वाक्षरीसाठी तुमचे पूर्ण नाव प्रविष्ट करा.');
      return;
    }

    setPaying(true);
    try {
      if (isWaived) {
        const record = await completeWaivedMarketingRegistration({
          staffId: staff.id,
          name: staff.name,
          phone: cleanPhone,
          referralCode,
          upiId: upiInput.trim(),
          signatureText: signature.trim(),
        });
        setCompletedBanner(record);
        setTimeout(() => {
          onCompleted(record);
        }, 1200);
        return;
      }

      const orderId = `gd_ba_reg_${cleanPhone}_${Date.now()}`;
      setPendingOrderId(orderId);

      // Save pending acceptance & order metadata prior to Cashfree redirect
      await savePendingMarketingRegistration({
        staffId: staff.id,
        name: staff.name,
        phone: cleanPhone,
        referralCode,
        upiId: upiInput.trim(),
        signatureText: signature.trim(),
        orderId,
      });

      const currentPath =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/app')
          ? '/marketing'
          : typeof window !== 'undefined'
          ? window.location.pathname
          : '/marketing';

      await launchCashfreeRedirect({
        amount: BA_REGISTRATION_FEE_INR,
        orderId,
        type: 'ba_registration',
        returnPath: currentPath === '/' ? '/marketing' : currentPath,
        customer: {
          id: staff.id,
          name: staff.name,
          phone: cleanPhone,
          email: `${cleanPhone}@gddairy.in`,
        },
        note: `GD GRAMSHAKTI SHG Business Associate Registration Fee ₹${BA_REGISTRATION_FEE_INR} (${referralCode})`,
      });
    } catch (err: any) {
      console.error('Cashfree BA registration error:', err);
      setErrorMsg(err?.message || 'Could not launch Cashfree checkout. Please check connection and retry.');
      setPaying(false);
    }
  };

  if (completedBanner) {
    return (
      <div className="min-h-screen bg-[#FBF9EE] text-[#0C2B1C] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#0B5E2C] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-1">
            <span className="inline-block bg-[#EAF5E9] text-[#0B5E2C] text-[11px] font-bold px-3 py-1 rounded-full">
              {completedBanner.feeWaived ? 'मोफत प्रवेश सक्रिय! (Free Access)' : 'नोंदणी व पेमेंट यशस्वी!'}
            </span>
            <h2 className="text-xl font-extrabold text-[#0C2B1C]">
              Welcome, {staff.name}!
            </h2>
            <p className="text-xs text-[#5E6D62]">
              {completedBanner.feeWaived
                ? `Admin Fee Waiver (Free Access · ₹0) & Terms (${BA_TERMS_VERSION}) recorded. Opening your Business Associate Desk...`
                : `₹${completedBanner.registrationFeeAmount} registration fee verified via Cashfree & Terms (${BA_TERMS_VERSION}) recorded. Opening your Business Associate Desk...`}
            </p>
          </div>
          <div className="bg-[#F9F8F2] border border-[#E7E2CE] rounded-2xl p-3 text-xs font-mono text-left space-y-1">
            <div>Referral Code: <strong>{referralCode}</strong></div>
            {completedBanner.feeWaived ? (
              <div>Access Mode: <strong className="text-[#0B5E2C]">FREE ACCESS (₹50 Waived by Admin)</strong></div>
            ) : (
              <>
                <div>Order ID: <strong>{completedBanner.registrationOrderId}</strong></div>
                {completedBanner.registrationCfOrderId && (
                  <div>Cashfree Ref: <strong>{completedBanner.registrationCfOrderId}</strong></div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9EE] text-[#0C2B1C] font-sans pb-12">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E7E2CE] px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.png" alt="GD Dairy" className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0" />
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base tracking-tight truncate">
                GD GRAMSHAKTI SHG
              </p>
              <p className="text-[11px] text-[#5E6D62] truncate">
                +91 {cleanPhone} · BA Activation
              </p>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-5 sm:pt-7 space-y-5">
        {/* ─── Top Banner ─── */}
        <section className="rounded-3xl bg-gradient-to-br from-[#0B5E2C] via-[#0E7036] to-[#063E1C] text-white p-5 sm:p-6 shadow-lg border border-emerald-400/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {isWaived ? (
              <span className="inline-flex items-center gap-1.5 bg-emerald-300 text-[#042E15] px-3 py-1 rounded-full text-[11px] font-extrabold shadow-xs">
                <Gift className="w-3.5 h-3.5" />
                <span>मोफत प्रवेश मंजूर · Fee Waived — Free Access</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-amber-300 text-[#3B2A00] px-3 py-1 rounded-full text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>प्रथम लॉगिन सक्रियीकरण · First-Login Activation Required</span>
              </span>
            )}
            <span className="font-mono text-xs bg-white/15 px-2.5 py-1 rounded-full">
              Code: {referralCode}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">
            {isWaived
              ? `नमस्कार ${staff.name}, तुम्हाला मोफत प्रवेश (Free Access) मिळाला आहे!`
              : `नमस्कार ${staff.name}, अटी व शर्ती मान्य करून नोंदणी पूर्ण करा`}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
            {isWaived ? (
              <>
                प्रशासनाकडून तुमचे ₹{BA_REGISTRATION_FEE_INR} नोंदणी / सिक्युरिटी शुल्क माफ केले गेले आहे (<strong>Free Access Granted</strong>). खालील अटी व शर्ती मान्य करून कोणतेही पेमेंट न करता लगेच प्रवेश मिळवा.
              </>
            ) : (
              <>
                तुमचा <strong>Business Associate Desk</strong> सुरू करण्यासाठी खालील अधिकृत व्यवसाय विकास व सेवा शुल्क धोरणाच्या अटी मान्य करा आणि <strong>₹{BA_REGISTRATION_FEE_INR} एकदाच नोंदणी शुल्क</strong> Cashfree द्वारे भरा.
              </>
            )}
          </p>
        </section>

        {/* ─── Verification Loading / Errors ─── */}
        {verifying && (
          <div className="bg-white border border-emerald-300 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
            <RefreshCw className="w-5 h-5 text-[#0B5E2C] animate-spin shrink-0" />
            <div className="text-xs">
              <p className="font-bold text-[#0C2B1C]">Verifying Cashfree Payment...</p>
              <p className="text-[#5E6D62]">{statusNotice || 'Confirming ₹50 transaction status directly with Cashfree PG.'}</p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-4 space-y-2.5 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{errorMsg}</p>
            </div>
            {pendingOrderId && !verifying && (
              <button
                type="button"
                onClick={() => runOrderVerification(pendingOrderId, false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-red-300 text-red-700 font-bold text-xs hover:bg-red-100 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Check Paid Status</span>
              </button>
            )}
          </div>
        )}

        {/* ─── Legal Terms & Conditions Document Card ─── */}
        <section className="bg-white rounded-3xl border border-[#E7E2CE] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F0EBD8] bg-[#F9F8F2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EAF5E9] text-[#0B5E2C] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#0C2B1C]">
                  अधिकृत व्यवसाय विकास धोरण व अटी (Terms &amp; Conditions)
                </h2>
                <p className="text-[11px] text-[#5E6D62]">
                  GD Dairy / GD Gramshakti FPC / GDBIOGAS Private Limited · Version {BA_TERMS_VERSION}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold bg-white px-2.5 py-1 rounded-full border border-[#E2DCBD] text-[#5E6D62] self-start sm:self-center">
              Market Road, Satara - 415001
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-3 max-h-[340px] overflow-y-auto bg-[#FCFBF6]">
            <div className="p-3 rounded-xl bg-[#EAF5E9]/70 border border-[#CDE8CC] text-[11px] text-[#0C2B1C] leading-relaxed">
              <strong>नोंदणीकृत कार्यालय:</strong> प्लॉट क्र. १७, गिरीश सदन, लँड रेकॉर्ड को-ऑप. हौसिंग सोसायटी, सदरबझार, सातारा - ४१५००१. खालील अटी प्रत्येक नवीन व सक्रिय बिझनेस असोसिएटसाठी बंधनकारक आहेत:
            </div>

            {CLAUSES.map((clause) => (
              <div
                key={clause.num}
                className="p-3.5 rounded-2xl bg-white border border-[#E7E2CE] space-y-1"
              >
                <h3 className="text-xs font-extrabold text-[#0B5E2C]">
                  {clause.num}. {clause.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#425247] leading-relaxed">
                  {clause.text}
                </p>
                {clause.num === '2' && isWaived && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 bg-[#EAF5E9] text-[#0B5E2C] border border-[#CDE8CC] text-[11px] font-bold px-2.5 py-1 rounded-lg">
                    <Gift className="w-3.5 h-3.5 shrink-0" />
                    <span>प्रशासकीय सूट लागू (Admin Waiver): तुमचे ₹{BA_REGISTRATION_FEE_INR} शुल्क माफ केले आहे (Free Access · ₹0).</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* ─── Acceptance Form & ₹50 Cashfree Checkout ─── */}
          <form onSubmit={handleAcceptAndPay} className="p-4 sm:p-6 border-t border-[#E7E2CE] bg-white space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#0C2B1C] mb-1">
                  Digital Signature (तुमचे पूर्ण नाव टाइप करा) *
                </label>
                <input
                  type="text"
                  required
                  placeholder={staff.name}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs font-bold text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0C2B1C] mb-1">
                  Payout UPI ID (कमिशन व मोबदल्यासाठी)
                </label>
                <input
                  type="text"
                  placeholder={`${cleanPhone}@upi`}
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs font-mono text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                />
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F9F8F2] border border-[#E2DCBD] cursor-pointer hover:border-[#0B5E2C] transition">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0B5E2C] shrink-0 cursor-pointer"
                />
                <span className="text-[#0C2B1C] leading-relaxed">
                  <strong>मी सर्व अटी व शर्ती मान्य करतो/करते:</strong> मी वर नमूद केलेले सर्व कायदेशीर नियम, रोख व्यवहारास बंदी (Zero-Cash Policy), TDS नियम आणि कामगिरीवर आधारित सेवा शुल्क अटी वाचल्या आहेत व मला त्या पूर्णपणे मान्य आहेत.
                </span>
              </label>

              {!isWaived && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F9F8F2] border border-[#E2DCBD] cursor-pointer hover:border-[#0B5E2C] transition">
                  <input
                    type="checkbox"
                    checked={acceptFee}
                    onChange={(e) => setAcceptFee(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#0B5E2C] shrink-0 cursor-pointer"
                  />
                  <span className="text-[#0C2B1C] leading-relaxed">
                    <strong>₹{BA_REGISTRATION_FEE_INR} नोंदणी शुल्क संमती:</strong> पोर्टल सक्रिय करण्यासाठी मी <strong>₹{BA_REGISTRATION_FEE_INR} (एकदाच)</strong> अधिकृत Cashfree Payment Gateway द्वारे भरण्यास सहमत आहे.
                  </span>
                </label>
              )}
            </div>

            {/* Fee / Free Access Summary Strip */}
            {isWaived ? (
              <div className="rounded-2xl bg-[#EAF5E9] border border-[#86EFAC] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0B5E2C] text-white flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#0C2B1C]">
                      Free Access Granted · शुल्क माफ (Fee Waived)
                    </p>
                    <p className="text-[11px] text-[#0B5E2C] font-medium">
                      ₹{BA_REGISTRATION_FEE_INR} Registration / Security Fee waived by Admin · No payment needed
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center justify-end gap-1.5">
                    <span className="text-xs line-through text-[#5E6D62]">₹{BA_REGISTRATION_FEE_INR}</span>
                    <span className="text-lg sm:text-xl font-black text-[#0B5E2C]">FREE</span>
                  </div>
                  <span className="block text-[10px] font-bold text-[#0B5E2C]">₹0 Payable</span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#FEF3C7]/70 border border-[#FDE68A] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#0C2B1C]">
                      One-Time Business Associate Registration
                    </p>
                    <p className="text-[11px] text-[#78350F]">
                      UPI · Debit/Credit Card · NetBanking via Cashfree
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl font-black text-[#0B5E2C]">₹{BA_REGISTRATION_FEE_INR}</span>
                  <span className="block text-[10px] font-semibold text-[#78350F]">One-time</span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {pendingOrderId && !isWaived && (
                <button
                  type="button"
                  disabled={verifying || paying}
                  onClick={() => runOrderVerification(pendingOrderId, false)}
                  className="sm:w-56 py-3 px-4 rounded-xl border border-[#0B5E2C] text-[#0B5E2C] bg-[#EAF5E9] hover:bg-[#DDF0DA] text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${verifying ? 'animate-spin' : ''}`} />
                  <span>Check Paid Status</span>
                </button>
              )}

              <button
                type="submit"
                disabled={
                  paying ||
                  verifying ||
                  !acceptTerms ||
                  (!isWaived && !acceptFee) ||
                  signature.trim().length < 2
                }
                className="flex-1 py-3.5 px-5 rounded-xl bg-[#0B5E2C] hover:bg-[#084A22] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold transition cursor-pointer shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-2"
              >
                {paying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>
                      {isWaived
                        ? 'Activating Free Access...'
                        : `Opening Cashfree Checkout (₹${BA_REGISTRATION_FEE_INR})...`}
                    </span>
                  </>
                ) : isWaived ? (
                  <>
                    <Gift className="w-4 h-4" />
                    <span>Accept Terms &amp; Activate Free Access</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Accept Terms &amp; Pay ₹{BA_REGISTRATION_FEE_INR} via Cashfree</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-[#5E6D62] text-center flex items-center justify-center gap-1.5">
              <Lock className="w-3 h-3 text-[#0B5E2C]" />
              <span>
                {isWaived
                  ? 'Free Access granted by Admin Fee Waiver · Immediate access once Terms are accepted'
                  : 'Secured by Cashfree Production Payment Gateway · Redirects back automatically upon completion'}
              </span>
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
