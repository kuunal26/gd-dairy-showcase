# GD Dairy: a dairy-delivery platform

A working production system built end to end by one developer for a dairy business in Satara, Maharashtra, India: customers order milk and dairy products in an app, pay from a wallet or online, and get them delivered by riders in scheduled rounds. This folder is a **cleaned copy of the code for reading**. Live keys, business documents, personal contact details, photos and the marketing sites have been removed or replaced with placeholders (`YOUR_...`), so it is not set up to run as is.

## What it does

- **Customer app** (Next.js, static export on Firebase Hosting): browse a catalogue, add to cart, pin the delivery address on a map with search, pay from a wallet, online (Cashfree) or cash on delivery, and follow the order. English and Marathi.
- **Milk plans**: daily or scheduled subscriptions with balance alerts and a minimum starting balance, and "save plan, then pay the shortfall" in one flow.
- **Delivery rounds**: orders go into the next delivery round; the warehouse packs, riders accept and deliver with a one-time delivery code.
- **Staff screens**: rider app (route, deliveries, cash collected), warehouse (packing, order history), admin (live price list, staff access, WhatsApp alerts, cash handover).
- **Cash on delivery** with a rider cash balance that goes down when the rider hands the cash to the warehouse.
- **WhatsApp alerts**: every new order to the admin, and packed, delivery code and delivered messages to the customer, sent once each with duplicate protection.
- **Login by one-time code** over WhatsApp.

## How it is built

| Part | Folder | Notes |
|---|---|---|
| Web app | `apps/web-app` | Next.js, Tailwind, Firebase Auth and Firestore, strict Firestore security rules (`firestore.rules`) |
| Server | `apps/cashfree-proxy` | Serverless functions on Vercel: orders, wallet actions, payment webhook, OTP, alerts, admin operations |
| Shared rules | `packages/business-rules` and `apps/*/src/lib/rules.ts` | Prices, delivery fees, slots and limits kept in one place |
| Offline test kit | `tools/local-test` | Firebase emulators plus a stand-in server with fake SMS, payment and WhatsApp, so nothing live is touched |

Design choices worth a look:
- **Money is only moved by the server**, inside database transactions, and the order documents have a closed set of allowed fields in the security rules.
- **One message per order and kind**: the record is written before sending, and an unclear answer from the provider is never sent again.
- **Free-plan architecture**: no Cloud Functions; the server logic runs on Vercel, the app on Firebase Hosting.
- **Test suites** in `tools/local-test/srv` cover rules, rider rules, round orders, cash on delivery, payments and webhooks, login limits, fuzzing, catalogue publishing, staff access, plan top-ups and alerts (hundreds of checks, run against the emulators).

## Running the tests

```bash
cd tools/local-test/srv && npm install
# start the emulators in another terminal (see tools/local-test/README.md), then:
node alerts-test.js
```

Paths in the test kit assume the repository root is `/path/to/repo`; change them for your machine.

## Status and licence

Source is shown for reference and portfolio purposes. **All rights reserved** unless a licence file is added. Product photos, brand assets and business documents are not included.
