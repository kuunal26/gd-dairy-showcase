'use client';

import { X } from 'lucide-react';
import ChangePasswordButton from '@/components/auth/ChangePassword';
import React, { useState } from 'react';
import { RiderProfile } from '@/lib/models';

interface RiderProfileViewProps {
  profile: RiderProfile;
  onOpenTerms: () => void;
  onOpenOnboarding: () => void;
  onLogout?: () => void;
}

export default function RiderProfileView({
  profile,
  onOpenTerms,
  onOpenOnboarding,
  onLogout,
}: RiderProfileViewProps) {
  const [copiedReferral, setCopiedReferral] = useState(false);
  const [showReferModal, setShowReferModal] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const [showKycModal, setShowKycModal] = useState(false);

  const referralCode = `GD-SAT-${profile.id.replace('rider_', '').toUpperCase()}-8821`;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(referralCode);
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-6 text-[#0C2B1C]">
      {/* ─── TOP DRIVER ID CARD (FIGMA SCREEN 16) ─── */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EAF5E1] flex items-center justify-center text-xl font-semibold text-[#137A3B] shrink-0">{(profile.name || 'R').charAt(0).toUpperCase()}</div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900 truncate">{profile.name}</h2>
              <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
                {profile.status === 'ACTIVE' ? 'Active' : profile.status}
              </span>
            </div>

            <p className="text-sm text-slate-600 mt-0.5">+91 {profile.phone}</p>
          </div>
        </div>

        {/* Route specs row */}
        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
          {profile.area && (
            <div>
              <span className="text-[11px] text-slate-400 block">Delivery area</span>
              <span className="font-semibold text-slate-800 block mt-0.5">{profile.area}</span>
            </div>
          )}

          <div>
            <span className="text-[11px] text-slate-400 block">Morning Shift</span>
            <span className="font-semibold text-emerald-700 block mt-0.5">06:00 AM – 09:00 AM</span>
                      </div>
        </div>
      </div>

      {/* ─── REFER A PARTNER ─── */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
        <div>
          <h3 className="text-sm font-semibold">Refer a delivery partner · earn ₹250</h3>
          <p className="text-xs text-slate-500 mt-1">
            Paid to your wallet when they complete 50 morning drops.
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
          <span className="font-mono text-sm">{referralCode}</span>
          <button type="button" onClick={handleCopyCode} className="h-9 px-3 rounded-lg bg-[#137A3B] text-white text-xs font-medium">
            {copiedReferral ? 'Copied' : 'Copy code'}
          </button>
        </div>
        <button type="button" onClick={() => setShowReferModal(true)} className="text-xs font-medium text-[#137A3B]">
          How it works →
        </button>
      </div>

      {/* ─── MENU ITEMS LIST (FIGMA SCREEN 16) ─── */}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden text-xs">
        {/* 1. KYC Documents */}
        <div
          onClick={() => setShowKycModal(true)}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">Personal Documents & KYC</span>
              <span className="text-[11px] text-slate-500">Aadhaar, PAN, and Driving License verification</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Approved ✓
            </span>
            <span className="text-sm">›</span>
          </div>
        </div>

        {/* 2. Vehicle Information */}
        <div
          onClick={() => alert(`Vehicle Details:\nRegistration: ${profile.kyc?.vehicleNo || 'Not Registered'}\nInsurance: ${profile.kyc?.vehicleInsuranceNo || 'Not Uploaded'}`)}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">Vehicle & Chiller Box Info</span>
              <span className="text-[11px] text-slate-500">{profile.kyc?.vehicleType || 'Two-Wheeler'} • {profile.kyc?.vehicleNo || 'Not Registered'}</span>
            </div>
          </div>
          <span className="text-slate-400 text-sm">›</span>
        </div>

        {/* 3. Bank Account Details */}
        <div
          onClick={() => setShowBankModal(true)}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">Bank Account Details</span>
              <span className="text-[11px] text-slate-500">{profile.kyc?.bankBranch || 'Bank'} • {profile.kyc?.bankAccountNo || 'Not linked'}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
              {profile.kyc?.verificationStatus || 'PENDING'}
            </span>
            <span className="text-sm">›</span>
          </div>
        </div>

        {/* 4. Terms and Agreement */}
        <div
          onClick={onOpenTerms}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">Service Terms & Agreement</span>
              <span className="text-[11px] text-slate-500">₹5/L on milk rounds · ₹20 per product order</span>
            </div>
          </div>
          <span className="text-slate-400 text-sm">›</span>
        </div>

        {/* 5. 24x7 Support & Helpline */}
        <div
          onClick={() => alert('GD Dairy Partner Support:\n📞 Satara Hub Hotline: +91 00000 00000\n🏭 Satara Hub Warehouse Desk (Market Road)\n🕒 Shift Hours: 05:00 AM – 08:00 AM')}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">24x7 Partner Support & Emergency</span>
              <span className="text-[11px] text-slate-500">Call Hub Manager / Operations Desk</span>
            </div>
          </div>
          <span className="text-slate-400 text-sm">›</span>
        </div>

        {/* 6. Update KYC & Documents */}
        <div
          onClick={onOpenOnboarding}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">Update KYC &amp; Documents</span>
              <span className="text-[11px] text-slate-500">Review registration &amp; vehicle verification</span>
            </div>
          </div>
          <span className="text-slate-400 text-sm">›</span>
        </div>

        {onLogout && (
          <div className="p-4 space-y-2">
            <ChangePasswordButton />
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 cursor-pointer"
            >
              Sign Out of Rider Portal
            </button>
          </div>
        )}
      </div>

      {/* ─── REFERRAL MODAL (FIGMA SCREEN 17) ─── */}
      {showReferModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 animate-scaleUp text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Refer & Earn ₹250</h3>
              <button
                type="button"
                onClick={() => setShowReferModal(false)}
                className="text-slate-400 hover:text-slate-600 text-base"
              ><X className="w-4 h-4" aria-hidden="true" />
                </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#137A3B] text-white flex items-center justify-center font-bold text-xs shrink-0">1</span>
                <div>
                  <span className="font-bold text-slate-800">Invite Delivery Partners</span>
                  <p className="text-slate-500 mt-0.5">Share your referral link or code with two-wheeler owners in Satara.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#137A3B] text-white flex items-center justify-center font-bold text-xs shrink-0">2</span>
                <div>
                  <span className="font-bold text-slate-800">Friend Joins GD Fleet</span>
                  <p className="text-slate-500 mt-0.5">Your friend completes document verification and gets an assigned morning route.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#137A3B] text-white flex items-center justify-center font-bold text-xs shrink-0">3</span>
                <div>
                  <span className="font-bold text-slate-800">Earn ₹250 Bonus</span>
                  <p className="text-slate-500 mt-0.5">As soon as they complete their first 50 doorstep pouch deliveries, ₹250 is credited directly to your bank payout ledger.</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                handleCopyCode();
                setShowReferModal(false);
              }}
              className="w-full py-3 rounded-2xl bg-[#137A3B] text-white font-semibold text-xs"
            >
              Copy Referral Code ({referralCode})
            </button>
          </div>
        </div>
      )}

      {/* ─── BANK DETAILS MODAL (FIGMA SCREEN 19) ─── */}
      {showBankModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 animate-scaleUp text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Verified Bank Account</h3>
              <button
                type="button"
                onClick={() => setShowBankModal(false)}
                className="text-slate-400 hover:text-slate-600 text-base"
              ><X className="w-4 h-4" aria-hidden="true" />
                </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#0C2B1C] text-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-400">
                  State Bank of India
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Verified ✓
                </span>
              </div>

              <div>
                <span className="text-[10px] text-white/60 block">Account Number</span>
                <span className="font-mono text-base font-semibold">{profile.kyc?.bankAccountNo || '•••• •••• 5892'}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div>
                  <span className="text-white/60 block">IFSC Code</span>
                  <span className="font-mono font-bold text-white">{profile.kyc?.bankIfsc || 'SBIN0000450'}</span>
                </div>
                <div>
                  <span className="text-white/60 block">Account Holder</span>
                  <span className="font-bold text-white truncate block">{profile.kyc?.bankHolderName || profile.name}</span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Your pay (₹5 per litre and ₹20 per product order) is sent to this account every 15 days.
            </p>

            <button
              type="button"
              onClick={() => setShowBankModal(false)}
              className="w-full py-3 rounded-2xl bg-slate-900 text-white font-semibold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ─── KYC DETAILS MODAL ─── */}
      {showKycModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 animate-scaleUp text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">KYC Verification Checklist</h3>
              <button
                type="button"
                onClick={() => setShowKycModal(false)}
                className="text-slate-400 hover:text-slate-600 text-base"
              ><X className="w-4 h-4" aria-hidden="true" />
                </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">Aadhaar Card</span>
                  <span className="text-[11px] text-slate-500 block font-mono">{profile.kyc?.aadhaarNumber || 'Not Provided'}</span>
                </div>
                <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                  {profile.kyc?.aadhaarNumber ? profile.kyc?.verificationStatus || 'PENDING' : 'NOT ADDED'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">PAN Card</span>
                  <span className="text-[11px] text-slate-500 block font-mono">{profile.kyc?.panNumber || 'Not Provided'}</span>
                </div>
                <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                  {profile.kyc?.panNumber ? profile.kyc?.verificationStatus || 'PENDING' : 'NOT ADDED'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">Vehicle Registration</span>
                  <span className="text-[11px] text-slate-500 block font-mono">{profile.kyc?.vehicleNo || 'Not Provided'}</span>
                </div>
                <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                  {profile.kyc?.vehicleNo ? profile.kyc?.verificationStatus || 'PENDING' : 'NOT ADDED'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowKycModal(false)}
              className="w-full py-3 rounded-2xl bg-[#137A3B] text-white font-semibold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
