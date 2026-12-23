// Adds a website enquiry to Zoho CRM (India) as a Lead. Off until the three variables below are set.
// It only ever creates a Lead: it does not read, change or delete anything else in the CRM.
// The Client ID and Secret are the same ones Zoho Books uses (a Self Client can hold both); the refresh
// token is a separate one made with the CRM scope ZohoCRM.modules.leads.CREATE.
const NAMES = ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_CRM_REFRESH_TOKEN'];
const ACCOUNTS = 'https://accounts.zoho.in/oauth/v2/token';
const API = 'https://www.zohoapis.in/crm/v6';

// Zoho only allows a few new access tokens per refresh token every ten minutes, so a token is kept
// in this server instance's memory until shortly before it expires.
let cached = null;
const resetTokenCache = () => { cached = null; };

/** What is still to be set up. Names only, never values. */
function missingCrmSettings(env = process.env) {
  return NAMES.filter((n) => !String(env[n] || '').trim());
}

async function accessToken(env, fetcher, now) {
  if (cached && cached.key === env.ZOHO_CRM_REFRESH_TOKEN && now < cached.until) return cached.token;
  const form = new URLSearchParams({
    grant_type: 'refresh_token', client_id: env.ZOHO_CLIENT_ID, client_secret: env.ZOHO_CLIENT_SECRET, refresh_token: env.ZOHO_CRM_REFRESH_TOKEN,
  });
  const res = await (await fetcher(ACCOUNTS, { method: 'POST', body: form, signal: AbortSignal.timeout(6000) })).json();
  if (!res.access_token) throw new Error(`Zoho did not accept the CRM sign-in (${String(res.error || 'no token').slice(0, 60)}).`);
  cached = { key: env.ZOHO_CRM_REFRESH_TOKEN, token: res.access_token, until: now + Math.max(60, (Number(res.expires_in) || 3600) - 300) * 1000 };
  return cached.token;
}

/** The Lead as Zoho wants it. A Lead needs a last name and a company, so a missing one is filled in plainly. */
function leadFrom(e) {
  const words = e.name.split(' ');
  return {
    ...(words.length > 1 ? { First_Name: words[0], Last_Name: words.slice(1).join(' ') } : { Last_Name: e.name }),
    Company: e.org || '(not given)',
    Mobile: `+91${e.phone}`,
    ...(e.email ? { Email: e.email } : {}),
    Description: [
      `Topic: ${e.topicLabel}`,
      e.message ? `Message: ${e.message}` : 'Message: (none)',
      `Sent from: ${e.page}`,
      `Agreed to be contacted: ${e.consentAt}`,
    ].join('\n'),
  };
}

/** Creates the Lead. Returns { id } (or { id: null, duplicate: true } when the CRM already has it); throws with a plain reason otherwise. */
async function sendLead(env, enquiry, { fetcher = fetch, now = Date.now() } = {}) {
  const token = await accessToken(env, fetcher, now);
  const res = await fetcher(`${API}/Leads`, {
    method: 'POST',
    headers: { Authorization: `Zoho-oauthtoken ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: [leadFrom(enquiry)] }),
    signal: AbortSignal.timeout(8000),
  });
  let body = {};
  try { body = await res.json(); } catch { /* an empty or odd reply is handled below */ }
  const row = body?.data?.[0];
  if (row?.code === 'SUCCESS') return { id: String(row.details?.id || '') };
  if (row?.code === 'DUPLICATE_DATA') return { id: null, duplicate: true };
  if (res.status === 401) cached = null;
  throw new Error(`Zoho CRM: ${String(row?.code || body?.code || res.status)} ${String(row?.message || body?.message || '').slice(0, 120)}`.trim());
}

module.exports = { missingCrmSettings, sendLead, leadFrom, resetTokenCache };
