// Test only: a pretend Zoho CRM for the local server. Sets fake settings so the enquiry form counts as ready,
// and answers Zoho calls itself. The Lead it was given is written to last-crm-lead.json. Nothing reaches Zoho.
// Use: node -r ./pretend-zoho-crm.js local.js   (FAKE_CRM=down makes it fail, to see the failure path)
const fs = require('fs');
Object.assign(process.env, { ZOHO_CLIENT_ID: 'fake-id', ZOHO_CLIENT_SECRET: 'fake-secret', ZOHO_CRM_REFRESH_TOKEN: 'fake-refresh' });
const real = global.fetch;
const reply = (status, data) => ({ ok: status < 300, status, json: async () => data });
global.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes('accounts.zoho.in')) return reply(200, { access_token: 'fake-access', expires_in: 3600 });
  if (u.includes('zohoapis.in/crm')) {
    if (process.env.FAKE_CRM === 'down') throw new Error('pretend Zoho is down');
    fs.writeFileSync(__dirname + '/last-crm-lead.json', opts.body);
    return reply(201, { data: [{ code: 'SUCCESS', details: { id: 'FAKE-LEAD-1' }, message: 'record added', status: 'success' }] });
  }
  return real(url, opts);
};
console.log('local server: Zoho CRM is pretend (test only)');
