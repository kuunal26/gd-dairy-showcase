import { auth } from './firebase';
import { appCheckHeader } from './appCheck';
import { getLang } from './i18n';

const WALLET_ACTION_URL = 'https://YOUR-SERVER.vercel.app/api/wallet-action';

export interface WalletOperationResult {
  success: boolean;
  newBalance: number;
  transactionId?: string;
  alreadyCredited?: boolean;
  orderId?: string;
  error?: string;
  /** A short word the app can act on, such as PRICE_CHANGED (reload the prices). */
  code?: string;
  /** For a top-up made from "Save plan": whether the server has started the plan. */
  planSaved?: boolean;
  planError?: string;
  planPending?: boolean;
}

async function callWalletAction(payload: Record<string, unknown>): Promise<WalletOperationResult> {
  const user = auth.currentUser;
  if (!user) {
    return { success: false, newBalance: 0, error: 'Please sign in to perform wallet transactions.' };
  }
  const idToken = await user.getIdToken();
  const res = await fetch(WALLET_ACTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
      ...(await appCheckHeader()),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    return {
      success: false,
      newBalance: 0,
      error: data.error || 'Wallet operation failed.',
      code: typeof data.code === 'string' ? data.code : undefined,
    };
  }
  return {
    success: true,
    newBalance: Number(data.newBalance || 0),
    orderId: data.orderId,
    transactionId: data.transactionId,
    alreadyCredited: Boolean(data.alreadyCredited),
    planSaved: typeof data.planSaved === 'boolean' ? data.planSaved : undefined,
    planError: typeof data.planError === 'string' ? data.planError : undefined,
    planPending: data.planPending === true,
  };
}

/**
 * Top up prepaid customer wallet (strictly verified server-side against Cashfree PG)
 */
export async function creditWallet(
  _customerId: string,
  amount: number,
  _description: string,
  paymentId?: string
): Promise<WalletOperationResult> {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { success: false, newBalance: 0, error: 'Credit amount must be positive' };
  }
  const cleanPaymentId = String(paymentId || '').trim();
  if (!cleanPaymentId || cleanPaymentId.startsWith('SIM_CF_')) {
    return { success: false, newBalance: 0, error: 'Verified payment transaction ID is required' };
  }

  try {
    return await callWalletAction({
      action: 'CREDIT_CASHFREE',
      orderId: cleanPaymentId,
    });
  } catch (err: any) {
    console.error('creditWallet error:', err);
    return { success: false, newBalance: 0, error: err?.message || 'Unable to verify wallet recharge.' };
  }
}

export interface ServerOrderRequest {
  items: { productId: string; unit: string; quantity: number }[];
  address: string;
  slot: string;
  paymentMethod: 'WALLET' | 'UPI_CASHFREE' | 'COD';
  paymentReference?: string;
  customerName?: string;
  location?: { lat: number; lng: number; area: string };
  etaMinutes?: number;
  /** One per checkout attempt; the server makes at most one wallet order for it. */
  requestId?: string;
  /** GPS pin of the doorstep, if the customer captured one. */
  pin?: { lat: number; lng: number } | null;
  /** The total the screen showed. A wallet order is refused if the server's prices moved since. */
  expectedTotal?: number;
}

/**
 * Places a paid order. The server sets the prices, takes the payment and creates the order together,
 * so money is never taken without an order and an order is never made without money.
 */
export async function placeServerOrder(order: ServerOrderRequest): Promise<WalletOperationResult> {
  try {
    // The language of the screen goes with the order: the WhatsApp messages about it follow it.
    return await callWalletAction({ action: 'PLACE_ORDER', lang: getLang(), ...order });
  } catch (err: any) {
    console.error('placeServerOrder error:', err);
    return { success: false, newBalance: 0, error: 'Could not reach the server. Check your internet and try again.' };
  }
}
