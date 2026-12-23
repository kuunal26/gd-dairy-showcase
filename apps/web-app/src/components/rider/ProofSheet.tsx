'use client';

// Photo proof (and a reason when something went wrong) for a doorstep stop.
import React, { useState } from 'react';
import { shrinkPhoto } from '@/lib/photo';

export interface ProofResult {
  photo: string;
  fault: 'CUSTOMER' | 'DAIRY';
  reason: string;
}

export default function ProofSheet({
  title,
  failing,
  onClose,
  onSubmit,
}: {
  title: string;
  failing: boolean;
  onClose: () => void;
  onSubmit: (proof: ProofResult) => Promise<string>; // resolves to an error message, or ''
}) {
  const [photo, setPhoto] = useState('');
  const [fault, setFault] = useState<'CUSTOMER' | 'DAIRY'>('CUSTOMER');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!photo) return setError('Take a photo at the door.');
    if (failing && reason.trim().length < 3) return setError('Write what happened.');
    setBusy(true);
    setError('');
    const problem = await onSubmit({ photo, fault, reason: reason.trim() });
    setBusy(false);
    if (problem) setError(problem);
    else onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-5 space-y-3 text-[#0C2B1C] max-h-[90dvh] overflow-y-auto">
        <h3 className="text-base font-semibold">{title}</h3>
        <label className="block rounded-xl border border-dashed border-slate-300 p-3 text-center text-sm font-medium cursor-pointer">
          {photo ? <img src={photo} alt="Doorstep" className="max-h-48 mx-auto rounded-lg" /> : 'Take doorstep photo'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                setPhoto(await shrinkPhoto(file));
                setError('');
              } catch (err: any) {
                setError(err.message);
              }
            }}
          />
        </label>
        {failing && (
          <>
            <div className="grid gap-2 text-sm">
              <label className="flex gap-2 items-start">
                <input type="radio" checked={fault === 'CUSTOMER'} onChange={() => setFault('CUSTOMER')} className="mt-1" />
                <span>Customer side (locked gate, not available). <b>Customer is charged.</b></span>
              </label>
              <label className="flex gap-2 items-start">
                <input type="radio" checked={fault === 'DAIRY'} onChange={() => setFault('DAIRY')} className="mt-1" />
                <span>Our side (damaged, spoiled, could not reach). <b>Not charged.</b></span>
              </label>
            </div>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="What happened?"
              aria-label="Reason"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </>
        )}
        {error && <p role="alert" className="text-xs text-red-700 bg-red-50 rounded-xl p-2.5">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onClose} className="h-11 rounded-xl bg-slate-100 text-sm font-medium">Back</button>
          <button type="button" disabled={busy} onClick={submit} className="h-11 rounded-xl bg-[#137A3B] text-white text-sm font-semibold disabled:opacity-60">
            {busy ? 'Saving…' : failing ? 'Report not delivered' : 'Mark delivered'}
          </button>
        </div>
      </div>
    </div>
  );
}
