'use client';

// Log in or sign up with a mobile number and a code. Name, address and map pin are asked at checkout.
import React, { useEffect, useRef, useState } from 'react';
import { signInWithCustomToken } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { sendFast2SmsOtp, verifyFast2SmsOtp } from '@/lib/sms';
import { botCheckOn } from '@/lib/appCheck';
import { COL_REFERRAL_CODES } from '@/lib/staff';
import { callOps } from '@/lib/ops';
import { tr } from '@/lib/i18n';
import { PHONE_BOX_MAX, tenDigits } from '@/lib/phone';
import { Icon } from './ui';
import { useDismiss } from './portal';

const REF_KEY = 'gddairy_pending_referral';

/** Keeps a Business Associate's code from a shared link (?ref=CODE) until the visitor signs up. */
export function rememberReferral() {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('ref') || params.get('referral');
    if (code) sessionStorage.setItem(REF_KEY, code.trim().toUpperCase().slice(0, 32));
  } catch {}
}

const savedReferral = () => {
  try {
    return sessionStorage.getItem(REF_KEY) || '';
  } catch {
    return '';
  }
};

export function SignInSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [code, setCode] = useState<string[]>(Array(6).fill(''));
  const [referral, setReferral] = useState(savedReferral);
  const [showReferral, setShowReferral] = useState(() => !!savedReferral());
  const [associate, setAssociate] = useState<string | null>(null); // null: not checked, '': unknown code
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  useDismiss(onClose);

  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  useEffect(() => {
    const value = referral.trim().toUpperCase();
    if (value.length < 3) return setAssociate(null);
    let live = true;
    getDoc(doc(db, COL_REFERRAL_CODES, value))
      .then((snap) => {
        if (live) setAssociate(snap.exists() && snap.data()?.active !== false ? snap.data()?.affiliateName || 'Business Associate' : '');
      })
      .catch(() => live && setAssociate(''));
    return () => {
      live = false;
    };
  }, [referral]);

  const send = async () => {
    if (busy) return;
    setError('');
    if (!/^[6-9]\d{9}$/.test(phone)) return setError(tr('Enter a valid 10-digit mobile number.'));
    setBusy(true);
    const res = await sendFast2SmsOtp(phone).catch(() => null);
    setBusy(false);
    if (!res?.success) return setError(tr(res?.message || 'Could not send the code. Check your internet and try again.'));
    setCode(Array(6).fill(''));
    setStep('code');
    setWait(30);
    setTimeout(() => boxes.current[0]?.focus(), 60);
  };

  const verify = async () => {
    if (busy) return;
    const digits = code.join('');
    if (digits.length !== 6) return setError(tr('Enter the 6-digit code.'));
    setBusy(true);
    setError('');
    try {
      const res = await verifyFast2SmsOtp(phone, digits);
      if (!res.verified || !res.firebaseCustomToken) throw new Error(res.message || 'That code is wrong or has expired.');
      await signInWithCustomToken(auth, res.firebaseCustomToken);
      if (referral.trim() && associate) callOps('RECORD_REFERRAL', { code: referral.trim().toUpperCase() });
      try {
        sessionStorage.removeItem(REF_KEY);
      } catch {}
      onDone();
    } catch (err: any) {
      setError(tr(err?.message || 'Could not sign in. Please try again.'));
      setBusy(false);
    }
  };

  const type = (index: number, value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length > 1) {
      setCode(Array.from({ length: 6 }, (_, i) => digits[i] || ''));
      boxes.current[Math.min(digits.length, 6) - 1]?.focus();
      return;
    }
    setCode((old) => old.map((d, i) => (i === index ? digits : d)));
    if (digits && index < 5) boxes.current[index + 1]?.focus();
  };

  const field = 'h-12 w-full rounded-2xl border border-[#d5ddcc] bg-white px-4 text-[16px] text-[#0C2B1C] outline-none focus:border-[#137A3B]';

  return (
    <div className="gd-overlay" role="dialog" aria-modal="true" aria-label={tr('Log in or sign up')}>
      <div className="fixed inset-0" onClick={onClose} />
      <form
        className="gd-sheet"
        onSubmit={(e) => {
          e.preventDefault();
          step === 'phone' ? send() : verify();
        }}
      >
        <button type="button" onClick={onClose} className="gd-close" aria-label={tr('Close')}>
          <Icon name="x" size={18} color="#4D6558" />
        </button>

        <div className="pr-12">
          <h2 className="text-[22px] font-extrabold text-[#0C2B1C]">{step === 'phone' ? tr('Log in or sign up') : tr('Enter the code')}</h2>
          <p className="text-[13px] text-[#55705F]">
            {step === 'phone' ? tr('We will send a 6-digit code to your mobile.') : tr('Sent to +91 {phone}', { phone })}
          </p>
        </div>

        {step === 'phone' ? (
          <>
            <label className="flex items-center gap-2">
              <span className="text-[15px] font-bold text-[#0C2B1C]">+91</span>
              <input
                className={field}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                autoFocus
                maxLength={PHONE_BOX_MAX}
                value={phone}
                onChange={(e) => setPhone(tenDigits(e.target.value))}
                placeholder={tr('10-digit mobile number')}
                aria-label={tr('Mobile number')}
              />
            </label>
            {showReferral ? (
              <label className="text-xs font-semibold text-[#55705F]">
                {tr('Referral code')}
                <input className={`${field} mt-1 uppercase`} value={referral} maxLength={32} onChange={(e) => setReferral(e.target.value.toUpperCase())} />
                {associate === '' && <span className="text-red-700">{tr('This code was not found.')}</span>}
                {associate ? <span className="text-[#176B49]">{tr('Referred by {name}', { name: associate })}</span> : null}
              </label>
            ) : (
              <button type="button" className="self-start border-none bg-transparent p-0 text-[13px] font-bold text-[#137A3B] underline" onClick={() => setShowReferral(true)}>
                {tr('Have a referral code?')}
              </button>
            )}
          </>
        ) : (
          <>
            <div className="flex justify-between gap-2">
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    boxes.current[index] = el;
                  }}
                  // The first box takes the whole code (SMS autofill or paste).
                  maxLength={index === 0 ? 6 : 1}
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  aria-label={tr('Code digit {n}', { n: index + 1 })}
                  inputMode="numeric"
                  value={digit}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => type(index, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !digit && index > 0) boxes.current[index - 1]?.focus();
                  }}
                  className="h-12 w-11 min-w-0 rounded-xl border border-[#d5ddcc] bg-white text-center text-xl font-bold text-[#0C2B1C] outline-none focus:border-[#137A3B]"
                />
              ))}
            </div>
            <div className="flex justify-between text-[13px]">
              <button type="button" className="border-none bg-transparent p-0 font-bold text-[#137A3B]" onClick={() => setStep('phone')}>
                {tr('Change number')}
              </button>
              {wait > 0 ? (
                <span className="text-[#55705F]">{tr('Resend in {seconds}s', { seconds: wait })}</span>
              ) : (
                <button type="button" className="border-none bg-transparent p-0 font-bold text-[#137A3B]" onClick={send}>
                  {tr('Resend code')}
                </button>
              )}
            </div>
          </>
        )}

        {error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-red-700">{error}</p>}

        <button type="submit" disabled={busy} className="gd-btn gd-btn--primary gd-btn--block">
          {busy ? tr('Please wait…') : step === 'phone' ? tr('Get code') : tr('Verify and continue')}
        </button>

        <p className="text-center text-[11.5px] text-[#55705F]">
          {tr('By continuing you accept our')}{' '}
          <a href="/terms" target="_blank" rel="noreferrer" className="font-bold text-[#137A3B] underline">
            {tr('Terms')}
          </a>{' '}
          {tr('and')}{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" className="font-bold text-[#137A3B] underline">
            {tr('Privacy Policy')}
          </a>
          .
        </p>
        {botCheckOn && (
          <p className="text-center text-[10.5px] text-[#55705F]">
            {tr('Protected by reCAPTCHA. Google’s')}{' '}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="underline">{tr('Privacy Policy')}</a>{' '}
            {tr('and')}{' '}
            <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="underline">{tr('Terms')}</a>{' '}
            {tr('apply.')}
          </p>
        )}
      </form>
    </div>
  );
}
