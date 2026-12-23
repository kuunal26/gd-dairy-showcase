import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import { db, auth as mainAuth } from './firebase';
import { callOps } from './ops';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  COL_STAFF_CREDENTIALS,
  COL_MARKETING_LEADS,
  COL_MARKETING_REGISTRATIONS,
  COL_USERS,
  StaffAccount,
  AppUser,
  MarketingLead,
  MarketingRegistrationRecord,
  LeadStatus,
} from './models';
import { protectApp } from './appCheck';

export const DEFAULT_STAFF_ROSTER: StaffAccount[] = [];

export const COL_REFERRAL_CODES = 'referral_codes';

/** Admin-only store of staff login passwords, so admin can see and reset them in one click. */
export const COL_STAFF_SECRETS = 'staff_secrets';

/** A separate Firebase app so admin can create or update a staff login without signing admin out. */
function staffProvisionerAuth() {
  const appName = 'staffProvisioner';
  const secondaryApp = getApps().some((a) => a.name === appName)
    ? getApp(appName)
    : initializeApp(getApp().options, appName);
  protectApp(secondaryApp);
  const secondaryAuth = getAuth(secondaryApp);
  const emu = (mainAuth as any).emulatorConfig;
  if (emu && !(secondaryAuth as any).emulatorConfig) {
    connectAuthEmulator(secondaryAuth, `${emu.protocol}://${emu.host}${emu.port ? `:${emu.port}` : ''}`, { disableWarnings: true });
  }
  return secondaryAuth;
}

/** Reads the saved password for a staff member (admin only). */
export async function getStaffSavedPassword(staffId: string): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, COL_STAFF_SECRETS, staffId));
    return snap.exists() ? String(snap.data().password || '') || null : null;
  } catch {
    return null;
  }
}

async function provisionStaffFirebaseAuth(phone10: string, plainPassword: string): Promise<string | undefined> {
  const cleanPhone = (phone10 || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanPhone) || !plainPassword || plainPassword.length < 6) {
    return undefined;
  }
  const secondaryAuth = staffProvisionerAuth();
  const authEmail = `${cleanPhone}@staff.gddairy.in`;

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, plainPassword);
    return cred.user.uid;
  } catch (err: any) {
    if (err?.code === 'auth/email-already-in-use') {
      return undefined;
    }
    throw err;
  } finally {
    try {
      await fbSignOut(secondaryAuth);
    } catch {
      // Ignore secondary cleanup error
    }
  }
}

async function syncPublicReferralDoc(staff: StaffAccount): Promise<void> {
  if (staff.role !== 'MARKETING' || !staff.referralCode) return;
  const code = staff.referralCode.trim().toUpperCase();
  if (!code) return;
  try {
    await setDoc(
      doc(db, COL_REFERRAL_CODES, code),
      {
        code,
        staffId: staff.id,
        affiliateName: staff.name,
        role: 'MARKETING',
        active: staff.status !== 'SUSPENDED',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Could not sync public referral code lookup:', err);
  }
}

/**
 * Fetch all staff accounts from Firestore (clean; never auto-seeds dummy staff).
 */
export async function getStaffAccounts(): Promise<StaffAccount[]> {
  try {
    const snap = await getDocs(collection(db, COL_STAFF_CREDENTIALS));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ ...d.data(), id: d.id, password: '' } as StaffAccount));
    }
    return [];
  } catch (err) {
    console.error('Failed to get staff accounts:', err);
    return [];
  }
}

/**
 * Listen to real-time updates for staff accounts.
 */
export function subscribeStaffAccounts(
  callback: (accounts: StaffAccount[]) => void
): () => void {
  const updateAccounts = (firestoreAccounts: StaffAccount[] = []) => {
    const combined = [...firestoreAccounts]
      .filter((s) => Boolean(s?.phone && s?.role))
      .map((s) => ({ ...s, password: '' }))
      .sort((a, b) => (b.assignedAt || '').localeCompare(a.assignedAt || ''));
    callback(combined);
  };

  getDocs(collection(db, COL_STAFF_CREDENTIALS))
    .then((snap) => {
      updateAccounts(snap.docs.map((d) => ({ ...d.data(), id: d.id } as StaffAccount)));
    })
    .catch(() => updateAccounts([]));

  const unsubFirestore = onSnapshot(
    collection(db, COL_STAFF_CREDENTIALS),
    (snap) => {
      const accounts = snap.docs.map((d) => ({ ...d.data(), id: d.id } as StaffAccount));
      updateAccounts(accounts);
    },
    (err) => {
      console.warn('Firestore snapshot notice:', err);
      updateAccounts([]);
    }
  );

  return () => {
    unsubFirestore();
  };
}

/** What the server found when it checked staff logins and their access records. */
export interface StaffAccessReport {
  checked: number;
  fixed: number;
  fixedNames: string[];
  /** kind: bad-phone, bad-role, no-login, shared-number or login-taken; problem: the reason in plain words. */
  problems: { id: string; name: string; phone: string; kind: string; problem: string }[];
}

/**
 * Asks the server to make staff logins agree with their staff records: it finds each person's login (by mobile
 * number), links it to the record, writes the access record the database checks ("Access not set up" appears when
 * that record is missing) and, when a password is given (one person only), sets it, making the login first when there
 * is none. Safe to repeat. Admin only.
 */
export async function repairStaffAccess(
  opts: { staffId?: string; password?: string } = {}
): Promise<{ ok: true; report: StaffAccessReport } | { ok: false; error: string }> {
  const res = await callOps('REPAIR_STAFF_ACCESS', { staffId: opts.staffId, password: opts.password });
  if (!res.success) return { ok: false, error: res.error || 'Could not check staff access. Try again.' };
  return {
    ok: true,
    report: {
      checked: Number(res.checked) || 0,
      fixed: Number(res.fixed) || 0,
      fixedNames: Array.isArray(res.fixedNames) ? res.fixedNames.map(String) : [],
      problems: Array.isArray(res.problems) ? res.problems : [],
    },
  };
}

/** Sets (or changes) one person's password; the server makes the login first when there is none. */
export async function setStaffPassword(staffId: string, password: string): Promise<{ ok: boolean; problem?: string }> {
  const out = await repairStaffAccess({ staffId, password });
  if (!out.ok) return { ok: false, problem: out.error };
  const p = out.report.problems.find((x) => x.id === staffId);
  return p ? { ok: false, problem: p.problem } : { ok: true };
}

export interface StaffSaveResult {
  /** The staff record itself was saved. */
  saved: boolean;
  /** The login and its access record are in order, so this person can sign in. */
  accessOk: boolean;
  /** When access is not in order: why, in plain words. */
  problem?: string;
}

/**
 * Admin assigns a new staff account or edits an existing one. The record is saved from here; the login (Firebase
 * Authentication, <phone>@staff.gddairy.in), its link to the record, its access record and the password are done by
 * the server, which reports anything it could not do. The admin is never left thinking a person can sign in when
 * their app would say "Access not set up".
 */
export async function saveStaffAccount(staff: StaffAccount): Promise<StaffSaveResult> {
  const cleanPhone = normalizePhone10(staff.phone);
  const staffId = staff.id || `staff_${staff.role.toLowerCase()}_${Date.now()}`;
  const rawPassword = (staff.password || '').trim();
  try {
    const { password: _omittedPassword, ...safeStaff } = staff;
    const payload: Record<string, any> = {
      ...safeStaff,
      id: staffId,
      phone: cleanPhone || staff.phone,
      updatedAt: new Date().toISOString(),
    };
    if (cleanPhone && /^[6-9]\d{9}$/.test(cleanPhone)) {
      payload.authEmail = `${cleanPhone}@staff.gddairy.in`;
      payload.e164Phone = `+91${cleanPhone}`;
    }
    if (staff.referralCode) {
      payload.referralCode = staff.referralCode.trim().toUpperCase();
    }
    await setDoc(
      doc(db, COL_STAFF_CREDENTIALS, staffId),
      { ...payload, password: deleteField() },
      { merge: true }
    );
  } catch (err) {
    console.error('Failed to save staff account:', err);
    return { saved: false, accessOk: false };
  }
  await syncPublicReferralDoc({ ...staff, id: staffId });

  const out = await repairStaffAccess({ staffId, password: rawPassword.length >= 6 ? rawPassword : undefined });
  if (!out.ok) return { saved: true, accessOk: false, problem: out.error };
  const problem = out.report.problems.find((x) => x.id === staffId);
  return problem ? { saved: true, accessOk: false, problem: problem.problem } : { saved: true, accessOk: true };
}

export async function updateStaffPassword(
  _staffId: string,
  _newPassword: string
): Promise<boolean> {
  console.warn('Direct Firestore password updates are disabled; use Firebase Auth password reset or Phone OTP.');
  return false;
}

/** One access record (staff_roles/{login id}). The database reads it before a staff app may read anything. */
export interface StaffRoleRecord {
  staffDocId?: string;
  role?: string;
  isActive?: boolean;
}

/** Live list of the access records by login id (admin only). Calls back with null when they cannot be read. */
export function subscribeStaffRoles(callback: (roles: Map<string, StaffRoleRecord> | null) => void): () => void {
  return onSnapshot(
    collection(db, 'staff_roles'),
    (snap) => callback(new Map(snap.docs.map((d) => [d.id, d.data() as StaffRoleRecord]))),
    (err) => {
      console.warn('staff_roles listener notice:', err);
      callback(null);
    }
  );
}

/**
 * ok: the app opens (or, for a suspended person, is switched off as it should be).
 * no-login: the record is not linked to a login yet. missing: linked, but the access record does not exist (the app
 * says "Access not set up"). mismatch: the access record names another person, role or active state.
 */
export type StaffAccessState = 'ok' | 'no-login' | 'missing' | 'mismatch' | 'unknown';

export function staffAccessState(staff: StaffAccount, roles: Map<string, StaffRoleRecord> | null): StaffAccessState {
  if (!roles) return 'unknown';
  const suspended = staff.status === 'SUSPENDED';
  const uid = (staff as StaffAccount & { authUid?: string }).authUid;
  // A suspended person with no login or no access record cannot open an app, which is what suspended means.
  if (!uid) return suspended ? 'ok' : 'no-login';
  const record = roles.get(uid);
  if (!record) return suspended ? 'ok' : 'missing';
  const same =
    record.staffDocId === staff.id && record.role === staff.role && record.isActive === (staff.status !== 'SUSPENDED');
  return same ? 'ok' : 'mismatch';
}

/**
 * Toggle Active / Suspended status for a staff member. The person's access record is what the database checks on
 * every request, so it has to follow the status: if it cannot be updated the change is undone and false is returned,
 * instead of leaving a "suspended" person who can still use their app.
 */
export async function toggleStaffStatus(
  staffId: string,
  newStatus: 'ACTIVE' | 'SUSPENDED'
): Promise<boolean> {
  const staffRef = doc(db, COL_STAFF_CREDENTIALS, staffId);
  let before: StaffAccount & { authUid?: string };
  try {
    const snap = await getDoc(staffRef);
    if (!snap.exists()) return false;
    before = snap.data() as StaffAccount & { authUid?: string };
    await updateDoc(staffRef, { status: newStatus, updatedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Failed to toggle staff status:', err);
    return false;
  }

  // The server makes the access record follow the status (it also links an older login that was never linked).
  // When the server cannot be reached the record is written from here; with no login known there is nothing to change.
  let inSync = false;
  const checked = await repairStaffAccess({ staffId });
  if (checked.ok) {
    inSync = true;
  } else if (before.authUid) {
    try {
      await setDoc(
        doc(db, 'staff_roles', before.authUid),
        { isActive: newStatus !== 'SUSPENDED', updatedAt: new Date().toISOString() },
        { merge: true }
      );
      inSync = true;
    } catch (err) {
      console.warn('Could not update the access record:', err);
    }
  } else {
    inSync = true;
  }
  if (!inSync) {
    await updateDoc(staffRef, { status: before.status, updatedAt: new Date().toISOString() }).catch(() => {});
    return false;
  }
  if (before.role === 'MARKETING' && before.referralCode) {
    await syncPublicReferralDoc({ ...before, id: staffId, status: newStatus });
  }
  return true;
}

/**
 * Delete a staff account. Its access record is removed first (that is what switches its apps off); if that fails
 * nothing else is deleted and false is returned. An access record that belongs to another existing staff record is left alone.
 */
export async function deleteStaffAccount(staffId: string): Promise<boolean> {
  try {
    const staffRef = doc(db, COL_STAFF_CREDENTIALS, staffId);
    const snap = await getDoc(staffRef);
    if (snap.exists()) {
      const data = snap.data() as StaffAccount & { authUid?: string };
      if (data.authUid) {
        const roleRef = doc(db, 'staff_roles', data.authUid);
        const role = await getDoc(roleRef);
        if (role.exists()) {
          const owner = String(role.data().staffDocId || '');
          const belongsToAnother =
            owner !== '' && owner !== staffId && (await getDoc(doc(db, COL_STAFF_CREDENTIALS, owner))).exists();
          if (!belongsToAnother) await deleteDoc(roleRef);
        }
      }
      if (data.referralCode) {
        await deleteDoc(doc(db, COL_REFERRAL_CODES, data.referralCode.trim().toUpperCase())).catch(() => {});
      }
    }
    await deleteDoc(doc(db, COL_STAFF_SECRETS, staffId)).catch(() => {});
    await deleteDoc(staffRef);
    return true;
  } catch (err) {
    console.error('Failed to delete staff account:', err);
    return false;
  }
}

/**
 * Verify credentials against Firebase Auth + Firestore staff role & status.
 */
export async function authenticateStaffCredential(
  identifier: string,
  pass: string
): Promise<AppUser | null> {
  const { loginWithPhoneAndPassword } = await import('./auth');
  const cleanDigits = identifier.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanDigits) && !identifier.includes('@')) {
    return null;
  }
  try {
    const cleanId = identifier.trim().toLowerCase();
    const q = query(collection(db, COL_STAFF_CREDENTIALS), where('phone', '==', cleanDigits));
    const snap = await getDocs(q).catch(() => null);
    const firstRole = snap && !snap.empty ? (snap.docs[0].data().role as AppUser['role']) : undefined;
    return await loginWithPhoneAndPassword(cleanId, pass, firstRole);
  } catch (err: any) {
    if (err?.message?.includes('suspended')) throw err;
    return null;
  }
}

export interface DeliveryPartnerRegistrationData {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  route?: string;
  aadhaar?: string;
  pan?: string;
  dlNo?: string;
  vehicleType?: string;
  vehicleRc?: string;
  insuranceNo?: string;
  bankAccount?: string;
  ifsc?: string;
  bankName?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  signature?: string;
}

/**
 * Real-time Delivery Partner Registration.
 * Writes directly to Cloud Firestore:
 *  1. staff_credentials (for Admin Command live sync)
 *  2. riders (for Rider delivery logistics)
 *  3. users (for authentication & session lookup)
 */
export async function registerDeliveryPartner(data: DeliveryPartnerRegistrationData): Promise<{
  success: boolean;
  staffId?: string;
  username?: string;
  password?: string;
  error?: string;
}> {
  try {
    const rawPhone = (data.phone || '').replace(/\D/g, '');
    const cleanPhone = rawPhone.length >= 10 ? rawPhone.slice(-10) : '';
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return { success: false, error: 'Valid 10-digit mobile number is required.' };
    }

    const nameParts = (data.name || 'partner').toLowerCase().trim().split(/\s+/);
    const baseUser =
      nameParts.length > 1
        ? `${nameParts[0]}.${nameParts[nameParts.length - 1]}`
        : nameParts[0] || `partner_${cleanPhone}`;
    const cleanUsername = baseUser.replace(/[^a-z0-9_.]/g, '');

    const staffId = `staff_rider_${cleanPhone}`;
    const randomChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const password = Array.from({ length: 8 }, () =>
      randomChars.charAt(Math.floor(Math.random() * randomChars.length))
    ).join('');

    const authUid = await provisionStaffFirebaseAuth(cleanPhone, password);

    const staffAccount: Record<string, any> = {
      id: staffId,
      name: data.name,
      role: 'RIDER',
      username: cleanUsername,
      phone: cleanPhone,
      email: data.email || `${cleanPhone}@staff.gddairy.in`,
      facilityOrRoute: data.route || 'Route SATARA_RT_01',
      salaryOrRate: '₹4.50/L Delivery Payout',
      status: 'ACTIVE',
      assignedAt: new Date().toISOString(),
    };
    if (authUid) staffAccount.authUid = authUid;
    staffAccount.authEmail = `${cleanPhone}@staff.gddairy.in`;
    staffAccount.e164Phone = `+91${cleanPhone}`;

    await setDoc(
      doc(db, COL_STAFF_CREDENTIALS, staffId),
      { ...staffAccount, password: deleteField() },
      { merge: true }
    );

    const riderId = `rider_${cleanPhone}`;
    const riderProfile = {
      id: riderId,
      name: data.name,
      phone: cleanPhone,
      email: data.email || `${cleanPhone}@staff.gddairy.in`,
      routeId: 'SATARA_RT_01',
      area: data.route || 'Satara City',
      shift: 'MORNING',
      shiftStartTime: '06:00 AM',
      hasCompletedOnboarding: true,
      termsAccepted: true,
      termsAcceptedAt: new Date().toISOString(),
      signatureText: data.signature || data.name,
      kyc: {
        panNumber: data.pan || '',
        aadhaarNumber: data.aadhaar || '',
        vehicleNo: data.vehicleRc || '',
        vehicleType: data.vehicleType || 'Two-Wheeler',
        vehicleInsuranceNo: data.insuranceNo || '',
        bankAccountNo: data.bankAccount || '',
        bankIfsc: data.ifsc || '',
        bankHolderName: data.name,
        bankBranch: data.bankName || '',
        verificationStatus: data.aadhaar || data.vehicleRc ? 'PENDING' : 'UNVERIFIED',
        verifiedAt: new Date().toISOString(),
        residentialAddress: data.address || '',
      },
      emergencyContact: {
        name: data.emergencyName || '',
        phone: data.emergencyPhone || '',
      },
      todayCompletedStops: 0,
      todayTotalStops: 0,
      todayEarnings: 0,
      pendingPayout15Days: 0,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'riders', riderId), riderProfile, { merge: true });

    await setDoc(
      doc(db, COL_USERS, riderId),
      {
        id: riderId,
        name: data.name,
        phone: cleanPhone,
        email: data.email || `${cleanPhone}@staff.gddairy.in`,
        role: 'RIDER',
        hasCompletedOnboarding: true,
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return {
      success: true,
      staffId,
      username: cleanUsername,
      password,
    };
  } catch (err: any) {
    console.error('Failed to register delivery partner in Firestore:', err);
    return {
      success: false,
      error: err.message || 'Firestore registration failed',
    };
  }
}

// ─────────────────────────────────────────────────────────────
// Marketing Leads & WhatsApp Affiliate Functions
// ─────────────────────────────────────────────────────────────

/** Real-time subscription to marketing leads for a staff member or all leads */
export function subscribeMarketingLeads(
  staffId: string | null,
  callback: (leads: MarketingLead[]) => void
) {
  try {
    const colRef = collection(db, COL_MARKETING_LEADS);
    const q = staffId ? query(colRef, where('staffId', '==', staffId)) : query(colRef);
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as MarketingLead));
        // Sort descending by createdAt
        list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        callback(list);
      },
      (err) => {
        console.warn('Firestore marketing leads subscription fallback to local cache:', err);
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem(`gddairy_leads_${staffId || 'all'}`);
          if (stored) {
            try { callback(JSON.parse(stored)); } catch (e) {}
          }
        }
      }
    );
  } catch (err) {
    console.warn('Marketing leads listener error:', err);
    return () => {};
  }
}

/** Save or update a single marketing lead */
export async function saveMarketingLead(lead: MarketingLead): Promise<boolean> {
  try {
    const docRef = doc(db, COL_MARKETING_LEADS, lead.id);
    await setDoc(docRef, lead, { merge: true });
    // Also update localStorage cache
    if (typeof window !== 'undefined') {
      const key = `gddairy_leads_${lead.staffId}`;
      const stored = localStorage.getItem(key);
      const list: MarketingLead[] = stored ? JSON.parse(stored) : [];
      const updated = [lead, ...list.filter((l) => l.id !== lead.id)];
      localStorage.setItem(key, JSON.stringify(updated));
    }
    return true;
  } catch (err) {
    console.error('Failed to save marketing lead:', err);
    // Local fallback
    if (typeof window !== 'undefined') {
      const key = `gddairy_leads_${lead.staffId}`;
      const stored = localStorage.getItem(key);
      const list: MarketingLead[] = stored ? JSON.parse(stored) : [];
      const updated = [lead, ...list.filter((l) => l.id !== lead.id)];
      localStorage.setItem(key, JSON.stringify(updated));
    }
    return true;
  }
}

/** Update lead status with automatic commission calculation (₹50 on first monthly subscription) */
export async function updateMarketingLeadStatus(
  leadId: string,
  staffId: string,
  newStatus: LeadStatus,
  monthlySubscribed?: boolean,
  notes?: string
): Promise<boolean> {
  const isMonthly = monthlySubscribed ?? (newStatus === 'CONVERTED');
  const now = new Date().toISOString();
  const updateData: Partial<MarketingLead> = {
    status: newStatus,
    monthlySubscribed: isMonthly,
    commissionCredited: isMonthly,
    commissionAmount: isMonthly ? 50 : 0,
    updatedAt: now,
  };
  if (newStatus === 'CONTACTED') {
    updateData.lastContactedAt = now;
  }
  if (notes !== undefined) {
    updateData.notes = notes;
  }

  try {
    const docRef = doc(db, COL_MARKETING_LEADS, leadId);
    await updateDoc(docRef, updateData);
  } catch (err) {
    console.warn('Could not update Firestore lead status:', err);
  }

  // Update local cache
  if (typeof window !== 'undefined') {
    const key = `gddairy_leads_${staffId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        const list: MarketingLead[] = JSON.parse(stored);
        const updated = list.map((l) => (l.id === leadId ? { ...l, ...updateData } : l));
        localStorage.setItem(key, JSON.stringify(updated));
      } catch (e) {}
    }
  }
  return true;
}

/** Bulk import marketing leads (from CSV or VCF). Writes in batches and reports what failed. */
export async function bulkImportMarketingLeads(leads: MarketingLead[]): Promise<{ saved: number; failed: number }> {
  let saved = 0;
  const savedLeads: MarketingLead[] = [];
  for (let i = 0; i < leads.length; i += 400) {
    const chunk = leads.slice(i, i + 400);
    try {
      const batch = writeBatch(db);
      chunk.forEach((lead) => batch.set(doc(db, COL_MARKETING_LEADS, lead.id), lead, { merge: true }));
      await batch.commit();
      saved += chunk.length;
      savedLeads.push(...chunk);
    } catch (err) {
      console.error('Bulk lead import batch failed:', err);
    }
  }
  if (typeof window !== 'undefined' && savedLeads.length) {
    try {
      const key = `gddairy_leads_${leads[0].staffId}`;
      const list: MarketingLead[] = JSON.parse(localStorage.getItem(key) || '[]');
      const ids = new Set(savedLeads.map((l) => l.id));
      localStorage.setItem(key, JSON.stringify([...savedLeads, ...list.filter((l) => !ids.has(l.id))]));
    } catch (e) {}
  }
  return { saved, failed: leads.length - saved };
}

/** Delete a marketing lead */
export async function deleteMarketingLead(leadId: string, staffId: string): Promise<boolean> {
  try {
    await deleteDoc(doc(db, COL_MARKETING_LEADS, leadId));
  } catch (err) {
    console.warn('Could not delete Firestore lead:', err);
  }
  if (typeof window !== 'undefined') {
    const key = `gddairy_leads_${staffId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        const list: MarketingLead[] = JSON.parse(stored);
        localStorage.setItem(key, JSON.stringify(list.filter((l) => l.id !== leadId)));
      } catch (e) {}
    }
  }
  return true;
}

/**
 * Automatically credit referral incentive to marketing staff when customer starts monthly subscription.
 * Rule: Flat ₹50 credited on the customer's first monthly subscription.
 */
export async function creditMarketingIncentiveForSubscriber(
  customerId: string,
  phone: string,
  customerName: string,
  society?: string
): Promise<boolean> {
  try {
    const cleanPhone = (phone || '').replace(/\D/g, '');
    let refCode = '';

    // Check customer user record for referral code
    try {
      const userSnap = await getDoc(doc(db, COL_USERS, customerId));
      if (userSnap.exists()) {
        const u = userSnap.data();
        refCode = u.referralCode || u.referredBy || '';
      }
    } catch (e) {}

    // Check if any existing lead in COL_MARKETING_LEADS matches this customer's phone
    const qSnap = await getDocs(
      query(collection(db, COL_MARKETING_LEADS), where('customerPhone', '==', cleanPhone))
    );

    if (!qSnap.empty) {
      for (const d of qSnap.docs) {
        const lead = d.data() as MarketingLead;
        if (!lead.monthlySubscribed || !lead.commissionCredited) {
          await updateMarketingLeadStatus(d.id, lead.staffId, 'CONVERTED', true, 'Activated first monthly subscription');
        }
      }
      return true;
    }

    // If no prior lead record existed, credit only if a real active Business Associate matches refCode
    if (refCode) {
      const codeSnap = await getDoc(doc(db, COL_REFERRAL_CODES, refCode.trim().toUpperCase())).catch(() => null);
      if (!codeSnap || !codeSnap.exists() || codeSnap.data()?.active === false) {
        return false;
      }
      const refData = codeSnap.data();
      const leadId = `mktg_lead_${cleanPhone}_${refCode.trim().toUpperCase()}`;
      await saveMarketingLead({
        id: leadId,
        staffId: refData.staffId || '',
        staffName: refData.affiliateName || 'Business Associate',
        staffPhone: '',
        referralCode: refCode.trim().toUpperCase(),
        customerName: customerName || 'Subscribed Customer',
        customerPhone: cleanPhone,
        societyOrArea: society || 'Satara',
        source: 'CUSTOMER_SIGNUP',
        status: 'CONVERTED',
        monthlySubscribed: true,
        commissionCredited: true,
        commissionAmount: 50,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        notes: `Converted on first monthly subscription with Business Associate code ${refCode.trim().toUpperCase()}`,
      });
      return true;
    }

    return false;
  } catch (err) {
    console.warn('Error crediting marketing incentive:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────
// Business Associate Onboarding (Terms & ₹50 Cashfree Fee)
// ─────────────────────────────────────────────────────────────

export const BA_TERMS_VERSION = 'BA-2026-V1';
export const BA_REGISTRATION_FEE_INR = 50;

export function normalizePhone10(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

/**
 * Resolves the canonical StaffAccount record for a Business Associate by phone or ID from Firestore.
 */
export async function resolveCanonicalMarketingStaffAccount(
  phone: string,
  fallback?: {
    id?: string;
    name?: string;
    referralCode?: string;
    upiId?: string;
    password?: string;
  }
): Promise<StaffAccount> {
  const cleanPhone = normalizePhone10(phone);

  try {
    if (fallback?.id) {
      const direct = await getDoc(doc(db, COL_STAFF_CREDENTIALS, fallback.id)).catch(() => null);
      if (direct?.exists()) {
        const d = direct.data();
        if (d.role === 'MARKETING' || d.role === 'marketing') {
          const { password: _omitted, ...safe } = d as any;
          return { ...safe, id: direct.id } as StaffAccount;
        }
      }
    }

    const fbUser = getApps().length ? getAuth(getApp()).currentUser : null;
    let q;
    if (fbUser?.email?.endsWith('@staff.gddairy.in')) {
      q = query(collection(db, COL_STAFF_CREDENTIALS), where('authEmail', '==', fbUser.email));
    } else if (fbUser?.phoneNumber) {
      q = query(collection(db, COL_STAFF_CREDENTIALS), where('e164Phone', '==', fbUser.phoneNumber));
    } else if (
      fbUser?.email === 'owner@example.com' ||
      fbUser?.phoneNumber === '+910000000000' ||
      fbUser?.phoneNumber === '+919000000000'
    ) {
      q = query(collection(db, COL_STAFF_CREDENTIALS), where('phone', '==', cleanPhone));
    } else if (fbUser?.uid) {
      q = query(collection(db, COL_STAFF_CREDENTIALS), where('authUid', '==', fbUser.uid));
    } else {
      q = query(collection(db, COL_STAFF_CREDENTIALS), where('phone', '==', cleanPhone));
    }

    const snap = await getDocs(q);
    const matchedDoc = snap.docs.find((d) => {
      const s = d.data();
      return s.role === 'MARKETING' || s.role === 'marketing';
    });
    if (matchedDoc) {
      const { password: _omitted, ...safe } = matchedDoc.data() as any;
      return { ...safe, id: matchedDoc.id } as StaffAccount;
    }
  } catch (err) {
    console.warn('Canonical marketing lookup fallback:', err);
  }

  return {
    id: fallback?.id || `staff_mktg_${cleanPhone}`,
    name: fallback?.name || 'Business Associate',
    role: 'MARKETING',
    username: `ba_${cleanPhone}`,
    phone: cleanPhone,
    email: `${cleanPhone}@staff.gddairy.in`,
    facilityOrRoute: 'Satara District & Associated Clusters',
    salaryOrRate: '₹50 per first monthly sub · 8-Stream Service Plan',
    referralCode: fallback?.referralCode || '',
    commissionPerMonthlySub: 50,
    upiId: fallback?.upiId || '',
    status: 'ACTIVE',
    assignedAt: new Date().toISOString().slice(0, 10),
  } as StaffAccount;
}

/**
 * Fetch the registration & Terms acceptance status for a Business Associate.
 * Returns null if no completed or pending record exists yet.
 */
export async function getMarketingRegistrationStatus(
  staffId: string,
  phone: string
): Promise<MarketingRegistrationRecord | null> {
  const cleanPhone = normalizePhone10(phone);
  if (!cleanPhone) return null;

  const regDocId = `ba_${cleanPhone}`;
  let record: MarketingRegistrationRecord | null = null;

  // 1. Check dedicated Cloud Firestore onboarding collection
  try {
    const regSnap = await getDoc(doc(db, COL_MARKETING_REGISTRATIONS, regDocId));
    if (regSnap.exists()) {
      record = regSnap.data() as MarketingRegistrationRecord;
    }
  } catch (err) {
    console.warn('Firestore marketing_registrations read notice:', err);
  }

  // 2. Also check canonical staff_credentials doc by ID or phone
  try {
    const staffAcc = await resolveCanonicalMarketingStaffAccount(cleanPhone, { id: staffId });
    const staffSnap = await getDoc(doc(db, COL_STAFF_CREDENTIALS, staffAcc.id));
    const candidate = staffSnap.exists() ? (staffSnap.data() as StaffAccount) : staffAcc;

    const feeWaived = Boolean(candidate?.feeWaived ?? record?.feeWaived);
    const feeWaivedAt = candidate?.feeWaivedAt || record?.feeWaivedAt;
    const feeWaivedBy = candidate?.feeWaivedBy || record?.feeWaivedBy;
    const registrationFeePaid = Boolean(
      record?.registrationFeePaid || candidate?.registrationFeePaid
    );
    const termsAccepted = Boolean(record?.termsAccepted || candidate?.termsAccepted);

    if (record || staffSnap.exists() || feeWaived || registrationFeePaid || termsAccepted) {
      record = {
        id: regDocId,
        staffId: candidate.id || record?.staffId || staffId,
        name: candidate.name || record?.name || '',
        phone: cleanPhone,
        referralCode: candidate.referralCode || record?.referralCode || 'GD50',
        upiId: candidate.upiId || record?.upiId,
        termsAccepted,
        termsAcceptedAt: record?.termsAcceptedAt || candidate.termsAcceptedAt,
        termsVersion: record?.termsVersion || candidate.termsVersion || BA_TERMS_VERSION,
        signatureText: record?.signatureText || candidate.signatureText,
        registrationFeePaid,
        registrationFeeAmount:
          record?.registrationFeeAmount ??
          candidate.registrationFeeAmount ??
          (feeWaived ? 0 : BA_REGISTRATION_FEE_INR),
        registrationOrderId: record?.registrationOrderId || candidate.registrationOrderId,
        registrationCfOrderId: record?.registrationCfOrderId || candidate.registrationCfOrderId,
        registrationPaidAt: record?.registrationPaidAt || candidate.registrationPaidAt,
        feeWaived,
        feeWaivedAt,
        feeWaivedBy,
        pendingOrderId: record?.pendingOrderId,
        pendingSignatureText: record?.pendingSignatureText,
        pendingUpiId: record?.pendingUpiId,
        pendingCreatedAt: record?.pendingCreatedAt,
        paymentStatus: registrationFeePaid ? 'PAID' : feeWaived ? 'WAIVED' : 'PENDING',
        updatedAt: candidate.updatedAt || record?.updatedAt || new Date().toISOString(),
      };
    }
  } catch (err) {
    console.warn('Firestore staff_credentials registration check notice:', err);
  }

  // 3. Check localStorage cache / pending fallback only if Firestore returned no record
  if (typeof window !== 'undefined') {
    if (!record) {
      try {
        const verifiedRaw = localStorage.getItem(`gddairy_ba_reg_${cleanPhone}`);
        if (verifiedRaw) {
          const parsed = JSON.parse(verifiedRaw) as MarketingRegistrationRecord;
          if (
            parsed.termsAccepted &&
            (parsed.registrationFeePaid || parsed.feeWaived) &&
            parsed.termsVersion === BA_TERMS_VERSION
          ) {
            record = parsed;
          }
        }
      } catch (e) {}
    }

    // Merge pending orderId if not yet marked paid or waived
    if (!record?.registrationFeePaid && !record?.feeWaived && !record?.pendingOrderId) {
      try {
        const pendingRaw = localStorage.getItem(`gddairy_ba_pending_${cleanPhone}`);
        if (pendingRaw) {
          const p = JSON.parse(pendingRaw);
          record = {
            ...(record || {
              id: regDocId,
              staffId,
              name: p.name || '',
              phone: cleanPhone,
              referralCode: p.referralCode || 'GD50',
              termsAccepted: false,
              registrationFeePaid: false,
              registrationFeeAmount: BA_REGISTRATION_FEE_INR,
              updatedAt: new Date().toISOString(),
            }),
            pendingOrderId: p.pendingOrderId,
            pendingSignatureText: p.pendingSignatureText,
            pendingUpiId: p.pendingUpiId,
            pendingCreatedAt: p.pendingCreatedAt,
            paymentStatus: 'PENDING',
          };
        }
      } catch (e) {}
    }
  }

  return record;
}

/**
 * Persists accepted-intent Terms metadata and pending Cashfree Order ID prior to payment redirect.
 */
export async function savePendingMarketingRegistration(params: {
  staffId: string;
  name: string;
  phone: string;
  referralCode: string;
  upiId?: string;
  signatureText: string;
  orderId: string;
}): Promise<void> {
  const cleanPhone = normalizePhone10(params.phone);
  const regDocId = `ba_${cleanPhone}`;
  const now = new Date().toISOString();

  const pendingPayload: Partial<MarketingRegistrationRecord> = {
    id: regDocId,
    staffId: params.staffId,
    name: params.name,
    phone: cleanPhone,
    upiId: params.upiId,
    termsAccepted: false,
    registrationFeePaid: false,
    registrationFeeAmount: BA_REGISTRATION_FEE_INR,
    pendingOrderId: params.orderId,
    pendingSignatureText: params.signatureText,
    pendingUpiId: params.upiId,
    pendingCreatedAt: now,
    paymentStatus: 'PENDING',
    updatedAt: now,
  };

  if (typeof window !== 'undefined') {
    try {
      const withRef = { ...pendingPayload, referralCode: params.referralCode };
      localStorage.setItem(`gddairy_ba_pending_${cleanPhone}`, JSON.stringify(withRef));
      localStorage.setItem(`gddairy_ba_pending_order_${params.orderId}`, JSON.stringify(withRef));
    } catch (e) {}
  }

  try {
    const existingReg = await getDoc(doc(db, COL_MARKETING_REGISTRATIONS, regDocId)).catch(() => null);
    await setDoc(
      doc(db, COL_MARKETING_REGISTRATIONS, regDocId),
      !existingReg?.exists() && params.referralCode
        ? { ...pendingPayload, referralCode: params.referralCode }
        : pendingPayload,
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore savePendingMarketingRegistration notice:', err);
  }
}

/**
 * Recovers pending onboarding details by Cashfree orderId (helpful after full-page redirect returns).
 */
export async function getPendingMarketingRegistrationByOrder(
  orderId: string
): Promise<Partial<MarketingRegistrationRecord> | null> {
  if (!orderId) return null;

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(`gddairy_ba_pending_order_${orderId}`);
      if (cached) return JSON.parse(cached);
    } catch (e) {}
  }

  try {
    const fbUser = getApps().length ? getAuth(getApp()).currentUser : null;
    const phoneFromAuth =
      fbUser?.email?.endsWith('@staff.gddairy.in')
        ? normalizePhone10(fbUser.email.split('@')[0])
        : fbUser?.phoneNumber
        ? normalizePhone10(fbUser.phoneNumber)
        : '';
    if (phoneFromAuth) {
      const directSnap = await getDoc(doc(db, COL_MARKETING_REGISTRATIONS, `ba_${phoneFromAuth}`));
      if (directSnap.exists() && directSnap.data()?.pendingOrderId === orderId) {
        return directSnap.data() as MarketingRegistrationRecord;
      }
    }
    const q = query(
      collection(db, COL_MARKETING_REGISTRATIONS),
      where('pendingOrderId', '==', orderId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as MarketingRegistrationRecord;
    }
  } catch (err) {
    console.warn('Pending order Firestore lookup notice:', err);
  }

  return null;
}

/**
 * Finalizes Business Associate onboarding after Cashfree verifies PAID status.
 */
export async function completeMarketingRegistration(params: {
  staffId: string;
  name: string;
  phone: string;
  referralCode: string;
  upiId?: string;
  signatureText: string;
  orderId: string;
  cfOrderId?: string;
  amountPaid: number;
}): Promise<MarketingRegistrationRecord> {
  const cleanPhone = normalizePhone10(params.phone);
  const regDocId = `ba_${cleanPhone}`;
  const now = new Date().toISOString();

  const canonicalStaff = await resolveCanonicalMarketingStaffAccount(cleanPhone, {
    id: params.staffId,
    name: params.name,
    referralCode: params.referralCode,
    upiId: params.upiId,
  });

  const finalRecord: MarketingRegistrationRecord = {
    id: regDocId,
    staffId: canonicalStaff.id,
    name: params.name || canonicalStaff.name,
    phone: cleanPhone,
    referralCode: params.referralCode || canonicalStaff.referralCode || 'GD50',
    upiId: params.upiId || canonicalStaff.upiId,
    termsAccepted: true,
    termsAcceptedAt: now,
    termsVersion: BA_TERMS_VERSION,
    signatureText: params.signatureText || params.name || canonicalStaff.name,
    registrationFeePaid: true,
    registrationFeeAmount: params.amountPaid || BA_REGISTRATION_FEE_INR,
    registrationOrderId: params.orderId,
    registrationCfOrderId: params.cfOrderId || '',
    registrationPaidAt: now,
    paymentStatus: 'PAID',
    updatedAt: now,
  };

  // 1. Persist dedicated onboarding ledger record (omit immutable referralCode if already stored)
  try {
    const existingReg = await getDoc(doc(db, COL_MARKETING_REGISTRATIONS, regDocId)).catch(() => null);
    const { referralCode: refVal, ...regWithoutRef } = finalRecord;
    await setDoc(
      doc(db, COL_MARKETING_REGISTRATIONS, regDocId),
      !existingReg?.exists() ? finalRecord : regWithoutRef,
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore marketing_registrations write notice:', err);
  }

  // 2. Persist owner-editable onboarding metadata onto canonical staff_credentials doc
  try {
    await setDoc(
      doc(db, COL_STAFF_CREDENTIALS, canonicalStaff.id),
      {
        upiId: finalRecord.upiId || canonicalStaff.upiId || '',
        termsAccepted: true,
        termsAcceptedAt: now,
        termsVersion: BA_TERMS_VERSION,
        signatureText: finalRecord.signatureText,
        registrationFeePaid: true,
        registrationFeeAmount: finalRecord.registrationFeeAmount,
        registrationOrderId: params.orderId,
        registrationCfOrderId: params.cfOrderId || '',
        registrationPaidAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore staff_credentials onboarding update notice:', err);
  }

  // 3. Persist localStorage fast cache & clear pending state
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`gddairy_ba_reg_${cleanPhone}`, JSON.stringify(finalRecord));
      localStorage.removeItem(`gddairy_ba_pending_${cleanPhone}`);
      localStorage.removeItem(`gddairy_ba_pending_order_${params.orderId}`);
      const sessRaw = localStorage.getItem('gddairy_mktg_session');
      if (sessRaw) {
        const sess = JSON.parse(sessRaw);
        localStorage.setItem(
          'gddairy_mktg_session',
          JSON.stringify({
            ...sess,
            id: canonicalStaff.id,
            upiId: finalRecord.upiId || sess.upiId,
            termsAccepted: true,
            registrationFeePaid: true,
          })
        );
      }
    } catch (e) {}
  }

  return finalRecord;
}

/**
 * Persist updated UPI VPA for a Business Associate across Firestore and local cache.
 */
export async function updateMarketingAssociateUpi(
  staffId: string,
  phone: string,
  upiId: string
): Promise<boolean> {
  const cleanPhone = normalizePhone10(phone);
  const cleanUpi = upiId.trim();
  if (!cleanPhone || !cleanUpi) return false;

  const now = new Date().toISOString();
  try {
    const canonical = await resolveCanonicalMarketingStaffAccount(cleanPhone, { id: staffId });
    await setDoc(
      doc(db, COL_STAFF_CREDENTIALS, canonical.id),
      { upiId: cleanUpi, updatedAt: now },
      { merge: true }
    );
    await setDoc(
      doc(db, COL_MARKETING_REGISTRATIONS, `ba_${cleanPhone}`),
      { upiId: cleanUpi, updatedAt: now },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Failed to persist UPI ID:', err);
    return false;
  }
}

/**
 * Finalizes Business Associate onboarding after accepting Terms when registration fee was waived by Admin.
 */
export async function completeWaivedMarketingRegistration(params: {
  staffId: string;
  name: string;
  phone: string;
  referralCode: string;
  upiId?: string;
  signatureText: string;
}): Promise<MarketingRegistrationRecord> {
  const cleanPhone = normalizePhone10(params.phone);
  const regDocId = `ba_${cleanPhone}`;
  const now = new Date().toISOString();

  const canonicalStaff = await resolveCanonicalMarketingStaffAccount(cleanPhone, {
    id: params.staffId,
    name: params.name,
    referralCode: params.referralCode,
    upiId: params.upiId,
  });

  const finalRecord: MarketingRegistrationRecord = {
    id: regDocId,
    staffId: canonicalStaff.id,
    name: params.name || canonicalStaff.name,
    phone: cleanPhone,
    referralCode: params.referralCode || canonicalStaff.referralCode || 'GD50',
    upiId: params.upiId || canonicalStaff.upiId,
    termsAccepted: true,
    termsAcceptedAt: now,
    termsVersion: BA_TERMS_VERSION,
    signatureText: params.signatureText || params.name || canonicalStaff.name,
    registrationFeePaid: false,
    registrationFeeAmount: 0,
    feeWaived: true,
    feeWaivedAt: canonicalStaff.feeWaivedAt || now,
    feeWaivedBy: canonicalStaff.feeWaivedBy || 'Admin',
    paymentStatus: 'WAIVED',
    updatedAt: now,
  };

  try {
    const existingReg = await getDoc(doc(db, COL_MARKETING_REGISTRATIONS, regDocId)).catch(() => null);
    const ownerWaivedPayload = {
      upiId: finalRecord.upiId || canonicalStaff.upiId || '',
      termsAccepted: true,
      termsAcceptedAt: now,
      termsVersion: BA_TERMS_VERSION,
      signatureText: finalRecord.signatureText,
      registrationFeePaid: false,
      registrationFeeAmount: 0,
      paymentStatus: 'WAIVED' as const,
      updatedAt: now,
    };
    await setDoc(
      doc(db, COL_MARKETING_REGISTRATIONS, regDocId),
      !existingReg?.exists() ? finalRecord : ownerWaivedPayload,
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore waived marketing_registrations write notice:', err);
  }

  try {
    await setDoc(
      doc(db, COL_STAFF_CREDENTIALS, canonicalStaff.id),
      {
        upiId: finalRecord.upiId || canonicalStaff.upiId || '',
        termsAccepted: true,
        termsAcceptedAt: now,
        termsVersion: BA_TERMS_VERSION,
        signatureText: finalRecord.signatureText,
        registrationFeePaid: false,
        registrationFeeAmount: 0,
        updatedAt: now,
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore staff_credentials waived update notice:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`gddairy_ba_reg_${cleanPhone}`, JSON.stringify(finalRecord));
      localStorage.removeItem(`gddairy_ba_pending_${cleanPhone}`);
    } catch (e) {}
  }

  return finalRecord;
}

/**
 * Admin action: Grant or revoke ₹50 Registration / Security Deposit waiver for a Business Associate.
 * Updates both staff_credentials and marketing_registrations simultaneously so Admin and Marketing Terms page stay in sync.
 */
export async function setMarketingRegistrationFeeWaiver(
  staff: StaffAccount,
  waived: boolean,
  adminName = 'Admin'
): Promise<boolean> {
  const cleanPhone = normalizePhone10(staff.phone);
  if (!cleanPhone) return false;

  const now = new Date().toISOString();
  const regDocId = `ba_${cleanPhone}`;

  try {
    const canonical = await resolveCanonicalMarketingStaffAccount(cleanPhone, {
      id: staff.id,
      name: staff.name,
      referralCode: staff.referralCode,
      upiId: staff.upiId,
      password: staff.password,
    });

    const staffUpdate = {
      id: canonical.id,
      name: canonical.name,
      phone: cleanPhone,
      feeWaived: waived,
      feeWaivedAt: waived ? now : '',
      feeWaivedBy: waived ? adminName : '',
      registrationFeeAmount: canonical.registrationFeePaid
        ? canonical.registrationFeeAmount || BA_REGISTRATION_FEE_INR
        : waived
        ? 0
        : BA_REGISTRATION_FEE_INR,
      updatedAt: now,
    };
    await setDoc(doc(db, COL_STAFF_CREDENTIALS, canonical.id), staffUpdate, { merge: true });

    const regUpdate: Partial<MarketingRegistrationRecord> = {
      id: regDocId,
      staffId: canonical.id,
      name: canonical.name,
      phone: cleanPhone,
      referralCode: canonical.referralCode || 'GD50',
      upiId: canonical.upiId,
      feeWaived: waived,
      feeWaivedAt: waived ? now : '',
      feeWaivedBy: waived ? adminName : '',
      registrationFeeAmount: canonical.registrationFeePaid
        ? canonical.registrationFeeAmount || BA_REGISTRATION_FEE_INR
        : waived
        ? 0
        : BA_REGISTRATION_FEE_INR,
      paymentStatus: canonical.registrationFeePaid ? 'PAID' : waived ? 'WAIVED' : 'PENDING',
      updatedAt: now,
    };
    await setDoc(doc(db, COL_MARKETING_REGISTRATIONS, regDocId), regUpdate, { merge: true });

    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = localStorage.getItem(`gddairy_ba_reg_${cleanPhone}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (!cached.registrationFeePaid && !waived) {
            localStorage.removeItem(`gddairy_ba_reg_${cleanPhone}`);
          } else {
            localStorage.setItem(
              `gddairy_ba_reg_${cleanPhone}`,
              JSON.stringify({ ...cached, ...regUpdate })
            );
          }
        }
      } catch (e) {}
    }

    return true;
  } catch (err) {
    console.error('Failed to update registration fee waiver:', err);
    return false;
  }
}

/**
 * Real-time subscription to Business Associate onboarding & fee-waiver state across
 * both marketing_registrations and staff_credentials so Admin waiver changes update
 * the associate's Terms & Conditions page live without reload.
 */
export function subscribeMarketingRegistrationStatus(
  staffId: string,
  phone: string,
  callback: (record: MarketingRegistrationRecord | null) => void
): () => void {
  const cleanPhone = normalizePhone10(phone);
  if (!cleanPhone) {
    callback(null);
    return () => {};
  }

  let unsubReg: (() => void) | null = null;
  let unsubStaff: (() => void) | null = null;
  let active = true;

  let latestRegDoc: Partial<MarketingRegistrationRecord> | null = null;
  let latestStaffDoc: Partial<StaffAccount> | null = null;

  const emitMerged = () => {
    if (!active) return;

    const regDocId = `ba_${cleanPhone}`;
    const feeWaived = Boolean(latestStaffDoc?.feeWaived ?? latestRegDoc?.feeWaived);
    const feeWaivedAt = latestStaffDoc?.feeWaivedAt || latestRegDoc?.feeWaivedAt;
    const feeWaivedBy = latestStaffDoc?.feeWaivedBy || latestRegDoc?.feeWaivedBy;
    const registrationFeePaid = Boolean(
      latestRegDoc?.registrationFeePaid || latestStaffDoc?.registrationFeePaid
    );
    const termsAccepted = Boolean(latestRegDoc?.termsAccepted || latestStaffDoc?.termsAccepted);

    let pendingLocal: Partial<MarketingRegistrationRecord> | null = null;
    if (typeof window !== 'undefined' && !registrationFeePaid) {
      try {
        const rawPending = localStorage.getItem(`gddairy_ba_pending_${cleanPhone}`);
        if (rawPending) pendingLocal = JSON.parse(rawPending);
      } catch (e) {}
    }

    if (!latestRegDoc && !latestStaffDoc && !pendingLocal) {
      callback(null);
      return;
    }

    const merged: MarketingRegistrationRecord = {
      id: regDocId,
      staffId: latestStaffDoc?.id || latestRegDoc?.staffId || staffId,
      name: latestStaffDoc?.name || latestRegDoc?.name || pendingLocal?.name || '',
      phone: cleanPhone,
      referralCode:
        latestStaffDoc?.referralCode ||
        latestRegDoc?.referralCode ||
        pendingLocal?.referralCode ||
        'GD50',
      upiId: latestStaffDoc?.upiId || latestRegDoc?.upiId || pendingLocal?.pendingUpiId,
      termsAccepted,
      termsAcceptedAt: latestRegDoc?.termsAcceptedAt || latestStaffDoc?.termsAcceptedAt,
      termsVersion: latestRegDoc?.termsVersion || latestStaffDoc?.termsVersion || BA_TERMS_VERSION,
      signatureText:
        latestRegDoc?.signatureText ||
        latestStaffDoc?.signatureText ||
        pendingLocal?.pendingSignatureText,
      registrationFeePaid,
      registrationFeeAmount:
        latestRegDoc?.registrationFeeAmount ??
        latestStaffDoc?.registrationFeeAmount ??
        (feeWaived ? 0 : BA_REGISTRATION_FEE_INR),
      registrationOrderId:
        latestRegDoc?.registrationOrderId || latestStaffDoc?.registrationOrderId,
      registrationCfOrderId:
        latestRegDoc?.registrationCfOrderId || latestStaffDoc?.registrationCfOrderId,
      registrationPaidAt:
        latestRegDoc?.registrationPaidAt || latestStaffDoc?.registrationPaidAt,
      feeWaived,
      feeWaivedAt,
      feeWaivedBy,
      pendingOrderId: latestRegDoc?.pendingOrderId || pendingLocal?.pendingOrderId,
      pendingSignatureText:
        latestRegDoc?.pendingSignatureText || pendingLocal?.pendingSignatureText,
      pendingUpiId: latestRegDoc?.pendingUpiId || pendingLocal?.pendingUpiId,
      pendingCreatedAt: latestRegDoc?.pendingCreatedAt || pendingLocal?.pendingCreatedAt,
      paymentStatus: registrationFeePaid ? 'PAID' : feeWaived ? 'WAIVED' : 'PENDING',
      updatedAt:
        latestStaffDoc?.updatedAt || latestRegDoc?.updatedAt || new Date().toISOString(),
    };

    callback(merged);
  };

  const start = async () => {
    // Immediate seed via existing async lookup so first render has zero flicker
    const initial = await getMarketingRegistrationStatus(staffId, cleanPhone);
    if (!active) return;
    if (initial) {
      latestRegDoc = initial;
      emitMerged();
    } else {
      callback(null);
    }

    const regRef = doc(db, COL_MARKETING_REGISTRATIONS, `ba_${cleanPhone}`);
    unsubReg = onSnapshot(
      regRef,
      (snap) => {
        latestRegDoc = snap.exists() ? (snap.data() as MarketingRegistrationRecord) : null;
        emitMerged();
      },
      (err) => console.warn('marketing_registrations snapshot notice:', err)
    );

    const canonical = await resolveCanonicalMarketingStaffAccount(cleanPhone, { id: staffId });
    if (!active) return;

    const staffRef = doc(db, COL_STAFF_CREDENTIALS, canonical.id);
    unsubStaff = onSnapshot(
      staffRef,
      (snap) => {
        latestStaffDoc = snap.exists() ? (snap.data() as StaffAccount) : canonical;
        emitMerged();
      },
      (err) => console.warn('staff_credentials snapshot notice:', err)
    );
  };

  start();

  return () => {
    active = false;
    if (unsubReg) unsubReg();
    if (unsubStaff) unsubStaff();
  };
}
