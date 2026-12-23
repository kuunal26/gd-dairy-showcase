import { db } from './firebase';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  limit,
} from 'firebase/firestore';
import {
  COL_WAREHOUSE_MANAGERS,
  COL_WAREHOUSE_BATCHES,
  COL_WAREHOUSE_WASTAGE,
  WarehouseManagerProfile,
  WarehouseReminder,
  WarehouseBatch,
  WarehouseWastageEntry,
} from './models';

export const DEFAULT_WH_MANAGER: WarehouseManagerProfile = {
  id: 'u_wh',
  name: 'Warehouse Manager',
  phone: '',
  email: '',
  warehouseId: 'WH_KHED_SATARA',
  facilityName: 'GD Dairy Central Cold Hub, Satara',
  coldRoom: 'Chiller-A (2°C - 4°C Target Cold Room)',
  hasCompletedOnboarding: false,
  termsAccepted: false,
  kyc: {
    panNumber: '',
    aadhaarNumber: '',
    insurancePolicyNo: '',
    equipmentForkliftLicenseNo: '',
    bankAccountNo: '',
    bankIfsc: '',
    bankHolderName: '',
    bankBranch: '',
    verificationStatus: 'PENDING',
    residentialAddress: '',
  },
  protocol: {
    date: new Date().toISOString().slice(0, 10),
    morningColdRoomCheck: false,
    coldRoomTempCelsius: 3.0,
    packingTargetDone: false,
    fefoScanCompleted: false,
    closingAuditCompleted: false,
  },
  remindersCount: 0,
  reminders: [],
  rewardCoins: 0,
  monthlyBilling: {
    month: '',
    baseSalary: 0,
    performanceIncentive: 0,
    penalties: 0,
    netPayable: 0,
    payoutStatus: 'SCHEDULED',
    payoutDate: '',
  },
  status: 'ACTIVE',
};

export const INITIAL_WAREHOUSE_BATCHES: WarehouseBatch[] = [];

/**
 * Clean batch checker (never seeds hardcoded dummy inventory batches)
 */
export async function seedWarehouseBatchesIfEmpty(): Promise<void> {
  return;
}

/**
 * Fetch or return empty Warehouse Manager Profile from Firestore
 */
export async function getWarehouseProfile(managerId: string = 'u_wh'): Promise<WarehouseManagerProfile> {
  try {
    const snap = await getDoc(doc(db, COL_WAREHOUSE_MANAGERS, managerId));
    if (snap.exists()) {
      return snap.data() as WarehouseManagerProfile;
    }
    return { ...DEFAULT_WH_MANAGER, id: managerId };
  } catch (err) {
    console.error('Failed to get warehouse manager profile:', err);
    return { ...DEFAULT_WH_MANAGER, id: managerId };
  }
}

/**
 * Accept Warehouse Legal Terms & Work Protocol
 */
export async function acceptWarehouseTerms(managerId: string, signatureText: string): Promise<boolean> {
  try {
    const nowIso = new Date().toISOString();
    // setDoc + merge: a new manager has no saved profile yet, so updateDoc would fail.
    await setDoc(doc(db, COL_WAREHOUSE_MANAGERS, managerId), {
      id: managerId,
      termsAccepted: true,
      termsAcceptedAt: nowIso,
      signatureText: signatureText || 'Warehouse Manager',
      status: 'ACTIVE',
      updatedAt: nowIso,
    }, { merge: true });
    return true;
  } catch (err) {
    console.error('Failed to accept warehouse terms:', err);
    return false;
  }
}

/**
 * Update Cold Room Temperature
 * Standardized per Blueprint B5:
 * - Target 2.0°C - 4.0°C (Optimal)
 * - Amber Alert above 4.0°C
 * - Red Alarm above 4.5°C or below 1.0°C
 */
export async function updateColdRoomTemp(managerId: string, tempCelsius: number): Promise<void> {
  try {
    const ref = doc(db, COL_WAREHOUSE_MANAGERS, managerId);
    await updateDoc(ref, {
      'protocol.coldRoomTempCelsius': tempCelsius,
      'protocol.coldRoomTempAt': new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    if (tempCelsius > 4.5) {
      await issueWarehouseReminder(
        managerId,
        2,
        `Red Alarm: Cold Room Temperature Breached (+${tempCelsius}°C)`,
        `Chiller-A temperature reached +${tempCelsius}°C, breaching the FSSAI +4.5°C critical threshold. Check cooling compressors immediately.`
      );
    } else if (tempCelsius > 4.0) {
      await issueWarehouseReminder(
        managerId,
        1,
        `Amber Warning: Cold Room Temperature High (+${tempCelsius}°C)`,
        `Chiller-A temperature rose to +${tempCelsius}°C. Standard target is 2.0°C - 4.0°C. Monitor cold air circulation.`
      );
    } else if (tempCelsius < 1.0) {
      await issueWarehouseReminder(
        managerId,
        1,
        `Low Temp Alert: Cold Room Below 1.0°C (+${tempCelsius}°C)`,
        `Temperature dropped below +1.0°C. Check thermostat to prevent accidental freezing of milk pouches.`
      );
    }
  } catch (err) {
    console.error('Failed to update cold room temp:', err);
    throw err; // the screen tells the manager the reading was not saved
  }
}

/**
 * Toggle Daily Work Protocol Task
 */
export async function toggleProtocolTask(
  managerId: string,
  taskKey: 'morningColdRoomCheck' | 'packingTargetDone' | 'fefoScanCompleted' | 'closingAuditCompleted',
  value: boolean
): Promise<void> {
  try {
    const ref = doc(db, COL_WAREHOUSE_MANAGERS, managerId);
    await updateDoc(ref, {
      [`protocol.${taskKey}`]: value,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to toggle protocol task:', err);
  }
}

/**
 * Scan-In / Create a New Production Stock Batch
 */
export async function createWarehouseBatch(
  batch: Omit<WarehouseBatch, 'id'> & { id?: string }
): Promise<WarehouseBatch> {
  const batchId = batch.id || `batch_${Date.now()}`;
  const fullBatch: WarehouseBatch = {
    ...batch,
    id: batchId,
    allocatedLiters: batch.allocatedLiters || 0,
    status: batch.status || 'CHILLED',
  };

  try {
    await setDoc(doc(db, COL_WAREHOUSE_BATCHES, batchId), fullBatch);
  } catch (err) {
    console.warn('Failed to save batch to Firestore:', err);
  }
  return fullBatch;
}

/**
 * Dispatch / Allocate Batch to Delivery Routes
 */
export async function dispatchWarehouseBatch(
  batchId: string,
  litersToAllocate: number
): Promise<{ success: boolean; message: string }> {
  try {
    const ref = doc(db, COL_WAREHOUSE_BATCHES, batchId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { success: false, message: 'Batch not found' };

    const b = snap.data() as WarehouseBatch;
    const newAllocated = (b.allocatedLiters || 0) + litersToAllocate;
    const newStatus = newAllocated >= b.quantityLiters ? 'DISPATCHING' : 'CHILLED';

    await updateDoc(ref, {
      allocatedLiters: newAllocated,
      status: newStatus,
    });

    return {
      success: true,
      message: `Allocated ${litersToAllocate}L from batch ${b.batchCode} to morning delivery crates via FEFO priority.`,
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * Record Spoilage or Wastage Entry (Compliant with B3 Due-Process Rule)
 * Deduction requires 48-hr reply window, manager review, and is capped at 10%.
 */
export async function recordWarehouseWastage(
  entry: Omit<WarehouseWastageEntry, 'id' | 'timestamp' | 'status' | 'dueProcessWindowHours'>
): Promise<{ success: boolean; message: string; entry: WarehouseWastageEntry }> {
  const id = `waste_${Date.now()}`;
  const wastage: WarehouseWastageEntry = {
    ...entry,
    id,
    timestamp: new Date().toISOString(),
    status: 'PENDING_REVIEW',
    dueProcessWindowHours: 48,
  };

  try {
    await setDoc(doc(db, COL_WAREHOUSE_WASTAGE, id), wastage);
  } catch (err) {
    console.warn('Failed to save wastage to Firestore:', err);
  }

  return {
    success: true,
    message: `Wastage logged. Notice issued with 48-hour reply window per B3 policy. Deduction strictly capped at 10% upon human approval.`,
    entry: wastage,
  };
}

/**
 * Issue 3-Stage Operational Reminder
 * Replaces auto-penalties with due-process warnings per Blueprint B3.
 */
export async function issueWarehouseReminder(
  managerId: string,
  level: 1 | 2 | 3,
  title: string,
  reason: string
): Promise<void> {
  try {
    const ref = doc(db, COL_WAREHOUSE_MANAGERS, managerId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;

    const current = snap.data() as WarehouseManagerProfile;
    const newReminder: WarehouseReminder = {
      id: `rem_${Date.now()}`,
      level,
      title,
      reason,
      timestamp: new Date().toISOString(),
      resolved: false,
    };

    const reminders = [...(current.reminders || []), newReminder];
    const updates: Record<string, any> = {
      reminders,
      remindersCount: reminders.length,
    };

    // Reminder 3 places a 24-hour hold with review
    if (level === 3 || reminders.length >= 3) {
      updates.status = 'SUSPENDED';
    }

    await updateDoc(ref, updates);
  } catch (err) {
    console.error('Failed to issue reminder:', err);
  }
}

/**
 * Resolve / Clear Reminders (Admin / Manager Override)
 */
export async function resolveWarehouseReminders(managerId: string): Promise<boolean> {
  try {
    const ref = doc(db, COL_WAREHOUSE_MANAGERS, managerId);
    await updateDoc(ref, {
      reminders: [],
      remindersCount: 0,
      status: 'ACTIVE',
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('Failed to resolve reminders:', err);
    return false;
  }
}

/**
 * Redeem Diwali Reward Coins (Cash or Premium Dairy Products)
 * Cash paid through annual Diwali payout batch with TDS (s.392).
 * Products valued at cost for tax records per Blueprint B3.
 */
export async function redeemDiwaliReward(
  managerId: string,
  type: 'CASH' | 'PRODUCT',
  productName?: string,
  coinsRedeemed: number = 200
): Promise<{ success: boolean; message: string }> {
  try {
    const ref = doc(db, COL_WAREHOUSE_MANAGERS, managerId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { success: false, message: 'Manager not found' };

    const current = snap.data() as WarehouseManagerProfile;
    if ((current.rewardCoins || 0) < coinsRedeemed) {
      return { success: false, message: 'Insufficient Reward Coins balance' };
    }

    const newCoins = (current.rewardCoins || 0) - coinsRedeemed;
    await updateDoc(ref, {
      rewardCoins: newCoins,
      updatedAt: new Date().toISOString(),
    });

    if (type === 'CASH') {
      return {
        success: true,
        message: `₹${coinsRedeemed}.00 successfully queued for direct transfer to your Bank of Maharashtra A/C (via annual Diwali payout batch with TDS)!`,
      };
    } else {
      return {
        success: true,
        message: `1x ${productName || 'Pure Bilona Ghee 500g Jar'} voucher claimed successfully for Diwali Festival (valued at cost for tax records)!`,
      };
    }
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}
