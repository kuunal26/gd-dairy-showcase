'use client';

import { useState } from 'react';
import { callOps } from '../../lib/ops';

/** Makes draft invoices in Zoho Books: delivered shop orders, and each finished month of milk plans. */
export default function InvoicesAdminView() {
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<string[]>([]);

  async function run() {
    setBusy(true);
    setLines([]);
    const res = await callOps('SYNC_ZOHO_INVOICES');
    setBusy(false);
    if (!res.success) return setLines([res.error || 'Something went wrong.']);
    if (!res.configured) return setLines([`Zoho Books is not set up yet. Missing on the server: ${res.missing.join(', ')}`]);
    setLines([
      `${res.created} draft invoice(s) created. ${res.remaining} still waiting${res.remaining ? ' (press again)' : ''}.`,
      ...res.problems,
    ]);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 max-w-xl space-y-3">
      <p className="text-sm text-slate-600">
        Creates drafts in Zoho Books for delivered orders, and for milk plans once a month has ended. Nothing is sent to
        customers: check each draft in Zoho before approving it.
      </p>
      <button type="button" onClick={run} disabled={busy} className="rounded-xl bg-[#137A3B] text-white text-sm font-bold px-4 py-2 disabled:opacity-60">
        {busy ? 'Working…' : 'Create draft invoices'}
      </button>
      {lines.map((line) => (
        <p key={line} className="text-sm text-slate-800" role="status">{line}</p>
      ))}
    </div>
  );
}
