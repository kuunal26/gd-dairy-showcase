// A wallet top-up made from "Save plan" carries the plan with it. Once the money is in the wallet the plan is
// started here, whether the customer comes back to the app or only Cashfree's notice arrives. Each payment
// starts its plan at most once, so a repeated notice can never restart a plan the customer has since stopped.
const { Refusal } = require('./_orders');
const { savePlanFor } = require('./ops');

// If whoever took the job died half way, another may take it after this long.
const TAKEN_MS = 60 * 1000;

/**
 * Returns {} for a payment with no plan attached, { planSaved: true }, { planSaved: false, planError } when the
 * plan was refused (the money stays in the wallet), or { planPending: true } while the other caller is saving it.
 */
async function startPaidPlan({ adminDb, orderId, uid, phone }) {
  const ref = adminDb.collection('pending_payments').doc(String(orderId));
  const job = await adminDb.runTransaction(async (t) => {
    const saved = (await t.get(ref)).data();
    if (!saved || saved.uid !== uid || !saved.plan) return { answer: {} };
    if (saved.planState === 'SAVED') return { answer: { planSaved: true } };
    if (saved.planState === 'REFUSED') return { answer: { planSaved: false, planError: saved.planError } };
    if (saved.planState === 'SAVING' && Date.now() - Date.parse(saved.planAt) < TAKEN_MS) return { answer: { planPending: true } };
    t.update(ref, { planState: 'SAVING', planAt: new Date().toISOString() });
    return { plan: saved.plan };
  });
  if (!job.plan) return job.answer;

  try {
    const current = (await adminDb.collection('milk_plans').doc(uid).get()).data();
    // A plan that is already running is never replaced by the one attached to a payment.
    if (!current || current.status === 'CANCELLED') await savePlanFor({ db: adminDb, uid, phone, plan: job.plan });
    await ref.update({ planState: 'SAVED' });
    return { planSaved: true };
  } catch (err) {
    if (!(err instanceof Refusal)) {
      await ref.update({ planState: '' }).catch(() => {}); // free it for the next try
      throw err;
    }
    await ref.update({ planState: 'REFUSED', planError: err.message });
    return { planSaved: false, planError: err.message };
  }
}

module.exports = { startPaidPlan };
