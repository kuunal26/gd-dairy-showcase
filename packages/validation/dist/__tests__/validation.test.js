import { describe, it, expect } from 'vitest';
import { AuthLoginSchema, CustomerAddressSchema, CreateSubscriptionSchema, DeliveryProofSubmissionSchema, InventoryAdjustmentSchema, BagQrRegex, IndianPhoneRegex, IndianPincodeRegex, } from '../index';
describe('Zod Validation Schemas', () => {
    describe('Indian Phone & PIN Code Validators', () => {
        it('accepts valid 10-digit Indian phone numbers', () => {
            expect(IndianPhoneRegex.test('9822011223')).toBe(true);
            expect(IndianPhoneRegex.test('7755990011')).toBe(true);
            expect(IndianPhoneRegex.test('5822011223')).toBe(false); // Does not start with 6-9
            expect(IndianPhoneRegex.test('982201122')).toBe(false); // 9 digits
        });
        it('accepts valid 6-digit Indian PIN codes', () => {
            expect(IndianPincodeRegex.test('411038')).toBe(true);
            expect(IndianPincodeRegex.test('411045')).toBe(true);
            expect(IndianPincodeRegex.test('011038')).toBe(false); // Cannot start with 0
            expect(IndianPincodeRegex.test('41103')).toBe(false); // 5 digits
        });
        it('validates AuthLoginSchema correctly', () => {
            const valid = AuthLoginSchema.safeParse({ phone: '9822011223' });
            expect(valid.success).toBe(true);
            const invalid = AuthLoginSchema.safeParse({ phone: '12345' });
            expect(invalid.success).toBe(false);
        });
    });
    describe('Customer Address & Subscription Schemas', () => {
        it('validates customer delivery address with pincode and apartment', () => {
            const addressPayload = {
                address_line1: 'Paud Road, Kothrud',
                apartment_society: 'Rohan Ashima',
                flat_number: '402',
                floor_number: 4,
                pincode: '411038',
                latitude: 18.5074,
                longitude: 73.8077,
                delivery_instructions: 'Leave outside safety grill.',
            };
            const result = CustomerAddressSchema.safeParse(addressPayload);
            expect(result.success).toBe(true);
        });
        it('validates CreateSubscriptionSchema requires at least 1 item with valid days of week', () => {
            const validSub = {
                organization_id: '11111111-1111-1111-1111-111111111111',
                customer_id: '55555555-5555-5555-5555-555555555555',
                address_id: 'c1111111-1111-1111-1111-111111111111',
                start_date: '2026-10-01',
                billing_frequency: 'MONTHLY',
                items: [
                    {
                        product_id: 'd2222222-2222-2222-2222-222222222222',
                        shift_id: 'a1111111-1111-1111-1111-111111111111',
                        days_of_week: [1, 2, 3, 4, 5, 6, 7],
                        quantity: 2,
                    },
                ],
            };
            expect(CreateSubscriptionSchema.safeParse(validSub).success).toBe(true);
            // Rejects empty items array
            const emptyItemsSub = { ...validSub, items: [] };
            expect(CreateSubscriptionSchema.safeParse(emptyItemsSub).success).toBe(false);
        });
    });
    describe('Scanning & Delivery Proof Schemas', () => {
        it('validates opaque bag QR format (BAG-XXXX-XXXX)', () => {
            expect(BagQrRegex.test('BAG-8F3A-99B1')).toBe(true);
            expect(BagQrRegex.test('BAG-9921-ABCD')).toBe(true);
            expect(BagQrRegex.test('BAG-123')).toBe(false);
            expect(BagQrRegex.test('PHONE-9822011223')).toBe(false); // Direct PII exposure prohibited
        });
        it('validates DeliveryProofSubmissionSchema requires valid GPS coordinates', () => {
            const validProof = {
                delivery_id: '11111111-1111-1111-1111-111111111111',
                proof_type: 'PHOTO_AND_GPS',
                gps_latitude: 18.5074,
                gps_longitude: 73.8077,
                gps_accuracy_meters: 5.2,
                photo_storage_path: 'delivery-proofs/stop-1-door.jpg',
            };
            expect(DeliveryProofSubmissionSchema.safeParse(validProof).success).toBe(true);
            // Invalid latitude
            const invalidLat = { ...validProof, gps_latitude: 95.0 };
            expect(DeliveryProofSubmissionSchema.safeParse(invalidLat).success).toBe(false);
        });
        it('requires mandatory audit reason for inventory adjustments', () => {
            const validAdjustment = {
                organization_id: '11111111-1111-1111-1111-111111111111',
                product_id: 'd2222222-2222-2222-2222-222222222222',
                batch_id: 'f1111111-1111-1111-1111-111111111111',
                location_id: 'e1111111-1111-1111-1111-111111111111',
                movement_type: 'DAMAGE_WRITE_OFF',
                quantity_delta: -2,
                reason: 'Pouch punctured during cold room crate sorting',
            };
            expect(InventoryAdjustmentSchema.safeParse(validAdjustment).success).toBe(true);
            // Rejects empty reason
            const emptyReason = { ...validAdjustment, reason: '' };
            expect(InventoryAdjustmentSchema.safeParse(emptyReason).success).toBe(false);
        });
    });
});
//# sourceMappingURL=validation.test.js.map