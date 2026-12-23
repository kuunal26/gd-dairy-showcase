// Publishes a price change to the LOCAL test server as the (emulator-only) admin, for screen tests where a price
// must change behind a customer's back.
//   node admin-publish.js '{"3":{"available":true,"packs":[{"qty":100,"unit":"g","price":95,"available":true}]}}' "note"
//   node admin-publish.js restore 1
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const API = 'http://localhost:8787/api';
(async () => {
  const login = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'owner@example.com', password: 'local-test-only-1', returnSecureToken: true }),
  }).then((r) => r.json());
  const live = await fetch(`${API}/catalog?fresh=1`).then((r) => r.json());
  const [first, second] = process.argv.slice(2);
  const body = first === 'restore'
    ? { action: 'RESTORE_CATALOG', baseVersion: live.version, version: Number(second) }
    : { action: 'PUBLISH_CATALOG', baseVersion: live.version, products: JSON.parse(first), note: second || '' };
  const res = await fetch(`${API}/ops`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.idToken}` }, body: JSON.stringify(body) }).then((r) => r.json());
  console.log(JSON.stringify(res).slice(0, 300));
})();
