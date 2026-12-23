// Optional low-wallet notifications (Firebase Cloud Messaging, free plan).
// Needs NEXT_PUBLIC_FCM_VAPID_KEY: Firebase console → Project settings → Cloud Messaging →
// Web Push certificates. Without it the button is hidden and only the in-app banner shows.
import { app } from './firebase';
import { callOps } from './ops';

const VAPID_KEY = process.env.NEXT_PUBLIC_FCM_VAPID_KEY || '';

export function pushState(): 'unavailable' | 'on' | 'off' | 'blocked' {
  if (!VAPID_KEY || typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return 'unavailable';
  return Notification.permission === 'granted' ? 'on' : Notification.permission === 'denied' ? 'blocked' : 'off';
}

export async function enablePush(): Promise<string> {
  try {
    if ((await Notification.requestPermission()) !== 'granted') return 'Notifications were not allowed.';
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    if (!(await isSupported())) return 'This phone browser cannot receive notifications.';
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
    const res = await callOps('SAVE_PUSH_TOKEN', { token });
    return res.success ? '' : res.error || 'Could not turn on notifications.';
  } catch {
    return 'Could not turn on notifications on this phone.';
  }
}

// ─── Milk plan alerts for the admin ───
// 'push': arrive even when the page is closed (needs the key above). 'open-only': only while the admin page is open.

const ADMIN_ALERTS = 'gd_admin_alerts'; // what this device was last set to: 'push' or 'open-only'

export type AdminAlertState = 'unsupported' | 'blocked' | 'off' | 'open-only' | 'push';

export function adminAlertState(): AdminAlertState {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const saved = localStorage.getItem(ADMIN_ALERTS);
  if (Notification.permission !== 'granted' || !saved) return 'off';
  // Once the key has been added, a device set up without it is asked to turn alerts on again.
  if (saved !== 'push') return VAPID_KEY ? 'off' : 'open-only';
  return 'push';
}

export async function enableAdminAlerts(): Promise<string> {
  try {
    if ((await Notification.requestPermission()) !== 'granted') return 'Notifications were not allowed.';
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    if (!VAPID_KEY) {
      localStorage.setItem(ADMIN_ALERTS, 'open-only');
      return '';
    }
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    if (!(await isSupported())) return 'This browser cannot receive alerts while closed.';
    const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
    const res = await callOps('SAVE_ADMIN_ALERT_TOKEN', { token });
    if (!res.success) return res.error || 'Could not turn on alerts.';
    localStorage.setItem(ADMIN_ALERTS, 'push');
    return '';
  } catch {
    return 'Could not turn on alerts on this device.';
  }
}

/** A notification made by the open page, for a device with no push registration. */
export async function showAdminAlert(title: string, body: string, tag: string) {
  if (adminAlertState() !== 'open-only') return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.showNotification(title, { body, tag, icon: '/icon-192.png' });
  } catch {
    // The message inside the page still shows.
  }
}
