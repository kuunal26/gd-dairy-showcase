import { auth } from './firebase';
import { appCheckHeader } from './appCheck';

const URL = 'https://YOUR-SERVER.vercel.app/api/ops';

export type OpsResult = { success: boolean; error?: string; [key: string]: any };

/** Calls a server action (milk plans, deliveries, cancellations, coins, admin). */
export async function callOps(action: string, body: Record<string, unknown> = {}): Promise<OpsResult> {
  const user = auth.currentUser;
  if (!user) return { success: false, error: 'Please sign in again.' };
  try {
    const res = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}`, ...(await appCheckHeader()) },
      body: JSON.stringify({ ...body, action }),
    });
    const data = await res.json();
    return res.ok && data.success
      ? data
      : { success: false, error: data.error || 'Something went wrong. Try again.', code: data.code, shortfall: data.shortfall };
  } catch {
    return { success: false, error: 'Could not reach the server. Check your internet and try again.' };
  }
}

export const newRequestId = () => `${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
