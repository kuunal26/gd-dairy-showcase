'use client';

import { useCallback, useEffect, useState } from 'react';
import { callOps } from '../../lib/ops';
import WhatsAppAlertsCard from './WhatsAppAlertsCard';
import { parseCsv, parseVcf, readTextFile, toIndianMobile } from '../../lib/contactImport';

const RATE = 0.86; // rough rupees per marketing message; Meta's current rate card decides

const box = 'bg-white border border-slate-200 rounded-2xl p-5 space-y-3';
const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
const btn = 'rounded-xl bg-[#137A3B] text-white text-sm font-bold px-4 py-2 disabled:opacity-50';
const ghost = 'rounded-xl border border-slate-300 text-sm font-bold px-3 py-1.5 disabled:opacity-50';

/** WhatsApp offers: consented contacts, campaigns on approved templates, and sending. */
export default function WhatsAppAdminView() {
  const [status, setStatus] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [numbers, setNumbers] = useState('');
  const [source, setSource] = useState('');
  const [tag, setTag] = useState('');
  const [consent, setConsent] = useState(false);
  const [stopPhone, setStopPhone] = useState('');
  const [c, setC] = useState({ name: '', template: '', language: 'mr', params: '', imageUrl: '', tag: '', repeat: 'once', date: '' });
  const [testPhone, setTestPhone] = useState('');

  const load = useCallback(async () => {
    const res = await callOps('WA_STATUS');
    if (res.success) setStatus(res);
    else setMessage(res.error || 'Could not load.');
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (action: string, body: Record<string, unknown>, done: (r: any) => string) => {
    setBusy(true);
    setMessage('');
    const res = await callOps(action, body);
    setBusy(false);
    setMessage(res.success ? done(res) : res.error || 'Something went wrong.');
    load();
    return res;
  };

  const parsed = () => numbers.split('\n').map((line) => {
    const [a, b] = line.split(',').map((x) => (x || '').trim());
    const phone = toIndianMobile(b || a);
    return { phone, name: b ? a : '' };
  }).filter((x) => x.phone);

  async function readFile(file?: File) {
    if (!file) return;
    const textIn = await readTextFile(file);
    const found = /\.vcf$/i.test(file.name) ? parseVcf(textIn) : parseCsv(textIn);
    setNumbers(found.map((x: any) => `${(x.name || '').replace(/,/g, ' ')}, ${x.phone}`).join('\n'));
  }

  async function addAll() {
    const list = parsed();
    setBusy(true);
    let added = 0;
    let already = 0;
    for (let i = 0; i < list.length; i += 200) {
      const res = await callOps('WA_ADD_CONTACTS', { contacts: list.slice(i, i + 200), source, tag, consent });
      if (!res.success) { setMessage(res.error || 'Stopped.'); break; }
      added += res.added;
      already += res.already;
      setMessage(`Added ${added}; already on the list ${already}.`);
    }
    setBusy(false);
    setNumbers('');
    setConsent(false);
    load();
  }

  const campaignBody = () => ({ ...c, params: c.params.split('\n').map((p) => p.trim()).filter(Boolean) });

  async function send(id: string) {
    setBusy(true);
    let sent = 0;
    let failed = 0;
    // Keeps going while this screen is open; the daily timer carries on what is left.
    for (let round = 0; round < 100; round++) {
      const res = await callOps('WA_SEND', { id });
      if (!res.success) { setMessage(res.error || 'Stopped.'); break; }
      sent += res.sent;
      failed += res.failed;
      setMessage(`Sent ${sent}, failed ${failed}. ${res.finished ? 'Finished.' : res.reason}`);
      if (res.finished || !res.reason.startsWith('More to send')) break;
    }
    setBusy(false);
    load();
  }

  function activate(x: any) {
    const people = status?.contacts || 0;
    if (!window.confirm(`Turn on "${x.name}"? It sends the template ${x.template} to ${x.tag ? `contacts tagged ${x.tag}` : `up to ${people} contacts`} from ${x.nextRunDate}. At about ₹${RATE} each, ${people} messages cost about ₹${Math.round(people * RATE)}.`)) return;
    act('WA_SET_CAMPAIGN', { id: x.id, status: 'ACTIVE' }, () => 'Campaign is on.');
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <WhatsAppAlertsCard alerts={status ? status.alerts : undefined} reload={load} />
      <div className={box}>
        <p className="text-sm text-slate-700">
          {status ? `${status.contacts} contacts can receive messages · ${status.optedOut} said stop · sent today ${status.sentToday} of ${status.cap || '—'}` : 'Loading…'}
        </p>
        {status?.missing?.length > 0 && <p className="text-sm text-amber-700">Offers (campaigns) are off. Missing on the server: {status.missing.join(', ')}</p>}
        {status && !status.webhookSeen && <p className="text-sm text-amber-700">Campaigns stay off until a reply reaches the server. From your own phone, send STOP to your WhatsApp business number.</p>}
        {status?.undelivered > 0 && <p className="text-sm text-amber-700">{status.undelivered} messages were not delivered today (last WhatsApp code {status.lastCode}).</p>}
        <p className="text-xs text-slate-500">Messages go only 9 AM – 8 PM, at most 2 per person in 7 days, and never to anyone who replied STOP.</p>
        {message && <p className="text-sm font-bold text-slate-900" role="status">{message}</p>}
      </div>

      <div className={box}>
        <h3 className="font-bold">1. Add contacts who agreed</h3>
        <textarea className={field} rows={4} value={numbers} onChange={(e) => setNumbers(e.target.value)} placeholder={'One per line: Name, mobile'} aria-label="Numbers" />
        <input type="file" accept=".csv,.vcf" onChange={(e) => readFile(e.target.files?.[0])} aria-label="CSV or VCF file" />
        <input className={field} value={source} onChange={(e) => setSource(e.target.value)} placeholder="How did they agree? e.g. sign-up form at Market Road stall, 5 Dec" aria-label="How they agreed" />
        <input className={field} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Group (optional), e.g. customers or farmers" aria-label="Group" />
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Each of these people agreed to receive WhatsApp offers from GD Dairy.</label>
        <button type="button" className={btn} disabled={busy || !consent || source.trim().length < 5 || !parsed().length} onClick={addAll}>Add {parsed().length} contacts</button>
        <div className="flex gap-2">
          <input className={field} value={stopPhone} onChange={(e) => setStopPhone(e.target.value)} placeholder="Mobile that asked to stop" aria-label="Mobile to stop" />
          <button type="button" className={ghost} disabled={busy} onClick={() => act('WA_OPT_OUT', { phone: stopPhone }, () => 'Stopped for that number.')}>Stop</button>
        </div>
      </div>

      <div className={box}>
        <h3 className="font-bold">2. New campaign</h3>
        <input className={field} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="Campaign name" aria-label="Campaign name" />
        <input className={field} value={c.template} onChange={(e) => setC({ ...c, template: e.target.value })} placeholder="Approved template name, e.g. milk_offer" aria-label="Template name" />
        <input className={field} value={c.language} onChange={(e) => setC({ ...c, language: e.target.value })} placeholder="Language code (mr)" aria-label="Language code" />
        <textarea className={field} rows={3} value={c.params} onChange={(e) => setC({ ...c, params: e.target.value })} placeholder={'Template blanks, one per line in order. {name} puts the person’s name.'} aria-label="Template blanks" />
        <input className={field} value={c.imageUrl} onChange={(e) => setC({ ...c, imageUrl: e.target.value })} placeholder="Picture address, only if the template has a picture" aria-label="Picture address" />
        <div className="flex gap-2 flex-wrap">
          <input className={field} style={{ maxWidth: 220 }} value={c.tag} onChange={(e) => setC({ ...c, tag: e.target.value })} placeholder="Group (blank = everyone)" aria-label="Send to group" />
          <input type="date" className={field} style={{ maxWidth: 180 }} value={c.date} onChange={(e) => setC({ ...c, date: e.target.value })} aria-label="Start date" />
          <select className={field} style={{ maxWidth: 160 }} value={c.repeat} onChange={(e) => setC({ ...c, repeat: e.target.value })} aria-label="Repeat">
            <option value="once">Once</option>
            <option value="weekly">Every week</option>
          </select>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <input className={field} style={{ maxWidth: 220 }} value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="Your mobile for a test" aria-label="Test mobile" />
          <button type="button" className={ghost} disabled={busy} onClick={() => act('WA_TEST', { ...campaignBody(), phone: testPhone }, () => 'Test sent. Check your WhatsApp.')}>Send test</button>
          <button type="button" className={btn} disabled={busy} onClick={() => act('WA_CREATE_CAMPAIGN', campaignBody(), () => 'Saved. Turn it on below when ready.')}>Save campaign</button>
        </div>
      </div>

      <div className={box}>
        <h3 className="font-bold">3. Campaigns</h3>
        {!status?.campaigns?.length && <p className="text-sm text-slate-500">None yet.</p>}
        {status?.campaigns?.map((x: any) => (
          <div key={x.id} className="border-t border-slate-100 pt-3 space-y-1">
            <p className="text-sm font-bold">{x.name} · {x.status === 'ACTIVE' ? 'On' : x.status === 'DONE' ? 'Finished' : 'Off'}</p>
            <p className="text-xs text-slate-500">{x.template} · {x.tag || 'everyone'} · {x.repeat === 'weekly' ? 'weekly' : 'once'} · next {x.nextRunDate} · sent {x.sent}, failed {x.failed}, unclear {x.unclear || 0}, skipped {x.skipped}</p>
            {x.lastProblem && <p className="text-xs text-amber-700">{x.lastProblem}</p>}
            {x.status !== 'DONE' && (
              <div className="flex gap-2">
                {x.status === 'ACTIVE' ? (
                  <>
                    <button type="button" className={btn} disabled={busy} onClick={() => send(x.id)}>Send now</button>
                    <button type="button" className={ghost} disabled={busy} onClick={() => act('WA_SET_CAMPAIGN', { id: x.id, status: 'PAUSED' }, () => 'Campaign is off.')}>Turn off</button>
                  </>
                ) : (
                  <button type="button" className={ghost} disabled={busy} onClick={() => activate(x)}>Turn on</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
