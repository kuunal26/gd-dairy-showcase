'use client';

// Admin view/reset of a staff password. The password is set by the server (it makes the login first when there is
// none, and an older login that was made before passwords were saved is taken over the same way), and it is kept in the
// admin-only staff_secrets table so it can be shown here again.
import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { StaffAccount } from '@/lib/models';
import { getStaffSavedPassword, setStaffPassword } from '@/lib/staff';

export default function SetStaffPasswordButton({ staff }: { staff: StaffAccount }) {
  const [open, setOpen] = useState(false);
  const [pass, setPass] = useState('');
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const [show, setShow] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const phone = String(staff.phone || '').replace(/\D/g, '').slice(-10);

  useEffect(() => {
    if (open) getStaffSavedPassword(staff.id).then(setSaved);
  }, [open, staff.id]);

  const close = () => {
    setOpen(false);
    setPass('');
    setResult(null);
    setShow(false);
    setSaved(undefined);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = pass.trim();
    if (next.length < 6) {
      setResult({ ok: false, text: 'Password must be at least 6 characters.' });
      return;
    }
    setSaving(true);
    setResult(null);
    const res = await setStaffPassword(staff.id, next);
    setSaving(false);
    if (res.ok) {
      setSaved(next);
      setPass('');
      setResult({ ok: true, text: `Password changed. ${staff.name} can sign in with: ${next}` });
    } else {
      setResult({ ok: false, text: `Could not set the password. ${res.problem || 'Check your internet connection and try again.'}` });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[11px] font-medium text-[#137A3B] hover:underline cursor-pointer inline-flex items-center gap-1"
      >
        <KeyRound className="w-3 h-3" aria-hidden="true" /> Password
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Staff password">
          <form onSubmit={submit} className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4 text-[#0C2B1C] text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">Password</h3>
                <p className="text-xs text-slate-500">{staff.name} · +91 {phone}</p>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <span className="text-xs text-slate-500">Current password</span>
              {saved === undefined ? (
                <span className="text-xs text-slate-400">Loading…</span>
              ) : saved ? (
                <span className="flex items-center gap-2">
                  <span className="font-mono text-sm">{show ? saved : '••••••••'}</span>
                  <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="text-slate-500">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </span>
              ) : (
                <span className="text-xs text-slate-500">Not saved yet</span>
              )}
            </div>

            <label className="block text-xs text-slate-600">
              New password (min 6 characters)
              <input
                type="text"
                autoComplete="off"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#137A3B]/30"
              />
            </label>

            {result && (
              <p role="status" className={`text-xs rounded-xl p-3 ${result.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-800'}`}>
                {result.text}
              </p>
            )}

            <button type="submit" disabled={saving} className="w-full h-11 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white font-semibold disabled:opacity-60">
              {saving ? 'Saving…' : 'Save new password'}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
