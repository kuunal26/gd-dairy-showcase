import { OrderStatus, ShiftCode, ProductBatch, PriceRule } from '@milk-dist/shared-types';
/**
 * 1. Operational Shift & Cutoff Rules (Asia/Kolkata UTC+05:30)
 *
 * Morning Shift: 06:00 - 09:00 IST
 * Cutoff: 21:00 IST previous day
 *
 * Evening Shift: 19:00 - 21:00 IST
 * Cutoff: 15:00 IST same day
 */
export declare function getISTDateTime(dateStr: string, timeStr: string): Date;
export declare function getCutoffDateTime(shiftCode: ShiftCode, deliveryDateStr: string): Date;
export declare function isOrderModificationAllowed(shiftCode: ShiftCode, deliveryDateStr: string, now?: Date): boolean;
export declare function isValidStatusTransition(currentStatus: OrderStatus, nextStatus: OrderStatus): {
    allowed: boolean;
    reason?: string;
};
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
export declare function allocateBatchesFEFO(requiredQuantity: number, candidates: BatchStockCandidate[], currentDate?: Date): BatchAllocationResult;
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
export declare function resolveItemPrice(item: PricingInputItem, rules: PriceRule[], deliveryDateStr: string): PricingOutputItem;
/**
 * 5. Order Total Aggregator
 */
export declare function calculateOrderTotals(items: PricingOutputItem[], customDeliveryFee?: number, discountAmount?: number, taxRate?: number): {
    subtotal: number;
    deliveryFee: number;
    taxAmount: number;
    discountAmount: number;
    total: number;
};
//# sourceMappingURL=index.d.ts.map