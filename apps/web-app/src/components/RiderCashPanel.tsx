'use client';

// Cash on delivery: the cash each delivery partner collected at customers' doors and still has to hand over.
// The warehouse records cash received; the admin can also correct a balance. Both go through the server
// (RECEIVE_RIDER_CASH and ADJUST_RIDER_CASH): the apps only read the records (rider_cash_balance, rider_cash).
import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Banknote } from 'lucide-react';
import { db } from '@/lib/firebase';
import { callOps, newRequestId } from '@/lib/ops';

type Balance = {
  riderId: string;
  riderName?: string;
  riderPhone?: string;
  owed: number;
  lastCollectedAt?: string;
  lastDepositAt?: string;
};
type Entry = {
  id: string;
  riderId: string;
  type: 'COLLECTED' | 'DEPOSITED' | 'ADJUSTED';
  change: number;
  balanceAfter: number;
  createdAt: string;
  orderNumber?: string;
  note?: string;
  by?: string;
};

const rs = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const when = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

const TEXT = {
  EN: {
    title: 'Rider cash',
    intro: 'Cash the delivery partners collected from customers (cash on delivery). Record it here when they hand it over: their balance goes back to ₹0.',
    total: 'Cash with riders',
    none: 'No rider is holding any cash.',
    holding: 'Holding',
    settled: 'Settled',
    lastCollected: 'Last collected',
    receive: 'Receive cash',
    amount: 'Amount received (₹)',
    full: 'Full amount',
    note: 'Note (optional)',
    confirm: 'Cash received',
    cancel: 'Cancel',
    recent: 'Recent activity',
    nothing: 'Nothing recorded yet.',
    collected: 'collected',
    handedOver: 'handed over',
    corrected: 'corrected',
    order: 'order',
    by: 'received by',
    correct: 'Correct balance',
    correctHelp: 'Use + if the rider owes more, − if less (for example cash recorded wrongly). A reason is needed.',
    correctAmount: 'Change (₹, + or −)',
    reason: 'Reason',
    save: 'Save correction',
    enter: 'Enter the amount received.',
    tooMuch: 'That is more than the rider holds.',
    sure: (name: string, amount: string) => `Received ${amount} in cash from ${name}?`,
    done: (name: string, amount: string, left: string) => `${amount} received from ${name}. Now holding ${left}.`,
    fixed: (name: string, left: string) => `Balance corrected. ${name} now holds ${left}.`,
  },
  MR: {
    title: 'रायडरकडील रोख',
    intro: 'डिलिव्हरी पार्टनरनी ग्राहकांकडून घेतलेली रोख (डिलिव्हरीवर रोख). ते जमा करतील तेव्हा येथे नोंदवा: त्यांची शिल्लक ₹0 होते.',
    total: 'रायडरकडे असलेली रोख',
    none: 'कोणत्याही रायडरकडे रोख नाही.',
    holding: 'रायडरकडे',
    settled: 'हिशोब पूर्ण',
    lastCollected: 'शेवटची रोख',
    receive: 'रोख घ्या',
    amount: 'मिळालेली रक्कम (₹)',
    full: 'पूर्ण रक्कम',
    note: 'टीप (ऐच्छिक)',
    confirm: 'रोख मिळाली',
    cancel: 'रद्द करा',
    recent: 'अलीकडील नोंदी',
    nothing: 'अजून काही नोंद नाही.',
    collected: 'ग्राहकाकडून घेतले',
    handedOver: 'जमा दिले',
    corrected: 'दुरुस्ती',
    order: 'ऑर्डर',
    by: 'स्वीकारणारे',
    correct: 'शिल्लक दुरुस्त करा',
    correctHelp: 'रायडरकडे जास्त रोख असल्यास +, कमी असल्यास − वापरा. कारण लिहा.',
    correctAmount: 'बदल (₹, + किंवा −)',
    reason: 'कारण',
    save: 'दुरुस्ती सेव्ह करा',
    enter: 'मिळालेली रक्कम टाका.',
    tooMuch: 'ही रक्कम रायडरकडे असलेल्या रकमेपेक्षा जास्त आहे.',
    sure: (name: string, amount: string) => `${name} यांच्याकडून ${amount} रोख मिळाली?`,
    done: (name: string, amount: string, left: string) => `${name} यांच्याकडून ${amount} मिळाले. आता शिल्लक ${left}.`,
    fixed: (name: string, left: string) => `शिल्लक दुरुस्त केली. ${name} यांच्याकडे आता ${left}.`,
  },
} as const;

export default function RiderCashPanel({ lang = 'EN', admin = false }: { lang?: 'EN' | 'MR'; admin?: boolean }) {
  const t = TEXT[lang];
  const [balances, setBalances] = useState<Balance[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [open, setOpen] = useState<{ riderId: string; mode: 'RECEIVE' | 'CORRECT' } | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [requestId, setRequestId] = useState(newRequestId());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'rider_cash_balance'),
        (snap) => setBalances(snap.docs.map((d) => d.data() as Balance)),
        (err) => console.warn('Rider cash sync notice:', err)
      ),
    []
  );
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'rider_cash'), orderBy('createdAt', 'desc'), limit(40)),
        (snap) => setEntries(snap.docs.map((d) => d.data() as Entry)),
        (err) => console.warn('Rider cash history sync notice:', err)
      ),
    []
  );

  const holding = balances.filter((b) => Number(b.owed) > 0).sort((a, b) => b.owed - a.owed);
  const settled = balances.filter((b) => !(Number(b.owed) > 0));
  const totalOwed = holding.reduce((n, b) => n + Number(b.owed), 0);
  const nameOf = (id: string) => balances.find((b) => b.riderId === id)?.riderName || id;

  const start = (b: Balance, mode: 'RECEIVE' | 'CORRECT') => {
    setOpen({ riderId: b.riderId, mode });
    setAmount(mode === 'RECEIVE' ? String(b.owed) : '');
    setNote('');
    setError('');
    setRequestId(newRequestId());
  };
  const close = () => {
    setOpen(null);
    setError('');
  };

  const submit = async (b: Balance) => {
    if (!open || busy) return;
    const value = Number(amount);
    const name = b.riderName || b.riderId;
    if (!amount.trim() || !Number.isFinite(value) || value === 0 || (open.mode === 'RECEIVE' && value < 0)) {
      return setError(t.enter);
    }
    if (open.mode === 'RECEIVE' && value > b.owed + 0.001) return setError(t.tooMuch);
    if (open.mode === 'RECEIVE' && !window.confirm(t.sure(name, rs(value)))) return;
    setBusy(true);
    setError('');
    const res =
      open.mode === 'RECEIVE'
        ? await callOps('RECEIVE_RIDER_CASH', { riderId: b.riderId, amount: value, requestId, note: note.trim() })
        : await callOps('ADJUST_RIDER_CASH', { riderId: b.riderId, amount: value, note: note.trim() });
    setBusy(false);
    if (!res.success) return setError(res.error || 'Could not save. Try again.');
    setToast(open.mode === 'RECEIVE' ? t.done(name, rs(value), rs(res.owed ?? 0)) : t.fixed(name, rs(res.owed ?? 0)));
    setTimeout(() => setToast(''), 6000);
    close();
  };

  const row = (b: Balance, isSettled: boolean) => {
    const editing = open?.riderId === b.riderId ? open.mode : null;
    return (
      <div key={b.riderId} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{b.riderName || b.riderId}</p>
            {b.riderPhone && <p className="text-xs text-slate-500">{b.riderPhone}</p>}
            {b.lastCollectedAt && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                {t.lastCollected}: {when(b.lastCollectedAt)}
              </p>
            )}
          </div>
          <div className="text-right shrink-0">
            {isSettled ? (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">✓ {t.settled}</span>
            ) : (
              <>
                <p className="text-[11px] text-slate-500">{t.holding}</p>
                <p className="text-lg font-semibold text-amber-700 tabular-nums">{rs(b.owed)}</p>
              </>
            )}
          </div>
        </div>

        {!editing && (
          <div className="flex flex-wrap items-center gap-3">
            {!isSettled && (
              <button
                type="button"
                onClick={() => start(b, 'RECEIVE')}
                className="h-10 px-4 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] text-white text-sm font-medium"
              >
                {t.receive}
              </button>
            )}
            {admin && (
              <button type="button" onClick={() => start(b, 'CORRECT')} className="text-xs text-slate-500 underline">
                {t.correct}
              </button>
            )}
          </div>
        )}

        {editing && (
          <div className="space-y-2.5 rounded-xl bg-slate-50 p-3">
            {editing === 'CORRECT' && <p className="text-[11px] text-slate-500">{t.correctHelp}</p>}
            <label className="block text-xs font-medium text-slate-600">
              {editing === 'RECEIVE' ? t.amount : t.correctAmount}
              <div className="flex gap-2 mt-1">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1 min-w-0 h-11 rounded-xl border border-slate-300 bg-white px-3 text-base tabular-nums"
                />
                {editing === 'RECEIVE' && (
                  <button type="button" onClick={() => setAmount(String(b.owed))} className="h-11 px-3 rounded-xl border border-slate-300 bg-white text-xs">
                    {t.full}
                  </button>
                )}
              </div>
            </label>
            <label className="block text-xs font-medium text-slate-600">
              {editing === 'RECEIVE' ? t.note : t.reason}
              <input
                type="text"
                value={note}
                maxLength={120}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm"
              />
            </label>
            {error && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={close} className="h-11 rounded-xl bg-white border border-slate-300 text-sm">
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => submit(b)}
                className="h-11 rounded-xl bg-[#137A3B] hover:bg-[#0F6230] disabled:opacity-60 text-white text-sm font-medium"
              >
                {editing === 'RECEIVE' ? t.confirm : t.save}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 text-[#0C2B1C]">
      <div>
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Banknote className="w-5 h-5 text-[#137A3B]" aria-hidden="true" /> {t.title}
        </h2>
        <p className="text-xs text-slate-500 mt-1">{t.intro}</p>
      </div>

      <div className="rounded-2xl bg-[#0C2B1C] text-white p-4">
        <p className="text-[11px] text-white/60">{t.total}</p>
        <p className="text-3xl font-semibold tabular-nums mt-0.5">{rs(totalOwed)}</p>
      </div>

      {toast && (
        <div role="status" className="px-3.5 py-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-medium">
          {toast}
        </div>
      )}

      {!holding.length && !settled.length && <p className="text-sm text-slate-500">{t.none}</p>}
      {holding.map((b) => row(b, false))}
      {holding.length === 0 && settled.length > 0 && <p className="text-sm text-slate-500">{t.none}</p>}
      {settled.map((b) => row(b, true))}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <h3 className="font-semibold text-sm">{t.recent}</h3>
        {!entries.length && <p className="text-xs text-slate-500">{t.nothing}</p>}
        {entries.map((e) => (
          <div key={e.id} className="flex items-start justify-between gap-3 text-sm border-b border-slate-100 pb-2 last:border-0">
            <span className="min-w-0">
              <span className="block truncate">
                {nameOf(e.riderId)} · {e.type === 'COLLECTED' ? t.collected : e.type === 'DEPOSITED' ? t.handedOver : t.corrected}
                {e.orderNumber ? ` · ${t.order} #${e.orderNumber}` : ''}
              </span>
              <small className="block text-slate-500">
                {when(e.createdAt)}
                {e.type === 'DEPOSITED' && e.by ? ` · ${t.by} ${e.by}` : ''}
                {e.note ? ` · ${e.note}` : ''}
              </small>
            </span>
            <b className={`tabular-nums shrink-0 ${e.change > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {e.change > 0 ? '+' : '−'}
              {rs(Math.abs(e.change))}
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
