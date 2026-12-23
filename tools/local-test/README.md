# Local test kit (GD Dairy)

Everything here runs on **this computer only**: the Firebase emulators (a fake Firestore and a fake sign-in), a stand-in
for the Vercel server with a **fake SMS and a fake payment gateway**, and a copy of the app wired to those. Nothing live
is read or written, no SMS is sent, no money moves. It is not shipped by any deploy (it sits outside `apps/`).
It does **not** replace a test on a real phone, and the emulator does not check Firestore indexes.

Paths assume the project is at `~/Desktop/gd-dairy`. Needs Node 22+, Java (for the Firestore emulator) and the Firebase CLI.
The staff password inside `srv/seed.js` is a throw-away value that only exists in the emulator.

## Set up once

```bash
cd tools/local-test/srv && npm install
```

## Start (three terminals)

```bash
# 1. emulators (use the copy of the rules that prep-e2e.sh (step 2) puts in this folder; they reload it when it changes)
cd tools/local-test/emulator && firebase emulators:start --only firestore,auth --project demo-preview

# 2. copy the server code and make a test copy of the app (generated folders: srv/api and e2e)
sh tools/local-test/prep-e2e.sh

# 3. the local stand-in for the server (add  -r ./always-open.js  to ignore opening hours; add  FAKE_WHATSAPP=1  in front to
#    pretend WhatsApp is set up: every message meant for Meta is written to srv/last-whatsapp-calls.jsonl and answered "sent")
cd tools/local-test/srv && node local.js
```

If the emulator starts refusing or timing out after heavy test runs, kill the `cloud-firestore-emulator` Java process
(`kill -9`) and start step 1 again.

## Tests (run from `tools/local-test/srv`)

| Command | What it checks | Last result (3 Dec 2026, staff access repair) |
|---|---|---|
| `node rules-test.js` | Database rules and server money logic: orders, doorstep codes, order numbers, milk plans, rider and warehouse access, coins, price-history access. Needs only the emulators. It switches instant delivery on for its own checks. Its fake clock used to slip to the real time in the simultaneous-order check, so the test failed whenever it was run while instant orders were closed (before 9 AM, 5:30–7:30 PM): fixed on 22 December 2026 (the real-clock helper counts its users, and the five orders sign in first), so it can be run at any hour | 148 of 148 (22 December 2026, run at 6:30 PM) |
| `node webhook-test.js` | Cashfree notice, payment memory in `create-order` (also the app language kept for WhatsApp alerts), associate commission | 49 of 49 (22 December 2026) |
| `node http-test.js 1`, restart `local.js`, `node http-test.js 2` | Sign-in and ownership on `verify-order` and `create-order`, plain error messages, OTP and payment limits (also after a restart), removed endpoints | 66 and 7 |
| `node fuzz-test.js` | Odd inputs and simultaneous money requests (store must be open, or run `local.js` with `always-open.js`) | 90 of 90 |
| `node catalog-test.js` | The live price list: who can publish, what is refused, what the server charges after a publish, payments in flight (price lock), milk-plan prices, restore, fallbacks, the limit on changes. Start `local.js` fresh first | 79 of 79 |
| `node staff-access-test.js` | The staff access repair (`REPAIR_STAFF_ACCESS`): only the admin may ask; a missing or wrong access record is fixed; suspended stays blocked; an old unlinked login is NOT linked without a password (a stranger who registered the address is still refused) and is taken over when a password is given; a login is made when a password is given; bad data and two records on one number are reported and left alone; a second run changes nothing; the limit. The running `local.js` remembers that limit for 10 minutes, so start it fresh before every run | 45 of 45 |
| `node enquiry-test.js` | Website enquiries to the database and Zoho CRM (pretend Zoho, in-memory database; needs no emulator): checks, limits, retry, no secrets shown. To see the real form, run the local server with `node -r ./pretend-zoho-crm.js local.js` and open the site on port 3000 with `?enquiryApi=http://localhost:8787/api/enquiry` | 16 of 16 groups |
| `node limit-probe.js` | Counts Firestore "1,000 expressions" refusals after a rules change (must be 0) | 0 |
| `node plan-alerts-test.js` | New and changed milk plans: what is recorded for the admin, the alerts (caught, never sent), "mark seen", who may do it. Needs the emulators and `prep-e2e.sh`; no `local.js` | 33 of 33 (16 December 2026) |
| `node plan-topup-test.js` | "Save plan" with too little money: the shortfall, a payment that carries the plan, saved once by the app's return or Cashfree's notice, stopped plans not restarted, a bad plan refused before payment. Start `local.js` fresh first | 35 of 35 (16 December 2026) |
| `node round-orders-test.js` | Instant delivery paused: the round chosen at every hour, what the server stores, warehouse and rider updates under the database rules, and that switching instant delivery back on restores the old behaviour. Needs only the emulators | 48 of 48 (16 December 2026, free delivery) |
| `node rider-rules-test.js` | Who may see and change a rider profile (Aadhaar, PAN, bank): own only for riders, strikes and suspension kept, only the admin deletes. Needs only the emulators, with the rules copied in | 28 of 28 (17 December 2026) |
| `node cod-test.js` | Cash on delivery and the rider's cash balance: placing a cash order (₹3,000 and 2-open-orders limits, repeats, nothing stored as paid), cancelling it, the warehouse and rider under the database rules (nobody but the server can mark it paid), the rider confirming the cash (needs `cashCollected: true` and the right doorstep code), the balance and ledger, who may read them (never write), the warehouse recording cash received (partial, full, repeated, too much), the admin's correction, wallet orders untouched. Needs only the emulators and `srv/api` | 72 of 72 (22 December 2026) |
| `node alerts-test.js` | WhatsApp order alerts (HANDOVER 11gg), with a pretend Meta: off until set up; only the admin can save the settings (number checked); a new order messages the admin's number only, once (repeat checkout, cash orders, nothing to customers); packed then the code go to the customer only (warehouse call, rider backup, a customer cannot call it, not-packed orders refused); delivered once, after the right code; Marathi only when asked and approved; STOP, old orders, orders placed before the customer messages were switched on, no number or no code are skipped with a reason; Meta refusals retried at most twice, one-person refusals and unclear answers never retried; daily limit; the test button (admin's number only, code 0000, 3 per 10 minutes); no code or full number in any record. Needs only the emulators and `srv/api` | 83 of 83 (22 December 2026) |
| `node appcheck-test.js` | Bot protection on the server: lets calls through until `APPCHECK=enforce`, then refuses calls without a valid token. Needs `srv/api` | 5 of 5 (17 December 2026) |

Prices: `node tools/local-test/check-prices.js` compares the prices in the code (app list, server list, website text). Prices published from the admin panel are tested by `srv/catalog-test.js`.
Marathi coverage: `node i18n/scan.js && node i18n/coverage.js` (screen text) and `node i18n/server-msgs.js` (server messages).
Type check: `cd apps/web-app && npx tsc --noEmit`.

## Look at the screens

```bash
cd tools/local-test/e2e && npx next build                  # builds the test copy into e2e/out
node ../srv/static.js out 3000                             # serve it at http://localhost:3000
node ../srv/browse-seed.js && node ../srv/seed.js setup    # clean test data, add a test rider and warehouse login
```

For the admin screens, create the emulator-only admin login first (see `srv/admin-seed.js`; the same email as in the
app, a throw-away password) and open `http://localhost:3000/admin` → Products & prices.
`node srv/admin-publish.js '<products json>' "note"` publishes a price change to the local server from the command
line (for example to change a price behind a customer's screen); `node srv/admin-publish.js restore 1` puts version 1 back.

For the staff screens in different states, run `node ../srv/admin-seed.js && node ../srv/staff-access-seed.js` (the second clears the emulator's staff data and adds an old unlinked login, a missing access record, a person with no login, one number on two records and a spare old login; the logins use a throw-away password written in that script). Sign in at `/rider` as `9000000801` to see "Access not set up", then open Admin → Staff & access and watch it repair. Start `local.js` fresh before the admin screens ask for repairs (the limit is remembered for 10 minutes).

Open `http://localhost:3000/`, sign in with any mobile number and **any 6-digit code** (the fake SMS accepts it).
`/warehouse` and `/rider` use the test staff logins from `srv/seed.js`. One browser holds one login at a time, so a
staff sign-in replaces the customer sign-in in other tabs. Wallet money and a saved address can be added with
`node srv/seed.js credit` and by writing `users/{uid}.address` (see HANDOVER.md section 10).
