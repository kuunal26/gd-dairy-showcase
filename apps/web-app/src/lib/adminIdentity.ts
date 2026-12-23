// The one account allowed into the admin panel. firestore.rules (isAdmin) must match.
// Only the email lives in code; the password is checked by Firebase Auth.
export const ADMIN_EMAIL = 'owner@example.com';

export function isAdminEmail(email: string | null | undefined): boolean {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL;
}
