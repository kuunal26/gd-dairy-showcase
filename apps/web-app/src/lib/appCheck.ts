// Bot protection: Firebase App Check with reCAPTCHA Enterprise. It is OFF while SITE_KEY is empty.
// To switch it on see HANDOVER.md, "Bot protection".
import type { FirebaseApp } from 'firebase/app';
import { initializeAppCheck, getToken, ReCaptchaEnterpriseProvider, type AppCheck } from 'firebase/app-check';

// Public, like the other Firebase settings: the reCAPTCHA Enterprise key made for gddairy.in.
const SITE_KEY: string = '';

/** True once a key is set: screens then show the reCAPTCHA note Google asks for. */
export const botCheckOn = SITE_KEY !== '';

const checks = new Map<string, AppCheck>();

/** Attach bot protection to a Firebase app, once. Does nothing on the server or without a key. */
export function protectApp(app: FirebaseApp) {
  if (typeof window === 'undefined' || !SITE_KEY || checks.has(app.name)) return;
  try {
    checks.set(app.name, initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(SITE_KEY), isTokenAutoRefreshEnabled: true }));
  } catch (err) {
    console.warn('Bot protection could not start:', err);
  }
}

/** The header our own server reads. Empty when bot protection is off or the check could not be done. */
export async function appCheckHeader(): Promise<Record<string, string>> {
  const check = checks.get('[DEFAULT]');
  if (!check) return {};
  try {
    return { 'X-Firebase-AppCheck': (await getToken(check)).token };
  } catch {
    return {};
  }
}
