import {
  OrderStatus,
  ShiftCode,
  ProductBatch,
  PriceRule,
} from '@milk-dist/shared-types';

/**
 * 1. Operational Shift & Cutoff Rules (Asia/Kolkata UTC+05:30)
 *
 * Morning Shift: 06:00 - 09:00 IST
 * Cutoff: 21:00 IST previous day
 *
 * Evening Shift: 19:00 - 21:00 IST
 * Cutoff: 15:00 IST same day
 */

// Helper to construct a Date object in IST for a given date string (YYYY-MM-DD) and time (HH:mm)
export function getISTDateTime(dateStr: string, timeStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);
  // IST is UTC + 5:30 -> UTC milliseconds = IST milliseconds - 5.5 hours
  const utcDate = new Date(Date.UTC(year, month - 1, day, hours - 5, minutes - 30, 0, 0));
  return utcDate;
}

export function getCutoffDateTime(shiftCode: ShiftCode, deliveryDateStr: string): Date {
  const [year, month, day] = deliveryDateStr.split('-').map(Number);

  if (shiftCode === 'MORNING') {
    // Cutoff is 21:00 IST of the day before delivery
    const prevDate = new Date(Date.UTC(year, month - 1, day - 1));
    const prevDateStr = prevDate.toISOString().slice(0, 10);
    return getISTDateTime(prevDateStr, '21:00');
  } else {
    // Evening Shift cutoff is 15:00 IST on delivery date
    return getISTDateTime(deliveryDateStr, '15:00');
  }
}

export function isOrderModificationAllowed(
  shiftCode: ShiftCode,
  deliveryDateStr: string,
  now: Date = new Date()
): boolean {
  const cutoff = getCutoffDateTime(shiftCode, deliveryDateStr);
  return now.getTime() <= cutoff.getTime();
}

/**
 * 2. Order Status State Machine Validator
 * Enforces strict workflow progression:
 * Scheduled -> Picking -> Packed and Scanned -> Ready for Handover -> Assigned to Rider -> Out for Delivery -> Delivered
 * Plus controlled exceptions: On Hold, Cancelled, Failed Delivery, Returned, Partially Delivered
 */

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  SCHEDULED: ['PICKING', 'ON_HOLD', 'CANCELLED'],
  PICKING: ['PACKED_AND_SCANNED', 'ON_HOLD', 'CANCELLED'],
  PACKED_AND_SCANNED: ['READY_FOR_HANDOVER', 'ON_HOLD', 'CANCELLED'],
  READY_FOR_HANDOVER: ['ASSIGNED_TO_RIDER', 'ON_HOLD'],
  ASSIGNED_TO_RIDER: ['OUT_FOR_DELIVERY', 'READY_FOR_HANDOVER', 'ON_HOLD'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED_DELIVERY', 'RETURNED', 'PARTIALLY_DELIVERED'],
  DELIVERED: [], // Terminal normal state
  ON_HOLD: ['SCHEDULED', 'PICKING', 'CANCELLED'],
  CANCELLED: [], // Terminal
  FAILED_DELIVERY: ['SCHEDULED', 'RETURNED'], // Can be rescheduled or returned
  RETURNED: [], // Terminal
  PARTIALLY_DELIVERED: [], // Terminal
};

export function isValidStatusTransition(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus
): { allowed: boolean; reason?: string } {
  if (currentStatus === nextStatus) {
    return { allowed: true };
  }

  const validTargets = ALLOWED_TRANSITIONS[currentStatus];
  if (!validTargets || !validTargets.includes(nextStatus)) {
    return {
      allowed: false,
      reason: `Illegal state jump from '${currentStatus}' to '${nextStatus}'. Workflow steps cannot be bypassed.`,
    };
  }

  return { allowed: true };
}

/**
 * 3. FEFO (First Expired, First Out) Batch Allocation Engine
 * Given a required product quantity, allocates available inventory from batches
 * with the earliest expiration date. Rejects expired batches or batches with failed QC.
 */

export interface BatchStockCandidate {
  batch: ProductBatch;
  availableQuantity: number;
}

export interface BatchAllocationResult {
  allocations: Array<{
    batchId: string;
    batchNumber: string;
    allocatedQuantity: number;
    expiresAt: string;
  }>;
  totalAllocated: number;
  shortage: number;
}

export function allocateBatchesFEFO(
  requiredQuantity: number,
  candidates: BatchStockCandidate[],
  currentDate: Date = new Date()
): BatchAllocationResult {
  // Filter out expired batches or batches that failed QC
  const validBatches = candidates
    .filter(
      (c) =>
        c.batch.quality_test_status === 'PASSED' &&
        new Date(c.batch.expires_at).getTime() > currentDate.getTime() &&
        c.availableQuantity > 0
    )
    .sort(
      (a, b) =>
        new Date(a.batch.expires_at).getTime() - new Date(b.batch.expires_at).getTime()
    );

  let remainingToAllocate = requiredQuantity;
  const allocations: BatchAllocationResult['allocations'] = [];

  for (const candidate of validBatches) {
    if (remainingToAllocate <= 0) break;

    const allocQuantity = Math.min(candidate.availableQuantity, remainingToAllocate);
    if (allocQuantity > 0) {
      allocations.push({
        batchId: candidate.batch.id,
        batchNumber: candidate.batch.batch_number,
        allocatedQuantity: allocQuantity,
        expiresAt: candidate.batch.expires_at,
      });
      remainingToAllocate -= allocQuantity;
    }
  }

  const totalAllocated = requiredQuantity - remainingToAllocate;
  return {
    allocations,
    totalAllocated,
    shortage: remainingToAllocate,
  };
}

/**
 * 4. Effective-Dated Price Calculation Engine
 * Resolves price snapshot for an order item using matching price rules.
 */

export interface PricingInputItem {
  productId: string;
  quantity: number;
  serviceZoneId?: string | null;
  shiftId?: string | null;
}

export interface PricingOutputItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  deliverySurcharge: number;
  totalPrice: number;
  appliedRuleId?: string;
}

export function resolveItemPrice(
  item: PricingInputItem,
  rules: PriceRule[],
  deliveryDateStr: string
): PricingOutputItem {
  const deliveryTime = new Date(deliveryDateStr).getTime();

  // Find most specific active rule
  // Specificity hierarchy: (product + zone + shift) > (product + zone) > (product + shift) > (product)
  const candidateRules = rules.filter((r) => {
    if (!r.is_active || r.product_id !== item.productId) return false;
    const fromTime = new Date(r.effective_from).getTime();
    if (deliveryTime < fromTime) return false;
    if (r.effective_to) {
      const toTime = new Date(r.effective_to).getTime();
      if (deliveryTime > toTime) return false;
    }
    return true;
  });

  // Score candidates
  let bestRule: PriceRule | null = null;
  let highestScore = -1;

  for (const r of candidateRules) {
    let score = 1;
    if (r.service_zone_id && r.service_zone_id === item.serviceZoneId) {
      score += 4;
    } else if (r.service_zone_id && r.service_zone_id !== item.serviceZoneId) {
      continue; // Mismatch
    }

    if (r.delivery_shift_id && r.delivery_shift_id === item.shiftId) {
      score += 2;
    } else if (r.delivery_shift_id && r.delivery_shift_id !== item.shiftId) {
      continue; // Mismatch
    }

    if (score > highestScore) {
      highestScore = score;
      bestRule = r;
    }
  }

  const unitPrice = bestRule ? Number(bestRule.base_price_unit) : 0;
  const deliverySurcharge = bestRule ? Number(bestRule.delivery_surcharge) : 0;
  const totalPrice = unitPrice * item.quantity;

  return {
    productId: item.productId,
    quantity: item.quantity,
    unitPrice,
    deliverySurcharge,
    totalPrice,
    appliedRuleId: bestRule?.id,
  };
}

/**
 * 5. Order Total Aggregator
 */
export function calculateOrderTotals(
  items: PricingOutputItem[],
  customDeliveryFee?: number,
  discountAmount = 0,
  taxRate = 0
): {
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
} {
  const subtotal = items.reduce((acc, curr) => acc + curr.totalPrice, 0);
  const calculatedDelivery = customDeliveryFee ?? items.reduce((acc, curr) => acc + curr.deliverySurcharge, 0);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number((taxableBase * taxRate).toFixed(2));
  const total = Number((taxableBase + calculatedDelivery + taxAmount).toFixed(2));

  return {
    subtotal,
    deliveryFee: calculatedDelivery,
    taxAmount,
    discountAmount,
    total,
  };
}
