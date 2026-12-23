import { AppUser, UserRole, COL_USERS, COL_STAFF_CREDENTIALS } from './models';
import { auth, db } from './firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';

export const SESSION_STORAGE_KEY = 'gddairy_session';

export async function loginWithPhoneAndPassword(
  phoneOrEmail: string,
  password: string,
  requiredRole?: UserRole
): Promise<AppUser> {
  const clean = phoneOrEmail.trim();
  const cleanDigits = clean.replace(/\D/g, '').slice(-10);
  const authEmail = clean.includes('@')
    ? clean.toLowerCase()
    : /^[6-9]\d{9}$/.test(cleanDigits)
    ? `${cleanDigits}@staff.gddairy.in`
    : '';

  if (!authEmail || !password) {
    throw new Error('Valid registered mobile/email and password are required.');
  }

  const cred = await signInWithEmailAndPassword(auth, authEmail, password);
  const uid = cred.user.uid;

  // Check Firestore staff_credentials for role + active status
  if (requiredRole && requiredRole !== 'CUSTOMER') {
    let snap = await getDocs(
      query(collection(db, COL_STAFF_CREDENTIALS), where('authEmail', '==', authEmail))
    );
    if (snap.empty) {
      snap = await getDocs(
        query(collection(db, COL_STAFF_CREDENTIALS), where('authUid', '==', uid))
      );
    }
    if (snap.empty) {
      await signOut(auth);
      throw new Error(`No ${requiredRole.toLowerCase()} record found for +91 ${cleanDigits}.`);
    }

    const match = snap.docs.find((d) => {
      const data = d.data();
      return data.role === requiredRole && data.status !== 'SUSPENDED';
    });

    if (!match) {
      await signOut(auth);
      throw new Error(`This account is suspended or not authorized for the ${requiredRole} portal.`);
    }

    const data = match.data();
    return {
      id: match.id,
      name: data.name,
      phone: data.phone,
      email: data.email || authEmail,
      role: data.role as UserRole,
      walletBalance: 0,
      meta: {
        referralCode: data.referralCode,
        authUid: uid,
      },
    };
  }

  // Fallback check user document
  const userSnap = await getDoc(doc(db, COL_USERS, uid));
  if (userSnap.exists()) {
    const uData = userSnap.data() as AppUser;
    if (requiredRole && uData.role !== requiredRole) {
      await signOut(auth);
      throw new Error(`Account is not authorized for ${requiredRole}.`);
    }
    return { ...uData, id: uid };
  }

  await signOut(auth);
  throw new Error('User profile not found in database.');
}

export function getStoredSession(): AppUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppUser;
  } catch {
    return null;
  }
}

export function saveSession(user: AppUser | null): void {
  if (typeof window === 'undefined') return;
  if (!user) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
}

export async function signOutFullSession(): Promise<void> {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    window.sessionStorage.removeItem('gddairy_admin_token');
  }
  try {
    await signOut(auth);
  } catch {
    // Non-fatal
  }
}

export async function signUpCustomerEmail(
  name: string,
  phone: string,
  email: string,
  pass: string
): Promise<AppUser> {
  const cleanPhone = phone.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit Indian mobile number.');
  }
  if (!email.includes('@') || pass.length < 6) {
    throw new Error('Valid email and password (minimum 6 characters) are required.');
  }

  const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), pass);
  const uid = cred.user.uid;

  const newUser: AppUser = {
    id: uid,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: cleanPhone,
    role: 'CUSTOMER',
    walletBalance: 0,
    hasCompletedOnboarding: false,
    createdAt: new Date().toISOString(),
  };

  await setDoc(doc(db, COL_USERS, uid), newUser, { merge: true });
  return newUser;
}
