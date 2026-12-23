'use client';

// Lets a signed-in staff member change their own password (Firebase email/password, free plan).
import React, { useState } from 'react';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { KeyRound, X } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { collection, getDocs, limit, query, updateDoc, where } from 'firebase/firestore';
import { COL_STAFF_SECRETS } from '@/lib/staff';

export default function ChangePasswordButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const close = () => {
    setOpen(false);
    setCurrent('');
    setNext('');
    setConfirm('');
    setError('');
    setDone(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const user = auth.currentUser;
    if (!user?.email) return setError('You are signed out. Sign in again and retry.');
    if (next.length < 6) return setError('New password must be at least 6 characters.');
    if (next !== confirm) return setError('New passwords do not match.');
    if (next === current) return setError('New password must be different from the current one.');
    setSaving(true);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
      // Keep admin's saved copy in step (ignored if none exists).
      try {
        const snap = await getDocs(query(collection(db, COL_STAFF_SECRETS), where('authUid', '==', user.uid), limit(1)));
        if (!snap.empty) await updateDoc(snap.docs[0].ref, { password: next, updatedAt: new Date().toISOString() });
      } catch (syncErr) {
        console.warn('Saved password sync note:', syncErr);
      }
      setDone(true);
    } catch (err: any) {
      const code = err?.code || '';
      setError(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password'
          ? 'Current password is wrong.'
          : code === 'auth/too-many-requests'
          ? 'Too many attempts. Wait a few minutes and try again.'
          : err?.message || 'Could not change password.'
      );
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#137A3B]/30 focus:border-[#137A3B]';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-800 flex items-center justify-center gap-2 ${className}`}
      >
        <KeyRound className="w-4 h-4" aria-hidden="true" /> Change password
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Change password">
          <form onSubmit={submit} className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-5 space-y-3 text-[#0C2B1C]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Change password</h3>
              <button type="button" onClick={close} aria-label="Close" className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>

            {done ? (
              <>
                <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-3">
                  Password changed. Use the new password next time you sign in.
                </p>
                <button type="button" onClick={close} className="w-full h-11 rounded-xl bg-[#137A3B] text-white text-sm font-semibold">
                  Done
                </button>
              </>
            ) : (
              <>
                <label className="block text-xs text-slate-600">
                  Current password
                  <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={`${field} mt-1`} />
                </label>
                <label className="block text-xs text-slate-600">
                  New password (min 6 characters)
                  <input type="password" autoComplete="new-password" required minLength={6} value={next} onChange={(e) => setNext(e.target.value)} className={`${field} mt-1`} />
                </label>
                <label className="block text-xs text-slate-600">
                  Confirm new password
                  <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={`${field} mt-1`} />
                </label>
                {error && <p role="alert" className="text-xs text-red-700 bg-red-50 rounded-xl p-2.5">{error}</p>}
                <button type="submit" disabled={saving} className="w-full h-11 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white text-sm font-semibold disabled:opacity-60">
                  {saving ? 'Saving…' : 'Save new password'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
