import { describe, it, expect } from 'vitest';
import { getCutoffDateTime, isOrderModificationAllowed, isValidStatusTransition, allocateBatchesFEFO, resolveItemPrice, calculateOrderTotals, } from '../index';
describe('Operational Shift Cutoff Rules (Asia/Kolkata)', () => {
    it('correctly calculates morning shift cutoff as 21:00 IST on previous day', () => {
        // Delivery date: 2026-10-18
        const cutoff = getCutoffDateTime('MORNING', '2026-10-18');
        // Previous day: 2026-10-17 21:00 IST = 2026-10-17 15:30 UTC
        expect(cutoff.toISOString()).toBe('2026-10-17T15:30:00.000Z');
    });
    it('correctly calculates evening shift cutoff as 15:00 IST on delivery day', () => {
        // Delivery date: 2026-10-18
        const cutoff = getCutoffDateTime('EVENING', '2026-10-18');
        // Delivery day: 2026-10-18 15:00 IST = 2026-10-18 09:30 UTC
        expect(cutoff.toISOString()).toBe('2026-10-18T09:30:00.000Z');
    });
    it('allows modifications before cutoff and rejects after cutoff', () => {
        const deliveryDate = '2026-10-18';
        // 2026-10-17 12:00 UTC = 17:30 IST (before 21:00 IST cutoff)
        const beforeMorningCutoff = new Date('2026-10-17T12:00:00.000Z');
        expect(isOrderModificationAllowed('MORNING', deliveryDate, beforeMorningCutoff)).toBe(true);
        // 2026-10-17 16:00 UTC = 21:30 IST (after 21:00 IST cutoff)
        const afterMorningCutoff = new Date('2026-10-17T16:00:00.000Z');
        expect(isOrderModificationAllowed('MORNING', deliveryDate, afterMorningCutoff)).toBe(false);
    });
});
describe('Order Status State Machine', () => {
    it('permits valid linear progression', () => {
        expect(isValidStatusTransition('SCHEDULED', 'PICKING').allowed).toBe(true);
        expect(isValidStatusTransition('PICKING', 'PACKED_AND_SCANNED').allowed).toBe(true);
        expect(isValidStatusTransition('PACKED_AND_SCANNED', 'READY_FOR_HANDOVER').allowed).toBe(true);
        expect(isValidStatusTransition('READY_FOR_HANDOVER', 'ASSIGNED_TO_RIDER').allowed).toBe(true);
        expect(isValidStatusTransition('ASSIGNED_TO_RIDER', 'OUT_FOR_DELIVERY').allowed).toBe(true);
        expect(isValidStatusTransition('OUT_FOR_DELIVERY', 'DELIVERED').allowed).toBe(true);
    });
    it('disallows invalid state jumps that bypass picking or handover', () => {
        const jumpToDelivered = isValidStatusTransition('SCHEDULED', 'DELIVERED');
        expect(jumpToDelivered.allowed).toBe(false);
        expect(jumpToDelivered.reason).toContain('Illegal state jump');
        const jumpFromPickingToOut = isValidStatusTransition('PICKING', 'OUT_FOR_DELIVERY');
        expect(jumpFromPickingToOut.allowed).toBe(false);
    });
    it('permits exception transitions such as CANCELLED or FAILED_DELIVERY', () => {
        expect(isValidStatusTransition('SCHEDULED', 'CANCELLED').allowed).toBe(true);
        expect(isValidStatusTransition('OUT_FOR_DELIVERY', 'FAILED_DELIVERY').allowed).toBe(true);
        expect(isValidStatusTransition('OUT_FOR_DELIVERY', 'RETURNED').allowed).toBe(true);
    });
});
describe('FEFO (First Expired, First Out) Batch Allocation Engine', () => {
    const baseBatch = {
        organization_id: 'org-1',
        product_id: 'prod-milk-1',
        manufactured_at: '2026-10-16T04:00:00Z',
        received_quantity: 100,
        cost_price_per_unit: 45,
        created_at: '2026-10-16T04:30:00Z',
    };
    it('allocates from earliest expiring batch first', () => {
        const candidates = [
            {
                batch: {
                    ...baseBatch,
                    id: 'batch-later',
                    batch_number: 'B-OCT18',
                    expires_at: '2026-10-18T23:59:59Z',
                    quality_test_status: 'PASSED',
                },
                availableQuantity: 10,
            },
            {
                batch: {
                    ...baseBatch,
                    id: 'batch-earlier',
                    batch_number: 'B-OCT17',
                    expires_at: '2026-10-17T23:59:59Z',
                    quality_test_status: 'PASSED',
                },
                availableQuantity: 5,
            },
        ];
        const result = allocateBatchesFEFO(7, candidates, new Date('2026-10-16T12:00:00Z'));
        expect(result.totalAllocated).toBe(7);
        expect(result.shortage).toBe(0);
        expect(result.allocations).toHaveLength(2);
        // First 5 units from B-OCT17
        expect(result.allocations[0].batchId).toBe('batch-earlier');
        expect(result.allocations[0].allocatedQuantity).toBe(5);
        // Remaining 2 units from B-OCT18
        expect(result.allocations[1].batchId).toBe('batch-later');
        expect(result.allocations[1].allocatedQuantity).toBe(2);
    });
    it('ignores expired or quality-rejected batches', () => {
        const candidates = [
            {
                batch: {
                    ...baseBatch,
                    id: 'batch-expired',
                    batch_number: 'B-EXPIRED',
                    expires_at: '2026-10-15T23:59:59Z', // already expired relative to Oct 16
                    quality_test_status: 'PASSED',
                },
                availableQuantity: 20,
            },
            {
                batch: {
                    ...baseBatch,
                    id: 'batch-qc-failed',
                    batch_number: 'B-FAILED',
                    expires_at: '2026-10-18T23:59:59Z',
                    quality_test_status: 'REJECTED',
                },
                availableQuantity: 20,
            },
            {
                batch: {
                    ...baseBatch,
                    id: 'batch-good',
                    batch_number: 'B-GOOD',
                    expires_at: '2026-10-17T23:59:59Z',
                    quality_test_status: 'PASSED',
                },
                availableQuantity: 3,
            },
        ];
        const result = allocateBatchesFEFO(5, candidates, new Date('2026-10-16T12:00:00Z'));
        expect(result.totalAllocated).toBe(3);
        expect(result.shortage).toBe(2); // 2 units short because only 3 good units available
        expect(result.allocations).toHaveLength(1);
        expect(result.allocations[0].batchId).toBe('batch-good');
    });
});
describe('Effective-Dated Pricing Engine', () => {
    const sampleRules = [
        {
            id: 'rule-general',
            organization_id: 'org-1',
            product_id: 'prod-milk-1',
            service_zone_id: null,
            delivery_shift_id: null,
            base_price_unit: 35.0,
            delivery_surcharge: 5.0,
            effective_from: '2026-01-01',
            effective_to: null,
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
        },
        {
            id: 'rule-zone-specific',
            organization_id: 'org-1',
            product_id: 'prod-milk-1',
            service_zone_id: 'zone-kothrud',
            delivery_shift_id: null,
            base_price_unit: 37.0,
            delivery_surcharge: 2.0,
            effective_from: '2026-01-01',
            effective_to: null,
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
        },
    ];
    it('selects zone-specific price rule over general rule when zone matches', () => {
        const pricedItem = resolveItemPrice({
            productId: 'prod-milk-1',
            quantity: 2,
            serviceZoneId: 'zone-kothrud',
        }, sampleRules, '2026-10-18');
        expect(pricedItem.appliedRuleId).toBe('rule-zone-specific');
        expect(pricedItem.unitPrice).toBe(37.0);
        expect(pricedItem.totalPrice).toBe(74.0);
        expect(pricedItem.deliverySurcharge).toBe(2.0);
    });
    it('falls back to general rule when zone does not match', () => {
        const pricedItem = resolveItemPrice({
            productId: 'prod-milk-1',
            quantity: 3,
            serviceZoneId: 'zone-other',
        }, sampleRules, '2026-10-18');
        expect(pricedItem.appliedRuleId).toBe('rule-general');
        expect(pricedItem.unitPrice).toBe(35.0);
        expect(pricedItem.totalPrice).toBe(105.0);
    });
    it('aggregates order totals accurately with delivery fee and tax', () => {
        const item1 = resolveItemPrice({ productId: 'prod-milk-1', quantity: 2, serviceZoneId: 'zone-kothrud' }, sampleRules, '2026-10-18');
        const totals = calculateOrderTotals([item1], undefined, 0, 0.05); // 5% GST
        // Subtotal: 74.00, Delivery fee: 2.00, Tax (5% of 74): 3.70 -> Total: 79.70
        expect(totals.subtotal).toBe(74.0);
        expect(totals.deliveryFee).toBe(2.0);
        expect(totals.taxAmount).toBe(3.7);
        expect(totals.total).toBe(79.7);
    });
});
//# sourceMappingURL=business-rules.test.js.map