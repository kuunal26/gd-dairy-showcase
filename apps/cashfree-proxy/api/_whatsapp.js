// WhatsApp marketing through Meta's Cloud API. Off until the WHATSAPP_* variables are set.
// Rules kept here, not in the screen:
//  - only contacts added with recorded consent, never one who replied STOP
//  - approved templates only, between 09:00 and 20:00 IST
//  - a daily total (WHATSAPP_DAILY_CAP) and at most 2 campaign messages per person in 7 days
//  - one message per person per campaign run: the record is made before sending, and an unclear result is never retried
// The app secret and verify token are needed too: without them STOP replies never arrive.
const NEEDED = ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'WHATSAPP_DAILY_CAP', 'WHATSAPP_APP_SECRET', 'WHATSAPP_VERIFY_TOKEN'];
// The database's free daily allowance is shared with the ordering app, so both are bounded.
const MAX_CAP = 3000;
const MAX_IMPORT_PER_DAY = 3000;
const PER_WEEK = 2;
const OPEN_FROM = 9;
const OPEN_TO = 20;
const AT_ONCE = 20;
// Meta error codes that concern one person only. Every other code is treated as an account, template or
// service problem: the campaign pauses and the rest are kept for later.
const ONE_PERSON = new Set([130472, 131021, 131026, 131049, 131050, 131056]);

const ist = (now) => new Date(now + 5.5 * 3600 * 1000);
const istDate = (now) => ist(now).toISOString().slice(0, 10);
const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const isOpen = (now) => ist(now).getUTCHours() >= OPEN_FROM && ist(now).getUTCHours() < OPEN_TO;

function missingSettings(env = process.env) {
  const missing = NEEDED.filter((n) => !String(env[n] || '').trim());
  if (!missing.includes('WHATSAPP_DAILY_CAP') && !(/^[1-9]\d{0,3}$/.test(env.WHATSAPP_DAILY_CAP) && Number(env.WHATSAPP_DAILY_CAP) <= MAX_CAP)) missing.push('WHATSAPP_DAILY_CAP');
  return missing;
}

/** Sends one template message. result: sent | failed (this person) | stop (account problem) | unknown. */
async function sendTemplate({ env, fetcher }, phone, campaign, name) {
  const components = [];
  if (campaign.imageUrl) components.push({ type: 'header', parameters: [{ type: 'image', image: { link: campaign.imageUrl } }] });
  if (campaign.params?.length) {
    components.push({ type: 'body', parameters: campaign.params.map((p) => ({ type: 'text', text: p.split('{name}').join(name || 'ग्राहक') })) });
  }
  let res;
  let data;
  try {
    res = await fetcher(`https://graph.facebook.com/${env.WHATSAPP_API_VERSION || 'v23.0'}/${env.WHATSAPP_PHONE_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: `91${phone}`, type: 'template',
        template: { name: campaign.template, language: { code: campaign.language }, ...(components.length ? { components } : {}) },
      }),
      signal: AbortSignal.timeout(8000),
    });
    data = await res.json();
  } catch {
    return { result: 'unknown' };
  }
  if (data.messages?.[0]?.id) return { result: 'sent', id: data.messages[0].id };
  const code = data.error?.code;
  if (code === undefined) return { result: 'unknown' };
  return { result: ONE_PERSON.has(code) ? 'failed' : 'stop', code, message: String(data.error.message || '').slice(0, 200) };
}

/** Takes up to `want` places from today's total. */
function reserve(db, date, cap, want) {
  const ref = db.collection('wa_days').doc(date);
  return db.runTransaction(async (t) => {
    const used = Number((await t.get(ref)).data()?.count || 0);
    const take = Math.max(0, Math.min(want, cap - used));
    if (take) t.set(ref, { count: used + take }, { merge: true });
    return take;
  });
}

function giveBack(db, date, n) {
  const ref = db.collection('wa_days').doc(date);
  return db.runTransaction(async (t) => {
    const used = Number((await t.get(ref)).data()?.count || 0);
    t.set(ref, { count: Math.max(0, used - n) }, { merge: true });
  });
}

function audience(db, tag) {
  let q = db.collection('wa_contacts').where('optedOut', '==', false);
  if (tag) q = q.where('tag', '==', tag);
  return q;
}

const webhookSeen = async (db) => (await db.collection('wa_state').doc('webhook').get()).exists;

/** Only one sender at a time, so the weekly and daily limits cannot be passed by two runs side by side. */
async function lock(db, ms) {
  const ref = db.collection('wa_state').doc('lock');
  const until = Date.now() + ms;
  const got = await db.runTransaction(async (t) => {
    if (Number((await t.get(ref)).data()?.until || 0) > Date.now()) return false;
    t.set(ref, { until });
    return true;
  });
  return got ? () => ref.set({ until: 0 }) : null;
}

/** Sends the next part of one campaign. Safe to call again; it carries on where it stopped. */
async function runCampaign(db, id, options = {}) {
  const { env = process.env, budgetMs = 35000 } = options;
  const out = { sent: 0, failed: 0, skipped: 0, unclear: 0, finished: false, reason: '' };
  if (missingSettings(env).length) return { ...out, reason: 'WhatsApp is not set up on the server.' };
  if (!(await webhookSeen(db))) return { ...out, reason: 'No reply has reached the server yet. Send STOP to your WhatsApp number from your own phone first.' };
  const release = await lock(db, budgetMs + 30000);
  if (!release) return { ...out, reason: 'Another send is running. Try again in a few minutes.' };
  try {
    return await send(db, id, out, { ...options, env, budgetMs });
  } finally {
    await release();
  }
}

async function send(db, id, out, { env, budgetMs, fetcher = fetch, now = () => Date.now() }) {
  const ref = db.collection('wa_campaigns').doc(id);
  const started = Date.now();

  while (Date.now() - started < budgetMs) {
    const campaign = (await ref.get()).data();
    if (!campaign || campaign.status !== 'ACTIVE') return { ...out, reason: 'The campaign is not active.' };
    const today = istDate(now());
    if (campaign.nextRunDate > today) return { ...out, reason: `Next run is on ${campaign.nextRunDate}.` };
    if (!isOpen(now())) return { ...out, reason: `Messages go only between ${OPEN_FROM}:00 and ${OPEN_TO}:00 IST.` };
    const run = campaign.nextRunDate;

    let q = audience(db, campaign.tag).orderBy('__name__');
    if (campaign.cursor) q = q.startAfter(campaign.cursor);
    const group = (await q.limit(AT_ONCE).get()).docs;
    if (!group.length) {
      const weekly = campaign.repeat === 'weekly';
      // A full week after this run finished, however long it took.
      await ref.update({ status: weekly ? 'ACTIVE' : 'DONE', cursor: '', nextRunDate: weekly ? addDays(today, 7) : run, lastFinishedAt: new Date(now()).toISOString() });
      return { ...out, finished: true };
    }

    const counts = { sent: 0, failed: 0, skipped: 0, unclear: 0 };
    let stop = '';
    let pause = false;
    const since = addDays(today, -6);
    const claimed = [];
    await Promise.all(group.map(async (doc) => {
      if ((doc.data().recent || []).filter((x) => x >= since).length >= PER_WEEK) { counts.skipped += 1; return; }
      const record = db.collection('wa_sends').doc(`${id}_${run}_${doc.id}`);
      try {
        await record.create({ campaignId: id, run, phone: doc.id, status: 'SENDING', at: new Date(now()).toISOString() });
        claimed.push({ doc, record });
      } catch (err) {
        if (err.code !== 6) throw err; // already handled in this run
      }
    }));

    const places = claimed.length ? await reserve(db, today, Number(env.WHATSAPP_DAILY_CAP), claimed.length) : 0;
    if (places < claimed.length) {
      stop = `Today's limit of ${env.WHATSAPP_DAILY_CAP} messages is reached.`;
      await Promise.all(claimed.slice(places).map((c) => c.record.delete()));
    }
    let unused = 0;

    await Promise.all(claimed.slice(0, places).map(async ({ doc, record }) => {
      // A STOP may have arrived since the page was read.
      const contact = (await doc.ref.get()).data();
      if (!contact || contact.optedOut) {
        unused += 1;
        await record.update({ status: 'SKIPPED' });
        return;
      }
      const r = await sendTemplate({ env, fetcher }, doc.id, campaign, contact.name);
      if (r.result === 'stop') {
        unused += 1;
        stop = `WhatsApp refused: ${r.message || r.code}`;
        pause = true;
        await record.delete();
        return;
      }
      if (r.result === 'failed') {
        counts.failed += 1;
        await record.update({ status: 'FAILED', code: r.code, error: r.message });
        if (r.code === 131050) await setOptOut(db, doc.id, true, 'stopped offers in WhatsApp');
        return;
      }
      counts[r.result === 'sent' ? 'sent' : 'unclear'] += 1; // an unclear one is never sent again
      await record.update({ status: r.result === 'sent' ? 'SENT' : 'UNKNOWN', messageId: r.id || '' });
      await doc.ref.update({ recent: [...(contact.recent || []), today].slice(-PER_WEEK) });
    }));

    if (unused) await giveBack(db, today, unused);
    if (!pause && counts.unclear >= 3 && counts.unclear > counts.sent) {
      stop = 'WhatsApp is not answering clearly. Paused; check before turning it on again.';
      pause = true;
    }
    Object.keys(counts).forEach((k) => { out[k] += counts[k]; });
    await db.runTransaction(async (t) => {
      const c = (await t.get(ref)).data();
      t.update(ref, {
        sent: (c.sent || 0) + counts.sent, failed: (c.failed || 0) + counts.failed, skipped: (c.skipped || 0) + counts.skipped,
        unclear: (c.unclear || 0) + counts.unclear,
        // Move on only past a group that was fully dealt with; anyone left is picked up next time.
        ...(stop ? {} : { cursor: group[group.length - 1].id }),
        lastProblem: stop,
        ...(pause ? { status: 'PAUSED' } : {}),
      });
    });
    if (stop) return { ...out, reason: stop };
  }
  return { ...out, reason: 'More to send. Press Send again.' };
}

/** Called by the daily timer: carries on every active campaign that is due. */
async function runDue(db, options = {}) {
  const { now = () => Date.now(), budgetMs = 260000 } = options;
  const started = Date.now();
  const active = (await db.collection('wa_campaigns').where('status', '==', 'ACTIVE').get()).docs;
  const results = [];
  for (const doc of active) {
    const left = budgetMs - (Date.now() - started);
    if (left < 5000) break;
    if (doc.data().nextRunDate <= istDate(now())) results.push({ id: doc.id, ...(await runCampaign(db, doc.id, { ...options, budgetMs: left })) });
  }
  return results;
}

/** Adds people who agreed to receive messages. Someone who said STOP is never switched back on here. */
async function addContacts(db, { list, source, tag, by }, normalize) {
  const out = { added: 0, already: 0, invalid: 0 };
  const seen = new Set();
  const day = db.collection('wa_days').doc(istDate(Date.now()));
  const allowed = await db.runTransaction(async (t) => {
    const used = Number((await t.get(day)).data()?.imported || 0);
    if (used + list.length > MAX_IMPORT_PER_DAY) return false;
    t.set(day, { imported: used + list.length }, { merge: true });
    return true;
  });
  if (!allowed) return { ...out, limit: MAX_IMPORT_PER_DAY };
  for (const c of list) {
    const phone = normalize(c?.phone);
    if (!phone || seen.has(phone)) { out.invalid += 1; continue; }
    seen.add(phone);
    try {
      await db.collection('wa_contacts').doc(phone).create({
        name: String(c.name || '').trim().slice(0, 60), tag, source, by, consentAt: new Date().toISOString(), optedOut: false, recent: [],
      });
      out.added += 1;
    } catch (err) {
      if (err.code !== 6) throw err;
      out.already += 1;
    }
  }
  return out;
}

async function setOptOut(db, phone, optedOut, how) {
  const ref = db.collection('wa_contacts').doc(phone);
  const contact = (await ref.get()).data();
  // START only brings back someone who was added with consent.
  if (!optedOut && !contact?.consentAt) return;
  // An unknown number saying STOP is kept, so that a later import cannot start messaging it.
  await ref.set({ optedOut, [optedOut ? 'optedOutAt' : 'optedInAt']: new Date().toISOString(), how, ...(contact ? {} : { name: '', tag: '', recent: [] }) }, { merge: true });
}

// A short reply containing any of these ends the messages. Erring towards stopping is intended.
const STOP_WORDS = ['stop', 'unsubscribe', 'बंद', 'थांबा', 'थांबव', 'नको'];
const isStop = (said) => said.split(/\s+/).length <= 5 && STOP_WORDS.some((w) => said.includes(w));

/** Meta's notices: STOP / START replies, WhatsApp's own "stop offers" control, and failed deliveries. */
async function handleNotice(db, body, normalize) {
  // Proof that replies can reach us; sending stays off until this exists.
  await db.collection('wa_state').doc('webhook').set({ at: new Date().toISOString() });
  for (const entry of body?.entry || []) {
    for (const change of entry.changes || []) {
      for (const m of change.value?.messages || []) {
        const phone = normalize(m.from);
        const said = String(m.text?.body || m.button?.text || m.interactive?.button_reply?.title || '').trim().toLowerCase().replace(/[.!।"']/g, '');
        if (!phone || !said) continue;
        if (said === 'start') await setOptOut(db, phone, false, 'replied START');
        else if (isStop(said)) await setOptOut(db, phone, true, 'replied STOP');
      }
      for (const p of change.value?.user_preferences || []) {
        const phone = normalize(p.wa_id);
        if (phone && p.value === 'stop') await setOptOut(db, phone, true, 'stopped offers in WhatsApp');
      }
      const failed = (change.value?.statuses || []).filter((s) => s.status === 'failed');
      for (const s of failed) {
        const phone = normalize(s.recipient_id);
        if (phone && s.errors?.[0]?.code === 131050) await setOptOut(db, phone, true, 'stopped offers in WhatsApp');
      }
      if (failed.length) {
        const ref = db.collection('wa_days').doc(istDate(Date.now()));
        await db.runTransaction(async (t) => {
          const was = Number((await t.get(ref)).data()?.undelivered || 0);
          t.set(ref, { undelivered: was + failed.length, lastCode: failed[0].errors?.[0]?.code || 0 }, { merge: true });
        });
      }
    }
  }
}

module.exports = { webhookSeen, reserve, missingSettings, sendTemplate, runCampaign, runDue, addContacts, setOptOut, handleNotice, audience, istDate, isOpen };
