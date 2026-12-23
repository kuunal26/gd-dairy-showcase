import { db } from './firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import {
  COL_RIDERS,
  COL_DAILY_ROUTES,
  RiderProfile,
  RiderKYC,
  DailyRoute,
  RouteStop,
  RiderStrike,
} from './models';

export const COMMISSION_PER_LITRE = 4.5; // ₹4.50 per Litre base commission (15-Day Auto-Payout)
export const DIWALI_BONUS_PER_LITRE = 0.5; // ₹0.50 per Litre Diwali Cash Bonus (Accumulated for October Payout)
export const EARNING_PER_DELIVERY = 4.5; // Legacy fallback
export const DIWALI_COINS_PER_DROP = 10; // Legacy fallback

/**
 * Calculate total milk volume (litres) for a delivery stop
 */
export function parseStopLitres(stop: RouteStop): number {
  if (typeof stop.litres === 'number' && stop.litres > 0) {
    return stop.litres;
  }
  const items = stop.items || '';
  let litres = 0;
  if (items.includes('1L')) litres += 1.0;
  if (items.includes('500ml')) litres += 0.5;
  if (items.includes('200ml')) litres += 0.2;
  return litres > 0 ? litres : 1.5;
}

/**
 * Fetch or initialize Rider Profile from Firestore
 */
export async function getRiderProfile(riderId: string): Promise<RiderProfile | null> {
  try {
    const snap = await getDoc(doc(db, COL_RIDERS, riderId));
    if (snap.exists()) {
      return snap.data() as RiderProfile;
    }
  } catch (err) {
    console.error('Failed to get rider profile:', err);
  }
  return null;
}

/**
 * Submit Full Rider Onboarding & KYC Verification to Firestore
 */
export async function submitRiderOnboarding(
  riderId: string,
  data: {
    name: string;
    phone: string;
    email: string;
    routeId?: string;
    area?: string;
    residentialAddress: string;
    kyc: RiderKYC;
    termsAccepted: boolean;
    signatureText?: string;
  }
): Promise<RiderProfile> {
  const nowIso = new Date().toISOString();
  const profile: RiderProfile = {
    id: riderId,
    name: data.name,
    phone: data.phone,
    email: data.email,
    routeId: data.routeId || 'SATARA_RT_01',
    area: data.area || 'Market Road / Powai Naka / Godoli, Satara',
    shift: 'MORNING',
    shiftStartTime: '06:00 AM',
    hasCompletedOnboarding: true,
    termsAccepted: data.termsAccepted,
    termsAcceptedAt: data.termsAccepted ? nowIso : undefined,
    signatureText: data.signatureText || data.name,
    // Nobody has checked the papers yet, so the record says pending (the admin checks them).
    kyc: {
      ...(({ verifiedAt: _a, selfieUrl: _b, ...rest }) => rest)(data.kyc as any),
      residentialAddress: data.residentialAddress,
      verificationStatus: 'PENDING',
    },
    strikesCount: 0,
    strikes: [],
    todayCompletedStops: 0,
    todayTotalStops: 4,
    todayLitres: 0,
    todayEarnings: 0,
    todayDiwaliBonus: 0,
    cashCollectedToday: 0,
    pendingPayout15Days: 0,
    diwaliBonusAccumulated: 0,
    diwaliPayoutMonth: 'Every October',
    status: data.termsAccepted ? 'ACTIVE' : 'ONBOARDING',
    updatedAt: nowIso,
  };

  await setDoc(doc(db, COL_RIDERS, riderId), profile, { merge: true });
  return profile;
}

/**
 * Accept Legal Service Agreement (Must be accepted first)
 */
export async function acceptRiderTerms(riderId: string, signatureText?: string): Promise<boolean> {
  try {
    const nowIso = new Date().toISOString();
    await updateDoc(doc(db, COL_RIDERS, riderId), {
      termsAccepted: true,
      termsAcceptedAt: nowIso,
      signatureText: signatureText || 'ACCEPTED_DIGITALLY',
      status: 'ACTIVE',
      updatedAt: nowIso,
    });
    return true;
  } catch (err) {
    console.error('Failed to accept rider terms:', err);
    return false;
  }
}

/**
 * Execute Doorstep Delivery with Watermark Photo / OTP Proof
 */
export async function completeDoorstepDelivery(
  routeId: string,
  riderId: string,
  stopNumber: number,
  customerId: string,
  proofType: 'PHOTO' | 'OTP',
  proofData: {
    photoUrl?: string;
    otpCode?: string;
    flat?: string;
    society?: string;
  }
): Promise<{
  success: boolean;
  error?: string;
  stopLitres?: number;
  stopCommission?: number;
  stopDiwaliBonus?: number;
}> {
  try {
    const nowIso = new Date().toISOString();
    const routeRef = doc(db, COL_DAILY_ROUTES, routeId);
    const routeSnap = await getDoc(routeRef);
    if (!routeSnap.exists()) {
      return { success: false, error: 'Route not found' };
    }

    const route = routeSnap.data() as DailyRoute;
    const nextStops = route.stops.map((s) => {
      if (s.stopNumber === stopNumber) {
        return {
          ...s,
          status: 'DELIVERED' as const,
          deliveredAt: nowIso,
          proofType,
          proofPhotoUrl: proofData.photoUrl || '',
          otpCode: proofData.otpCode,
          watermarkDetails: {
            timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
            location: 'Satara (17.6805° N, 73.9930° E)',
            flat: `${proofData.society}, ${proofData.flat}`,
          },
        };
      }
      return s;
    });

    const completed = nextStops.filter((s) => s.status === 'DELIVERED').length;
    await updateDoc(routeRef, {
      stops: nextStops,
      completedStops: completed,
      status: completed === route.totalStops ? 'COMPLETED' : 'IN_PROGRESS',
    });

    // 2. Calculate Litres, Commission (₹4.50/Litre), and Diwali Bonus (₹0.50/Litre)
    const targetStop = route.stops.find((s) => s.stopNumber === stopNumber);
    const stopLitres = targetStop ? parseStopLitres(targetStop) : 1.5;
    const stopCommission = Math.round(stopLitres * COMMISSION_PER_LITRE * 100) / 100; // e.g. 1.5 * 4.5 = ₹6.75
    const stopDiwaliBonus = Math.round(stopLitres * DIWALI_BONUS_PER_LITRE * 100) / 100; // e.g. 1.5 * 0.5 = ₹0.75

    const riderRef = doc(db, COL_RIDERS, riderId);
    const riderSnap = await getDoc(riderRef);
    if (riderSnap.exists()) {
      const r = riderSnap.data() as RiderProfile;
      const newLitres = Math.round(((r.todayLitres || 0) + stopLitres) * 100) / 100;
      const newEarnings = Math.round(((r.todayEarnings || 0) + stopCommission) * 100) / 100;
      const newPayout = Math.round(((r.pendingPayout15Days || 0) + stopCommission) * 100) / 100;
      const newDiwaliBonus = Math.round(((r.diwaliBonusAccumulated || 0) + stopDiwaliBonus) * 100) / 100;

      await updateDoc(riderRef, {
        todayCompletedStops: completed,
        todayLitres: newLitres,
        todayEarnings: newEarnings,
        todayDiwaliBonus: Math.round(((r.todayDiwaliBonus || 0) + stopDiwaliBonus) * 100) / 100,
        pendingPayout15Days: newPayout,
        diwaliBonusAccumulated: newDiwaliBonus,
        diwaliPayoutMonth: 'Every October',
      });
    }

    return {
      success: true,
      stopLitres,
      stopCommission,
      stopDiwaliBonus,
    };
  } catch (err: any) {
    console.error('Error completing doorstep delivery:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 3-Strike Automated Warning System
 */
export async function issueRiderStrike(
  riderId: string,
  level: 1 | 2 | 3,
  title: string,
  reason: string
): Promise<void> {
  const riderRef = doc(db, COL_RIDERS, riderId);
  const snap = await getDoc(riderRef);
  if (!snap.exists()) return;

  const current = snap.data() as RiderProfile;
  const newStrike: RiderStrike = {
    id: `strike_${Date.now()}`,
    level,
    title,
    reason,
    timestamp: new Date().toISOString(),
    resolved: false,
  };

  const strikes = [...(current.strikes || []), newStrike];
  const updates: Record<string, any> = {
    strikes,
    strikesCount: strikes.length,
  };

  if (level === 3 || strikes.length >= 3) {
    updates.status = 'SUSPENDED';
  }

  await updateDoc(riderRef, updates);
}

/**
 * Manager Strike Reset / Resolution
 */
export async function resolveRiderStrikes(riderId: string): Promise<boolean> {
  try {
    const riderRef = doc(db, COL_RIDERS, riderId);
    await updateDoc(riderRef, {
      strikes: [],
      strikesCount: 0,
      status: 'ACTIVE',
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('Failed to reset strikes:', err);
    return false;
  }
}
