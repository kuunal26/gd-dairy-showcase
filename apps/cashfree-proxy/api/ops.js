// Milk plans, deliveries, cancellations, coins and admin actions.
// Everything here moves money or decides who gets what, so the apps cannot write it themselves.
const { handlePreflight, normalizeIndianPhone, passesLimits } = require('./_security');
const { passesAppCheck } = require('./_appCheck');
const { getFirebaseAdmin } = require('./_firebaseAdmin');
const { Refusal } = require('./_orders');
const C = require('./_catalogStore');
const S = require('./_staffAccess');
const Z = require('./_zoho');
const W = require('./_whatsapp');
const A = require('./_waAlerts');
const R = require('./_rules');
const { round2, moveWallet, coinsFor, riderEarning } = require('./_money');
const Cash = require('./_riderCash');
const P = require('./_plans');
const N = require('./_planNotice');
const { notifyLowWallet, notifyAdmin } = require('./_notify');

const ADMIN_EMAIL = 'owner@example.com';
const text = (v, max) => String(v ?? '').trim().slice(0, max);

function photoOf(value) {
  const photo = String(value || '');
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(photo)) throw new Refusal('Take a photo at the door first.');
  if (photo.length > 400000) throw new Refusal('The photo is too large. Take it again.');
  return photo;
}

async function staffOf(ctx, roles) {
  if (ctx.isAdmin) return { role: 'ADMIN', staffDocId: '' };
  const role = (await ctx.db.collection('staff_roles').doc(ctx.uid).get()).data();
  if (!role || role.isActive !== true || !roles.includes(role.role)) throw new Refusal('You are not allowed to do this.');
  return role;
}
const requireAdmin = (ctx) => {
  if (!ctx.isAdmin) throw new Refusal('Only the administrator can do this.');
};

// ─── Customer ───

// A Business Associate's code, given while a new customer signs up. The app cannot write the lead itself.
async function recordReferral(ctx) {
  const code = text(ctx.body.code, 32).toUpperCase();
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) throw new Refusal('That referral code is not valid.');
  if (!ctx.phone) throw new Refusal('Only customers can use a referral code.');
  const userRef = ctx.db.collection('users').doc(ctx.uid);
  const [codeSnap, userSnap, orders, plan] = await Promise.all([
    ctx.db.collection('referral_codes').doc(code).get(),
    userRef.get(),
    ctx.db.collection('orders').where('customerId', '==', ctx.uid).limit(1).get(),
    ctx.db.collection('milk_plans').doc(ctx.uid).get(),
  ]);
  const ref = codeSnap.data();
  if (!ref || ref.active === false) throw new Refusal('That referral code is not valid.');
  const user = userSnap.data();
  // Only a new customer counts; the first code stays.
  if (!user || (user.role || 'CUSTOMER') !== 'CUSTOMER') return { recorded: false };
  if (user.referredBy || user.referralCode || !orders.empty || plan.exists) return { recorded: false };

  const now = new Date().toISOString();
  const leadId = `mktg_lead_${ctx.phone}_${code}`;
  const leadRef = ctx.db.collection('marketing_leads').doc(leadId);
  await userRef.update({ referralCode: code, referredBy: code, updatedAt: now });
  if (!(await leadRef.get()).exists) {
    await leadRef.set({
      id: leadId,
      staffId: String(ref.staffId || ''),
      staffName: text(ref.affiliateName, 120) || 'Business Associate',
      staffPhone: '',
      referralCode: code,
      customerName: text(user.name, 120) || `Customer ${ctx.phone.slice(-4)}`,
      customerPhone: ctx.phone,
      societyOrArea: 'Satara',
      source: 'CUSTOMER_SIGNUP',
      status: 'NEW',
      monthlySubscribed: false,
      commissionCredited: false,
      commissionAmount: 0,
      createdAt: now,
      updatedAt: now,
      notes: `Signed up via app with referral code ${code}`,
    });
  }
  return { recorded: true };
}

// The associate's commission: a flat ₹50 the first time a customer they brought starts a milk plan.
// It is recorded on the lead (status CONVERTED, commission credited), which is what the associate's
// portal and the admin's Referrals page add up. One commission per customer, whoever is credited.
const ASSOCIATE_COMMISSION = 50;
async function creditAssociate(db, uid) {
  const user = (await db.collection('users').doc(uid).get()).data() || {};
  const phone = String(user.phone || '');
  if (!/^\d{10}$/.test(phone)) return;
  const code = String(user.referredBy || user.referralCode || '').toUpperCase();
  const leads = db.collection('marketing_leads');
  const now = new Date().toISOString();

  await db.runTransaction(async (t) => {
    const byPhone = await t.get(leads.where('customerPhone', '==', phone));
    // Someone was already paid for this customer.
    if (byPhone.docs.some((d) => d.data().commissionCredited === true)) return;

    const leadId = `mktg_lead_${phone}_${code}`;
    let leadRef = null;
    let fresh = null;
    if (/^[A-Z0-9_-]{3,32}$/.test(code)) {
      // The associate whose code the customer used.
      const [codeSnap, lead] = await Promise.all([t.get(db.collection('referral_codes').doc(code)), t.get(leads.doc(leadId))]);
      if (lead.exists) leadRef = lead.ref;
      else if (codeSnap.exists && codeSnap.data().active !== false) {
        leadRef = leads.doc(leadId);
        fresh = {
          id: leadId,
          staffId: String(codeSnap.data().staffId || ''),
          staffName: text(codeSnap.data().affiliateName, 120) || 'Business Associate',
          staffPhone: '',
          referralCode: code,
          customerName: text(user.name, 120) || `Customer ${phone.slice(-4)}`,
          customerPhone: phone,
          societyOrArea: 'Satara',
          source: 'CUSTOMER_SIGNUP',
          createdAt: now,
        };
      }
    }
    if (!leadRef) {
      // No code: the associate who first added this number as a contact, if any.
      const first = byPhone.docs.sort((a, b) => String(a.data().createdAt).localeCompare(String(b.data().createdAt)))[0];
      if (first) leadRef = first.ref;
    }
    if (!leadRef) return;

    const credit = {
      status: 'CONVERTED',
      monthlySubscribed: true,
      commissionCredited: true,
      commissionAmount: ASSOCIATE_COMMISSION,
      updatedAt: now,
      notes: 'Started a monthly milk plan. Commission credited automatically.',
    };
    if (fresh) t.create(leadRef, { ...fresh, ...credit });
    else t.update(leadRef, credit);
  });
}

async function storeStatus(ctx) {
  const done = await P.morningRoundDone(ctx.db);
  // Whether customers are sent WhatsApp messages, so the checkout can say so (never stops the answer).
  const whatsappAlerts = await A.customersNotified(ctx.db).catch(() => false);
  return { ...R.storeStatus(done), morningRoundDone: done, whatsappAlerts };
}

// Before a change takes effect, record the deliveries whose cutoff has already passed.
async function lockCurrent(ctx, plan) {
  if (!plan) return;
  for (const { date, slot } of P.lockedSlots()) await P.ensureDelivery(ctx.db, ctx.uid, plan, date, slot);
}

async function savePlan(ctx) {
  const next = P.cleanPlan(ctx.body.plan);
  const ref = ctx.db.collection('milk_plans').doc(ctx.uid);
  const [snap, user] = await Promise.all([ref.get(), ctx.db.collection('users').doc(ctx.uid).get()]);
  const old = snap.exists ? snap.data() : null;
  const starting = !old || old.status === 'CANCELLED';

  const slots = [...new Set(next.lines.map((l) => l.slot))];
  const earliest = slots.map((s) => R.firstChangeableDate(s)).sort()[0];
  let startDate = P.isDate(ctx.body.plan.startDate) ? ctx.body.plan.startDate : earliest;
  if (startDate < earliest) startDate = earliest;
  // Editing an running plan keeps its start date, so alternate days stay on the same days.
  if (!starting && old.schedule === next.schedule && old.startDate <= earliest) startDate = old.startDate;

  if (starting) {
    const needed = R.MIN_DAYS_BALANCE_TO_START * R.linesAmount(next.lines);
    const free = Number(user.data()?.walletBalance || 0) - (await P.reservedAmount(ctx.db, ctx.uid));
    if (free < needed) {
      const refusal = new Refusal(`Recharge first: starting this plan needs ₹${needed} (1 day) in your wallet. You have ₹${round2(free)}.`, 'NEEDS_TOPUP');
      refusal.shortfall = Math.ceil(needed - free);
      throw refusal;
    }
  }
  await lockCurrent(ctx, old);
  const now = new Date().toISOString();
  const plan = {
    customerId: ctx.uid,
    name: text(user.data()?.name, 120),
    phone: ctx.phone || user.data()?.phone || '',
    ...next,
    startDate,
    effective: P.effectiveFrom(),
    status: 'ACTIVE',
    pauses: starting ? [] : old.pauses || [],
    riderId: old?.riderId || '',
    riderName: old?.riderName || '',
    createdAt: old?.createdAt || now,
    updatedAt: now,
  };
  // What the admin should see: a new plan, or what differs from the saved one. Saving without a change is not news.
  const changes = starting ? (old ? ['Started again after stopping'] : []) : N.planChanges(old, plan);
  if (!starting && old.status === 'PAUSED') changes.unshift('Resumed');
  const kind = starting ? 'NEW' : old.status === 'PAUSED' && changes.length === 1 ? 'RESUMED' : 'CHANGED';
  const news = starting || changes.length > 0;
  await ref.set({ ...plan, ...(news ? N.notice(old, kind, changes, now) : N.keep(old)) });
  // Never let commission bookkeeping stop a customer from saving their plan.
  if (starting) await creditAssociate(ctx.db, ctx.uid).catch((err) => console.error('associate commission not recorded:', err.code || err.message));
  if (news) await alertAdmin(ctx, kind, plan, changes);
  return { startDate, waitingForRider: !old?.riderId };
}

/** The same save, for a plan whose payment has just arrived (_planPayment.js): no signed-in request is needed. */
async function savePlanFor({ db, uid, phone, plan }) {
  await C.refreshPlanPrices(db).catch((err) => console.error('plan prices not refreshed:', err.code || err.message));
  return savePlan({ db, uid, phone, body: { plan } });
}

// A phone alert for the admin. Limited per customer, so repeated taps cannot flood the admin's phone,
// and never a reason for the customer's change to fail.
async function alertAdmin(ctx, kind, plan, changes) {
  try {
    if ((await passesLimits(ctx.db, [[`plan_alert_${ctx.uid}`, 10, 60 * 60 * 1000]])) !== 'ok') return;
    const { title, body } = N.alertFor(kind, plan.name, changes, plan);
    await notifyAdmin(ctx.db, title, body);
  } catch (err) {
    console.error('admin alert not sent:', err.code || err.message);
  }
}

async function setPlanStatus(ctx) {
  const status = String(ctx.body.status);
  if (!['ACTIVE', 'PAUSED', 'CANCELLED'].includes(status)) throw new Refusal('Unknown change.');
  const ref = ctx.db.collection('milk_plans').doc(ctx.uid);
  const old = (await ref.get()).data();
  if (!old) throw new Refusal('You do not have a milk plan yet.');
  await lockCurrent(ctx, old);
  const news = old.status !== status;
  const kind = status === 'ACTIVE' ? 'RESUMED' : status;
  const changes = [status === 'ACTIVE' ? 'Resumed' : status === 'PAUSED' ? 'Paused' : 'Stopped the plan'];
  const now = new Date().toISOString();
  await ref.update({ status, effective: P.effectiveFrom(), updatedAt: now, ...(news ? N.notice(old, kind, changes, now) : {}) });
  if (news) await alertAdmin(ctx, kind, old, changes);
  return {};
}

async function pausePlan(ctx) {
  const ref = ctx.db.collection('milk_plans').doc(ctx.uid);
  const old = (await ref.get()).data();
  if (!old) throw new Refusal('You do not have a milk plan yet.');
  const today = R.ist().date;
  let pauses = (old.pauses || []).filter((p) => p.to >= today);
  let changes = [];
  if (ctx.body.clear) {
    if (pauses.length) changes = ['Holidays removed'];
    pauses = [];
  } else {
    const { from, to } = ctx.body;
    if (!P.isDate(from) || !P.isDate(to) || to < from || to < today) throw new Refusal('Choose valid holiday dates.');
    if (pauses.length >= 6) throw new Refusal('Remove an earlier pause first.');
    pauses.push({ from, to });
    changes = [`Holiday ${N.day(from)} to ${N.day(to)}`];
  }
  await lockCurrent(ctx, old);
  const now = new Date().toISOString();
  await ref.update({ pauses, effective: P.effectiveFrom(), updatedAt: now, ...(changes.length ? N.notice(old, 'HOLIDAY', changes, now) : {}) });
  if (changes.length) await alertAdmin(ctx, 'HOLIDAY', old, changes);
  return { pauses };
}

async function cancelOrder(ctx) {
  const orderRef = ctx.db.collection('orders').doc(text(ctx.body.orderId, 128));
  const userRef = ctx.db.collection('users').doc(ctx.uid);
  return ctx.db.runTransaction(async (t) => {
    const [order, user] = await Promise.all([t.get(orderRef), t.get(userRef)]);
    const o = order.data();
    if (!o || o.customerId !== ctx.uid) throw new Refusal('Order not found.');
    if (o.orderStatus === 'CANCELLED') return {};
    if (!['PLACED', 'PREPARING'].includes(o.orderStatus) || o.packed) {
      throw new Refusal('This order is already packed and cannot be cancelled.');
    }
    const refund = o.paymentStatus === 'PAID' ? Number(o.totalAmount || 0) : 0;
    t.update(orderRef, {
      orderStatus: 'CANCELLED',
      status: refund > 0 ? 'Cancelled · refunded to wallet' : 'Cancelled',
      refundedAmount: refund,
      updatedAt: new Date().toISOString(),
    });
    if (refund > 0) moveWallet(t, ctx.db, user, ctx.uid, refund, `Refund: order #${o.orderNumber} cancelled`);
    return { refund };
  });
}

async function redeemCoins(ctx) {
  const userRef = ctx.db.collection('users').doc(ctx.uid);
  return ctx.db.runTransaction(async (t) => {
    const user = await t.get(userRef);
    const coins = Number(user.data()?.coins || 0);
    if (coins < R.MIN_REDEEM_COINS) throw new Refusal(`You need ${R.MIN_REDEEM_COINS} coins to redeem. You have ${coins}.`);
    const used = Math.floor(coins / R.COINS_PER_RUPEE_VALUE) * R.COINS_PER_RUPEE_VALUE;
    const rupees = used / R.COINS_PER_RUPEE_VALUE;
    moveWallet(t, ctx.db, user, ctx.uid, rupees, `${used} GD coins redeemed`, { coins: coins - used });
    return { rupees, coins: coins - used };
  });
}

async function savePushToken(ctx) {
  const token = String(ctx.body.token || '');
  if (!/^[A-Za-z0-9_:\-]{20,400}$/.test(token)) throw new Refusal('Invalid notification token.');
  const ref = ctx.db.collection('users').doc(ctx.uid);
  const tokens = ((await ref.get()).data()?.fcmTokens || []).filter((x) => x !== token);
  await ref.set({ fcmTokens: [...tokens, token].slice(-5) }, { merge: true });
  return {};
}

// ─── Rider ───

async function syncDay(ctx) {
  await staffOf(ctx, ['RIDER', 'WAREHOUSE', 'OPS']);
  await P.syncDeliveries(ctx.db);
  return {};
}

/** Rider finishes a milk stop: DELIVERED or CUSTOMER fault charge the wallet; DAIRY fault does not. */
async function completeDelivery(ctx) {
  const staff = await staffOf(ctx, ['RIDER']);
  const outcome = String(ctx.body.outcome);
  if (!['DELIVERED', 'FAILED_CUSTOMER', 'FAILED_DAIRY'].includes(outcome)) throw new Refusal('Unknown result.');
  const reason = text(ctx.body.reason, 200);
  if (outcome !== 'DELIVERED' && reason.length < 3) throw new Refusal('Write the reason.');
  const photo = photoOf(ctx.body.photo);
  const ref = ctx.db.collection('plan_deliveries').doc(text(ctx.body.deliveryId, 200));

  const result = await ctx.db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    const d = snap.data();
    if (!d) throw new Refusal('Delivery not found.');
    if (!ctx.isAdmin && d.riderId !== staff.staffDocId) throw new Refusal('This stop belongs to another rider.');
    if (d.status !== 'PENDING') return { already: true };
    if (d.date > R.ist().date) throw new Refusal('This delivery is for a later day.');
    const user = await t.get(ctx.db.collection('users').doc(d.customerId));
    const charge = outcome === 'FAILED_DAIRY' ? 0 : Math.min(d.amount, Number(user.data()?.walletBalance || 0));
    const balance = Number(user.data()?.walletBalance || 0) - charge;

    t.update(ref, {
      status: outcome,
      reason,
      photo,
      charged: charge,
      amountDue: outcome === 'FAILED_DAIRY' ? 0 : round2(d.amount - charge),
      completedAt: new Date().toISOString(),
    });
    if (charge > 0) {
      const what = d.items.map((i) => `${i.litres} L ${i.name}`).join(', ');
      const note = outcome === 'DELIVERED' ? 'Milk delivered' : 'Delivery not possible';
      moveWallet(t, ctx.db, user, d.customerId, -charge, `${note} ${d.date}: ${what}`, {
        coins: Number(user.data()?.coins || 0) + coinsFor(charge),
      });
    }
    if (outcome !== 'FAILED_DAIRY') {
      riderEarning(t, ctx.db, `plan_${ref.id}`, d.riderId, d.date, 'MILK_ROUND', d.litres * R.RIDER_PAY_PER_LITRE, { litres: d.litres });
    }
    return { customerId: d.customerId, balance, dayValue: d.amount, charged: charge };
  });

  if (!result.already && result.balance < result.dayValue) {
    await notifyLowWallet(ctx.db, result.customerId, round2(result.balance), result.dayValue);
  }
  return { charged: result.charged || 0 };
}

/** Rider delivers an instant order with the customer's code. */
async function completeOrder(ctx) {
  const staff = await staffOf(ctx, ['RIDER']);
  const ref = ctx.db.collection('orders').doc(text(ctx.body.orderId, 128));
  const secretRef = ctx.db.collection('order_secrets').doc(ref.id);
  const result = await ctx.db.runTransaction(async (t) => {
    const [orderSnap, secretSnap] = await Promise.all([t.get(ref), t.get(secretRef)]);
    const o = orderSnap.data();
    if (!o) throw new Refusal('Order not found.');
    if (!ctx.isAdmin && o.assignedRiderId !== staff.staffDocId) throw new Refusal('This order belongs to another rider.');
    if (o.orderStatus === 'DELIVERED') return {};
    if (o.orderStatus !== 'OUT_FOR_DELIVERY') throw new Refusal('Accept the order before delivering it.');
    // Cash on delivery: the rider confirms the cash is in hand, and it goes on the rider's cash balance.
    // (Decided by the payment method alone: the payment status is not trusted for this.)
    const cash = o.paymentMethod === 'COD';
    if (cash && ctx.body.cashCollected !== true) {
      throw new Refusal(`Collect ₹${round2(Number(o.totalAmount || 0))} in cash from the customer first, then confirm it.`);
    }
    // The customer's code is kept apart from the order, where riders cannot read or change it. Orders placed
    // before that change still carry it inside the order (staff can no longer change it there).
    const expected = String(secretSnap.data()?.code || o.otpCode || '');
    if (expected) {
      if (text(ctx.body.code, 8) !== expected) {
        throw new Refusal('That code does not match. Ask the customer to read it from their order screen.');
      }
    } else if (!ctx.isAdmin) {
      // No code on file is never a reason to skip the check: only the admin can complete such an order.
      throw new Refusal('This order has no doorstep code. Ask the admin to complete it.');
    }
    const userRef = ctx.db.collection('users').doc(o.customerId);
    const user = await t.get(userRef);
    const held = cash && o.assignedRiderId ? await Cash.balanceOf(t, ctx.db, o.assignedRiderId) : null;
    const now = new Date().toISOString();
    t.update(ref, {
      orderStatus: 'DELIVERED',
      status: 'Delivered ✓',
      deliveredAt: now,
      updatedAt: now,
      deliveryCodeVerified: expected ? 'VERIFIED' : 'ADMIN',
      ...(cash ? { paymentStatus: 'PAID' } : {}),
    });
    if (held) {
      Cash.move(t, ctx.db, held, {
        entryId: `cash_order_${ref.id}`,
        riderId: o.assignedRiderId,
        riderName: o.assignedRiderName,
        riderPhone: o.assignedRiderPhone,
        type: 'COLLECTED',
        change: round2(Number(o.totalAmount || 0)),
        orderId: ref.id,
        orderNumber: o.orderNumber,
        date: R.ist().date,
      });
    }
    if (user.exists) {
      t.update(userRef, { coins: Number(user.data().coins || 0) + coinsFor(Number(o.totalAmount || 0)) });
    }
    riderEarning(t, ctx.db, `order_${ref.id}`, o.assignedRiderId, R.ist().date, 'INSTANT', R.RIDER_PAY_INSTANT);
    return {};
  });
  // Delivered: the customer is told at once. Never changes the rider's answer, and never sent twice (_waAlerts.js).
  await A.onDelivered(ctx.db, ref.id);
  return result;
}

/** Rider cannot deliver an instant order. Money goes back only when it is the dairy's fault. */
async function failOrder(ctx) {
  const staff = await staffOf(ctx, ['RIDER']);
  const fault = String(ctx.body.fault);
  if (!['CUSTOMER', 'DAIRY'].includes(fault)) throw new Refusal('Choose whose fault it was.');
  const reason = text(ctx.body.reason, 200);
  if (reason.length < 3) throw new Refusal('Write the reason.');
  const photo = photoOf(ctx.body.photo);
  const ref = ctx.db.collection('orders').doc(text(ctx.body.orderId, 128));
  return ctx.db.runTransaction(async (t) => {
    const o = (await t.get(ref)).data();
    if (!o) throw new Refusal('Order not found.');
    if (!ctx.isAdmin && o.assignedRiderId !== staff.staffDocId) throw new Refusal('This order belongs to another rider.');
    if (o.orderStatus === 'FAILED') return {};
    if (o.orderStatus !== 'OUT_FOR_DELIVERY') throw new Refusal('Only an order on the way can be marked failed.');
    const user = await t.get(ctx.db.collection('users').doc(o.customerId));
    const refund = fault === 'DAIRY' && o.paymentStatus === 'PAID' ? Number(o.totalAmount || 0) : 0;
    t.update(ref, {
      orderStatus: 'FAILED',
      status: refund ? 'Not delivered · refunded to wallet' : 'Not delivered',
      failureReason: reason,
      failureFault: fault,
      proofPhotoUrl: photo,
      refundedAmount: refund,
      updatedAt: new Date().toISOString(),
    });
    if (refund > 0) moveWallet(t, ctx.db, user, o.customerId, refund, `Refund: order #${o.orderNumber} not delivered`);
    if (fault === 'CUSTOMER') {
      riderEarning(t, ctx.db, `order_${ref.id}`, o.assignedRiderId, R.ist().date, 'INSTANT', R.RIDER_PAY_INSTANT);
    }
    return { refund };
  });
}

// ─── Rider cash (cash on delivery) ───

const rupeeAmount = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || round2(amount) !== amount) throw new Refusal('Enter an amount in rupees.');
  return amount;
};

/** The warehouse (or the admin) records cash received from a rider: the rider's cash balance goes down by it. */
async function receiveRiderCash(ctx) {
  const staff = await staffOf(ctx, ['WAREHOUSE', 'OPS']);
  const riderId = text(ctx.body.riderId, 128);
  if (!/^[\w-]{1,128}$/.test(riderId)) throw new Refusal('Choose a rider.');
  const amount = rupeeAmount(ctx.body.amount);
  if (!(amount > 0) || amount > 500000) throw new Refusal('Enter the amount of cash received, in rupees.');
  const requestId = /^\d{13,20}$/.test(String(ctx.body.requestId || '')) ? String(ctx.body.requestId) : '';
  const entryId = requestId ? `dep_${riderId}_${requestId}` : ctx.db.collection(Cash.LEDGER).doc().id;
  const by = ctx.isAdmin
    ? 'Admin'
    : text((await ctx.db.collection('staff_credentials').doc(staff.staffDocId || '-').get()).data()?.name, 80) || 'Warehouse';
  return ctx.db.runTransaction(async (t) => {
    if ((await t.get(ctx.db.collection(Cash.LEDGER).doc(entryId))).exists) return { already: true };
    const held = await Cash.balanceOf(t, ctx.db, riderId);
    const owed = round2(Number(held.owed || 0));
    if (owed <= 0) throw new Refusal('This rider has no cash to hand over.');
    if (amount > owed + 0.001) throw new Refusal(`This rider has ₹${owed} to hand over, not ₹${amount}.`);
    const left = Cash.move(t, ctx.db, held, {
      entryId,
      riderId,
      type: 'DEPOSITED',
      change: -amount,
      note: text(ctx.body.note, 120),
      by,
      date: R.ist().date,
    });
    return { owed: left };
  });
}

/** Admin only: put right a mistake in a rider's cash balance (cash short, or an amount recorded wrongly). */
async function adjustRiderCash(ctx) {
  requireAdmin(ctx);
  const riderId = text(ctx.body.riderId, 128);
  if (!/^[\w-]{1,128}$/.test(riderId)) throw new Refusal('Choose a rider.');
  const change = rupeeAmount(ctx.body.amount);
  if (change === 0 || Math.abs(change) > 500000) throw new Refusal('Enter the amount to add (+) or take off (-).');
  const note = text(ctx.body.note, 120);
  if (note.length < 3) throw new Refusal('Write why the balance is being changed.');
  const rider = (await ctx.db.collection('staff_credentials').doc(riderId).get()).data();
  if (rider?.role !== 'RIDER') throw new Refusal('Choose a rider.');
  return ctx.db.runTransaction(async (t) => {
    const held = await Cash.balanceOf(t, ctx.db, riderId);
    if (round2(Number(held.owed || 0) + change) < 0) throw new Refusal('That would take the balance below ₹0.');
    const left = Cash.move(t, ctx.db, held, {
      entryId: ctx.db.collection(Cash.LEDGER).doc().id,
      riderId,
      riderName: text(rider.name, 80),
      riderPhone: text(rider.phone, 20),
      type: 'ADJUSTED',
      change,
      note,
      by: 'Admin',
      date: R.ist().date,
    });
    return { owed: left };
  });
}

// ─── Admin ───

async function assignRider(ctx) {
  requireAdmin(ctx);
  const planRef = ctx.db.collection('milk_plans').doc(text(ctx.body.customerId, 128));
  const riderId = text(ctx.body.riderId, 128);
  const rider = riderId ? (await ctx.db.collection('staff_credentials').doc(riderId).get()).data() : null;
  if (riderId && rider?.role !== 'RIDER') throw new Refusal('Choose a rider.');
  if (!(await planRef.get()).exists) throw new Refusal('Plan not found.');
  await planRef.update({ riderId, riderName: rider?.name || '', updatedAt: new Date().toISOString() });
  const pending = await ctx.db.collection('plan_deliveries').where('customerId', '==', planRef.id).where('status', '==', 'PENDING').get();
  for (const d of pending.docs) await d.ref.update({ riderId });
  await P.syncDeliveries(ctx.db);
  return {};
}

/** The listed plans have been looked at. A change made after the admin's screen loaded stays unseen. */
async function markPlansSeen(ctx) {
  requireAdmin(ctx);
  for (const item of (Array.isArray(ctx.body.items) ? ctx.body.items : []).slice(0, 200)) {
    const id = text(item?.customerId, 128);
    if (!id || id.includes('/')) continue;
    const ref = ctx.db.collection('milk_plans').doc(id);
    await ctx.db.runTransaction(async (t) => {
      const plan = (await t.get(ref)).data();
      if (plan?.adminUnseen && String(plan.adminNotice?.at) <= String(item.at)) t.update(ref, { adminUnseen: false });
    });
  }
  return {};
}

/** Send plan alerts to the phone or computer the admin is using now. */
async function saveAdminAlertToken(ctx) {
  requireAdmin(ctx);
  const token = String(ctx.body.token || '');
  if (!/^[A-Za-z0-9_:\-]{20,400}$/.test(token)) throw new Refusal('Invalid notification token.');
  const ref = ctx.db.collection('admin_alerts').doc('devices');
  const tokens = ((await ref.get()).data()?.tokens || []).filter((x) => x !== token);
  await ref.set({ tokens: [...tokens, token].slice(-10) }, { merge: true });
  return {};
}

async function creditCustomer(ctx) {
  requireAdmin(ctx);
  const amount = round2(Number(ctx.body.amount));
  const reason = text(ctx.body.reason, 200);
  const phone = normalizeIndianPhone(ctx.body.phone);
  const requestId = /^\d{13,20}$/.test(String(ctx.body.requestId)) ? String(ctx.body.requestId) : '';
  if (!phone) throw new Refusal('Enter the customer mobile number.');
  if (!(amount >= 1 && amount <= 5000)) throw new Refusal('Amount must be between ₹1 and ₹5,000.');
  if (reason.length < 3) throw new Refusal('Write the reason.');
  if (!requestId) throw new Refusal('Please try again.');
  const found = await ctx.db.collection('users').where('phone', '==', phone).get();
  const customers = found.docs.filter((d) => (d.data().role || 'CUSTOMER') === 'CUSTOMER');
  const match = customers.find((d) => d.id === `cust_${phone}`) || (customers.length === 1 ? customers[0] : null);
  if (!match) throw new Refusal(customers.length ? 'More than one record has this number. Check Firestore.' : 'No customer with this number.');
  const logRef = ctx.db.collection('admin_credits').doc(requestId);
  return ctx.db.runTransaction(async (t) => {
    const [log, user] = await Promise.all([t.get(logRef), t.get(match.ref)]);
    if (log.exists) return { balance: Number(user.data().walletBalance || 0) };
    const balance = moveWallet(t, ctx.db, user, match.id, amount, `Credit from GD Dairy: ${reason}`);
    t.create(logRef, { customerId: match.id, phone, amount, reason, by: ctx.uid, at: new Date().toISOString() });
    return { balance, name: user.data().name || '' };
  });
}

// Products & prices (admin panel). The admin edits the price list and publishes it; every publish is kept in
// catalog_history, and an earlier version can be put back.
async function catalogLimit(ctx) {
  const verdict = await passesLimits(ctx.db, [[`catalog_${ctx.uid}`, 60, 10 * 60 * 1000]]);
  if (verdict === 'limited') throw new Refusal('Too many changes in a short time. Please wait a few minutes.');
  if (verdict === 'error') throw new Refusal('Please try again in a moment.');
}

async function publishCatalog(ctx) {
  requireAdmin(ctx);
  await catalogLimit(ctx);
  return C.publish(ctx.db, { uid: ctx.uid, baseVersion: ctx.body.baseVersion, products: ctx.body.products, note: ctx.body.note });
}

async function restoreCatalog(ctx) {
  requireAdmin(ctx);
  await catalogLimit(ctx);
  return C.restore(ctx.db, { uid: ctx.uid, version: ctx.body.version, baseVersion: ctx.body.baseVersion, note: ctx.body.note });
}

// Staff & access (admin panel): makes every staff login agree with its staff record (finds the login by mobile number,
// links it, writes the access record), and optionally sets one person's password. See _staffAccess.js.
async function repairStaffAccessAction(ctx) {
  requireAdmin(ctx);
  const verdict = await passesLimits(ctx.db, [[`staff_repair_${ctx.uid}`, 40, 10 * 60 * 1000]]);
  if (verdict === 'limited') throw new Refusal('Too many repairs in a short time. Please wait a few minutes.');
  if (verdict === 'error') throw new Refusal('Please try again in a moment.');
  return S.repairStaffAccess({ staffId: ctx.body.staffId ? text(ctx.body.staffId, 128) : undefined, password: ctx.body.password });
}

// Draft invoices in Zoho Books for delivered orders and finished months of milk. See _zoho.js.
async function syncZohoInvoices(ctx) {
  requireAdmin(ctx);
  const verdict = await passesLimits(ctx.db, [[`zoho_${ctx.uid}`, 30, 10 * 60 * 1000]]);
  if (verdict === 'limited') throw new Refusal('Too many tries in a short time. Please wait a few minutes.');
  if (verdict === 'error') throw new Refusal('Please try again in a moment.');
  try {
    return await Z.syncInvoices(ctx.db);
  } catch (err) {
    if (String(err.message).startsWith('Zoho')) throw new Refusal(err.message);
    throw err;
  }
}

// WhatsApp campaigns (admin panel). The sending rules are in _whatsapp.js.
async function waLimit(ctx, name, max) {
  requireAdmin(ctx);
  const verdict = await passesLimits(ctx.db, [[`wa_${name}_${ctx.uid}`, max, 10 * 60 * 1000]]);
  if (verdict === 'limited') throw new Refusal('Too many tries in a short time. Please wait a few minutes.');
  if (verdict === 'error') throw new Refusal('Please try again in a moment.');
}

function campaignFrom(body) {
  const template = text(body.template, 80);
  const language = text(body.language, 10) || 'mr';
  const imageUrl = text(body.imageUrl, 300);
  const params = Array.isArray(body.params) ? body.params.slice(0, 5).map((p) => text(p, 200)) : [];
  if (!/^[a-z0-9_]{1,80}$/.test(template)) throw new Refusal('Template name: small letters, numbers and _ only, exactly as approved by Meta.');
  if (!/^[a-z]{2}(_[A-Z]{2})?$/.test(language)) throw new Refusal('Language code is like mr or en_US.');
  if (imageUrl && !/^https:\/\/\S+$/.test(imageUrl)) throw new Refusal('The picture address must start with https://');
  if (params.some((p) => !p)) throw new Refusal('Fill every blank of the template.');
  return { template, language, imageUrl, params };
}

async function waStatus(ctx) {
  await waLimit(ctx, 'status', 200);
  const today = W.istDate(Date.now());
  const [all, out, day, campaigns] = await Promise.all([
    ctx.db.collection('wa_contacts').where('optedOut', '==', false).count().get(),
    ctx.db.collection('wa_contacts').where('optedOut', '==', true).count().get(),
    ctx.db.collection('wa_days').doc(today).get(),
    ctx.db.collection('wa_campaigns').orderBy('createdAt', 'desc').limit(20).get(),
  ]);
  return {
    webhookSeen: await W.webhookSeen(ctx.db), undelivered: day.data()?.undelivered || 0, lastCode: day.data()?.lastCode || 0,
    missing: W.missingSettings(), cap: Number(process.env.WHATSAPP_DAILY_CAP) || 0, sentToday: day.data()?.count || 0,
    contacts: all.data().count, optedOut: out.data().count, campaigns: campaigns.docs.map((d) => ({ id: d.id, ...d.data() })),
    // Order alerts (see _waAlerts.js). A problem here must not hide the campaigns.
    alerts: await A.summary(ctx.db).catch((err) => {
      console.error('alert summary failed:', err.code || err.message);
      return null;
    }),
  };
}

async function waAddContacts(ctx) {
  await waLimit(ctx, 'add', 100);
  const list = Array.isArray(ctx.body.contacts) ? ctx.body.contacts : [];
  const source = text(ctx.body.source, 120);
  if (ctx.body.consent !== true || source.length < 5) throw new Refusal('Confirm that these people agreed, and write how they agreed.');
  if (!list.length || list.length > 200) throw new Refusal('Send between 1 and 200 numbers at a time.');
  const result = await W.addContacts(ctx.db, { list, source, tag: text(ctx.body.tag, 30), by: ctx.uid }, normalizeIndianPhone);
  if (result.limit) throw new Refusal(`Only ${result.limit} numbers can be added in a day. Add the rest tomorrow.`);
  return result;
}

async function waOptOut(ctx) {
  await waLimit(ctx, 'optout', 100);
  const phone = normalizeIndianPhone(ctx.body.phone);
  if (!phone) throw new Refusal('Enter a mobile number.');
  await W.setOptOut(ctx.db, phone, true, 'removed by admin');
  return {};
}

async function waTest(ctx) {
  await waLimit(ctx, 'test', 5);
  if (W.missingSettings().length) throw new Refusal('WhatsApp is not set up on the server.');
  const phone = normalizeIndianPhone(ctx.body.phone);
  if (!phone) throw new Refusal('Enter your own mobile number for the test.');
  if ((await ctx.db.collection('wa_contacts').doc(phone).get()).data()?.optedOut) throw new Refusal('That number asked to stop.');
  if (!(await W.reserve(ctx.db, W.istDate(Date.now()), Number(process.env.WHATSAPP_DAILY_CAP), 1))) throw new Refusal("Today's limit is reached.");
  const r = await W.sendTemplate({ env: process.env, fetcher: fetch }, phone, campaignFrom(ctx.body), 'Test');
  if (r.result !== 'sent') throw new Refusal(`Not sent: ${r.message || 'no clear answer from WhatsApp'}`);
  return {};
}

// Order alerts on WhatsApp (Admin → WhatsApp). The sending rules are in _waAlerts.js.
async function waAlertsSave(ctx) {
  await waLimit(ctx, 'alerts', 60);
  const b = ctx.body;
  const adminPhone = b.adminPhone ? normalizeIndianPhone(b.adminPhone) : '';
  if (b.adminPhone && !adminPhone) throw new Refusal('Enter the admin WhatsApp number as a 10-digit mobile number.');
  if (b.adminNewOrder === true && !adminPhone) throw new Refusal('Enter the admin WhatsApp number to turn on new-order alerts.');
  const names = {};
  for (const kind of A.KINDS) {
    names[kind] = text(b.names?.[kind], 80) || A.NAMES[kind];
    if (!A.NAME_OK.test(names[kind])) throw new Refusal('Template names: small letters, numbers and _ only, exactly as approved by Meta.');
  }
  const ids = {};
  for (const kind of A.KINDS) {
    ids[kind] = text(b.ids?.[kind], 12) || A.IDS[kind];
    if (!A.ID_OK.test(ids[kind])) throw new Refusal('Template ids are the numbers shown for each template in Fast2SMS.');
  }
  const adminLanguage = 'en';
  const customerLanguage = 'en'; // only the English templates exist at Fast2SMS
  const on = (v) => v === true;
  const next = {
    adminPhone, adminNewOrder: on(b.adminNewOrder), customerPacked: on(b.customerPacked), customerCode: on(b.customerCode),
    customerDelivered: on(b.customerDelivered), marathi: false, names, ids, adminLanguage, customerLanguage,
  };
  // Customers agree to the messages in the notice at checkout, shown only while a customer message is on. So the time they
  // were switched on is kept (a save that leaves them on keeps it; off and on again starts it afresh), and an order placed
  // before it is not messaged.
  const anyCustomer = (x) => x.customerPacked || x.customerCode || x.customerDelivered;
  const was = await A.readSettings(ctx.db);
  next.customerSince = !anyCustomer(next) ? '' : anyCustomer(was) && was.customerSince ? was.customerSince : new Date().toISOString();
  await A.saveSettings(ctx.db, next, ctx.uid);
  return { alerts: await A.summary(ctx.db) };
}

// Sends the four messages once, with made-up details, to the admin's saved number only.
async function waAlertsTest(ctx) {
  await waLimit(ctx, 'alerttest', 3);
  if (A.missing().length) throw new Refusal('WhatsApp is not set up on the server.');
  if (!(await A.readSettings(ctx.db)).adminPhone) throw new Refusal('Save the admin WhatsApp number first.');
  return { results: await A.sendTest(ctx.db) };
}

// An order has been packed: the warehouse (and, as a back-up, the rider who takes it) asks for the customer's messages.
// The server checks the order really is packed and sends each message once, so asking again does no harm.
async function notifyPacked(ctx) {
  await staffOf(ctx, ['RIDER', 'WAREHOUSE', 'OPS']);
  const orderId = text(ctx.body.orderId, 128);
  if (!orderId) throw new Refusal('Order not found.');
  return { alerts: await A.onPacked(ctx.db, orderId) };
}

async function waCreateCampaign(ctx) {
  await waLimit(ctx, 'create', 30);
  const name = text(ctx.body.name, 60);
  const date = text(ctx.body.date, 10) || W.istDate(Date.now());
  if (name.length < 3) throw new Refusal('Give the campaign a name.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < W.istDate(Date.now())) throw new Refusal('Choose today or a later date.');
  const ref = ctx.db.collection('wa_campaigns').doc();
  await ref.set({
    name, ...campaignFrom(ctx.body), tag: text(ctx.body.tag, 30), repeat: ctx.body.repeat === 'weekly' ? 'weekly' : 'once',
    nextRunDate: date, status: 'PAUSED', cursor: '', sent: 0, failed: 0, skipped: 0, createdAt: new Date().toISOString(), by: ctx.uid,
  });
  return { id: ref.id };
}

async function waSetCampaign(ctx) {
  await waLimit(ctx, 'set', 60);
  const status = ['ACTIVE', 'PAUSED'].includes(ctx.body.status) ? ctx.body.status : '';
  const ref = ctx.db.collection('wa_campaigns').doc(text(ctx.body.id, 128));
  const c = (await ref.get()).data();
  if (!c || !status || c.status === 'DONE') throw new Refusal('This campaign cannot be changed.');
  await ref.update({ status, lastProblem: '' });
  return {};
}

async function waSend(ctx) {
  await waLimit(ctx, 'send', 100);
  return W.runCampaign(ctx.db, text(ctx.body.id, 128), { budgetMs: 35000 });
}

const ACTIONS = {
  WA_STATUS: waStatus,
  WA_ADD_CONTACTS: waAddContacts,
  WA_OPT_OUT: waOptOut,
  WA_TEST: waTest,
  WA_CREATE_CAMPAIGN: waCreateCampaign,
  WA_SET_CAMPAIGN: waSetCampaign,
  WA_SEND: waSend,
  WA_ALERTS_SAVE: waAlertsSave,
  WA_ALERTS_TEST: waAlertsTest,
  NOTIFY_PACKED: notifyPacked,
  SYNC_ZOHO_INVOICES: syncZohoInvoices,
  REPAIR_STAFF_ACCESS: repairStaffAccessAction,
  PUBLISH_CATALOG: publishCatalog,
  RESTORE_CATALOG: restoreCatalog,
  STORE_STATUS: storeStatus,
  RECORD_REFERRAL: recordReferral,
  SAVE_PLAN: savePlan,
  SET_PLAN_STATUS: setPlanStatus,
  PAUSE_PLAN: pausePlan,
  CANCEL_ORDER: cancelOrder,
  REDEEM_COINS: redeemCoins,
  SAVE_PUSH_TOKEN: savePushToken,
  SYNC_DAY: syncDay,
  COMPLETE_DELIVERY: completeDelivery,
  COMPLETE_ORDER: completeOrder,
  FAIL_ORDER: failOrder,
  RECEIVE_RIDER_CASH: receiveRiderCash,
  ADJUST_RIDER_CASH: adjustRiderCash,
  ASSIGN_RIDER: assignRider,
  CREDIT_CUSTOMER: creditCustomer,
  MARK_PLANS_SEEN: markPlansSeen,
  SAVE_ADMIN_ALERT_TOKEN: saveAdminAlertToken,
};

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (!(await passesAppCheck(req, res))) return;
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method Not Allowed' });

  const header = String(req.headers.authorization || '');
  const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!idToken) return res.status(401).json({ success: false, error: 'Authentication required.' });

  try {
    const { adminAuth, adminDb } = getFirebaseAdmin();
    let decoded;
    try {
      decoded = await adminAuth.verifyIdToken(idToken, true);
    } catch {
      return res.status(401).json({ success: false, error: 'Please sign in again.' });
    }
    const body = req.body || {};
    const action = Object.prototype.hasOwnProperty.call(ACTIONS, body.action) ? ACTIONS[body.action] : null;
    if (!action) return res.status(400).json({ success: false, error: 'Please refresh the page and try again.' });

    // Milk plans charge the milk prices in the live price list, so they are brought up to date first.
    // (Kept in memory for 20 seconds: a plan price does not need to be fresher than that.)
    try {
      await C.refreshPlanPrices(adminDb);
    } catch (err) {
      // Never stops an unrelated action: the milk prices already in memory (or in the code) stay in force.
      console.error('plan prices not refreshed:', err.code || err.message);
    }

    const emailPhone = /^(\d{10})@customer\.gddairy\.in$/.exec(decoded.email || '')?.[1];
    const result = await action({
      db: adminDb,
      uid: decoded.uid,
      phone: normalizeIndianPhone(decoded.phone_number || emailPhone),
      isAdmin:
        decoded.email === ADMIN_EMAIL && decoded.email_verified === true && decoded.firebase?.sign_in_provider === 'password',
      body,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    if (err instanceof Refusal) {
      return res.status(400).json({ success: false, error: err.message, ...(err.code ? { code: err.code } : {}), ...(err.shortfall ? { shortfall: err.shortfall } : {}) });
    }
    console.error('ops failed:', req.body?.action, err.code || err.message);
    return res.status(500).json({ success: false, error: 'The server could not complete this. Please try again.' });
  }
};

module.exports.savePlanFor = savePlanFor;
