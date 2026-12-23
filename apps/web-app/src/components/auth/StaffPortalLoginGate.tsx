'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { PHONE_BOX_MAX, tenDigits } from '@/lib/phone';
import { auth, db } from '@/lib/firebase';
import {
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { AppUser, COL_STAFF_CREDENTIALS, UserRole } from '@/lib/models';
import { loginWithPhoneAndPassword, saveSession, signOutFullSession } from '@/lib/auth';
import { ShieldCheck, ArrowRight } from 'lucide-react';


interface StaffPortalLoginGateProps {
  role: 'RIDER' | 'WAREHOUSE' | 'MARKETING';
  title: string;
  subtitle: string;
  badgeText: string;
  accentBgClass?: string;
  children: (user: AppUser, handleLogout: () => Promise<void>) => React.ReactNode;
}

function extractPhoneFromFirebaseUser(fbUser: any): string {
  const fromPhone = String(fbUser?.phoneNumber || '').replace(/\D/g, '').slice(-10);
  if (/^[6-9]\d{9}$/.test(fromPhone)) return fromPhone;
  const email = String(fbUser?.email || '');
  if (email.endsWith('@staff.gddairy.in')) {
    const prefix = email.split('@')[0].replace(/\D/g, '').slice(-10);
    if (/^[6-9]\d{9}$/.test(prefix)) return prefix;
  }
  return '';
}

export default function StaffPortalLoginGate({
  role,
  title,
  subtitle,
  badgeText,
  accentBgClass = 'bg-[#0B5E2C] hover:bg-[#084A22]',
  children,
}: StaffPortalLoginGateProps) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const verifyStaffRecord = async (phone10: string, fbUser: any): Promise<AppUser | null> => {
    const cleanPhone = phone10.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return null;

    const email = String(fbUser?.email || '');
    const phoneNumber = String(fbUser?.phoneNumber || '');
    let snap;
    if (email.endsWith('@staff.gddairy.in')) {
      snap = await getDocs(
        query(collection(db, COL_STAFF_CREDENTIALS), where('authEmail', '==', email))
      );
    } else if (phoneNumber) {
      snap = await getDocs(
        query(collection(db, COL_STAFF_CREDENTIALS), where('e164Phone', '==', phoneNumber))
      );
    } else {
      snap = await getDocs(
        query(collection(db, COL_STAFF_CREDENTIALS), where('authUid', '==', fbUser.uid))
      );
    }
    const matchDoc = snap.docs.find((d) => {
      const data = d.data();
      return data.role === role && data.status !== 'SUSPENDED' && data.isActive !== false;
    });

    if (!matchDoc) return null;
    const data = matchDoc.data();
    return {
      id: matchDoc.id,
      name: data.name,
      phone: data.phone,
      email: data.email || `${cleanPhone}@staff.gddairy.in`,
      role: data.role as UserRole,
      walletBalance: 0,
      meta: {
        referralCode: data.referralCode,
        upiId: data.upiId,
        facility: data.facilityOrRoute,
        salaryOrRate: data.salaryOrRate,
        authUid: fbUser.uid,
      },
    };
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const cleanPhone = extractPhoneFromFirebaseUser(fbUser);
        if (!cleanPhone) {
          setUser(null);
          setLoading(false);
          return;
        }
        const verified = await verifyStaffRecord(cleanPhone, fbUser);
        if (verified) {
          saveSession(verified);
          setUser(verified);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.warn('Staff auth check error:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, [role]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setAuthError('Please enter a valid 10-digit registered mobile number.');
      return;
    }
    if (!password || password.trim().length < 6) {
      setAuthError('Please enter your assigned password (minimum 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await loginWithPhoneAndPassword(cleanPhone, password.trim(), role);
      saveSession(loggedIn);
      setUser(loggedIn);
    } catch (err: any) {
      const code = err?.code || '';
      setAuthError(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found'
          ? 'Mobile number or password is wrong, or no login has been created for this number yet. Ask Admin to check your account.'
          : code === 'auth/user-disabled'
          ? 'This login has been disabled. Contact Admin.'
          : code === 'auth/too-many-requests'
          ? 'Too many attempts. Wait a few minutes and try again.'
          : code === 'auth/network-request-failed'
          ? 'No internet connection. Check your network and try again.'
          : err?.message || 'Sign-in failed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await signOutFullSession();
    setUser(null);
    setPassword('');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9EE]">
        <div className="w-8 h-8 rounded-full border-4 border-[#0B5E2C] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (user) {
    return <>{children(user, handleLogout)}</>;
  }

  return (
    <div className="min-h-screen bg-[#FBF9EE] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#DDD7C0] space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF5EB] text-[#0B5E2C] text-[10px] font-black uppercase tracking-wider border border-[#C6DFBF]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{badgeText}</span>
          </div>
          <h1 className="text-2xl font-black text-[#0C2B1C] tracking-tight">{title}</h1>
          <p className="text-xs text-[#5E6D62]">{subtitle}</p>
        </div>

        {authError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
            {authError}
          </div>
        )}

        <form onSubmit={handlePasswordLogin} className="space-y-4 text-xs">
            <div>
              <label htmlFor="staff-phone" className="block font-bold text-[#5E6D62] mb-1">Registered Mobile Number *</label>
              <div className="flex items-center">
                <span className="px-3 py-2.5 bg-[#F4F1E4] border border-r-0 border-[#DDD7C0] rounded-l-xl font-bold text-[#5E6D62]">
                  +91
                </span>
                <input
                  id="staff-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="username"
                  required
                  maxLength={PHONE_BOX_MAX}
                  placeholder="98XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(tenDigits(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#F9F8F2] border border-[#DDD7C0] rounded-r-xl font-bold text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-password" className="block font-bold text-[#5E6D62] mb-1">Password *</label>
              <input
                id="staff-password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Password given by Admin"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl font-mono text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
              />
            </div>

            <button
              disabled={submitting}
              type="submit"
              className={`w-full py-3 rounded-xl ${accentBgClass} text-white text-xs font-bold transition cursor-pointer border-none shadow-md flex items-center justify-center gap-2`}
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-center text-[11px] text-[#5E6D62]">Forgot your password? Ask Admin to reset it.</p>
          </form>

        <div className="pt-3 border-t border-[#F0EBD8] flex items-center justify-between text-xs font-semibold px-1">
          <Link href="/app" prefetch={false} className="inline-block py-2 text-[#5E6D62] hover:text-[#0B5E2C]">
            ← Customer App
          </Link>
          <Link href="/invest" prefetch={false} className="inline-block py-2 text-[#0B5E2C] hover:underline">
            Investor &amp; Projects ↗
          </Link>
        </div>
      </div>
    </div>
  );
}
