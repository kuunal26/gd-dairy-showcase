import { z } from 'zod';
// Regex for standard Indian 10-digit mobile number
export const IndianPhoneRegex = /^[6-9]\d{9}$/;
// Regex for 6-digit Indian Postal PIN code
export const IndianPincodeRegex = /^[1-9][0-9]{5}$/;
// Regex for Opaque Secure Bag QR: BAG-[A-Z0-9]{4}-[A-Z0-9]{4}
export const BagQrRegex = /^BAG-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
export const AuthLoginSchema = z.object({
    phone: z
        .string()
        .trim()
        .transform((val) => val.replace(/\D/g, ''))
        .refine((val) => IndianPhoneRegex.test(val), {
        message: 'Please enter a valid 10-digit Indian mobile number',
    }),
    otp: z
        .string()
        .length(6, 'OTP must be exactly 6 digits')
        .regex(/^\d+$/, 'OTP must be numeric')
        .optional(),
});
export const CustomerAddressSchema = z.object({
    address_line1: z.string().min(5, 'Address line 1 must be at least 5 characters'),
    address_line2: z.string().optional().nullable(),
    apartment_society: z.string().min(2, 'Society / Apartment name is required'),
    tower_wing: z.string().optional().nullable(),
    flat_number: z.string().min(1, 'Flat / House number is required'),
    floor_number: z.number().int().optional().nullable(),
    landmark: z.string().optional().nullable(),
    pincode: z.string().regex(IndianPincodeRegex, 'Invalid 6-digit Indian PIN code'),
    latitude: z.number().min(-90).max(90).optional().nullable(),
    longitude: z.number().min(-180).max(180).optional().nullable(),
    delivery_instructions: z.string().max(250).optional().nullable(),
    door_photo_url: z.string().url().optional().nullable(),
    is_default: z.boolean().default(true),
});
export const SubscriptionItemSchema = z.object({
    product_id: z.string().uuid('Invalid product ID'),
    shift_id: z.string().uuid('Invalid shift ID'),
    days_of_week: z
        .array(z.number().int().min(1).max(7))
        .min(1, 'Select at least one delivery day of the week'),
    quantity: z.number().int().min(1, 'Quantity must be at least 1 unit'),
});
export const CreateSubscriptionSchema = z.object({
    organization_id: z.string().uuid('Invalid organization ID'),
    customer_id: z.string().uuid('Invalid customer ID'),
    address_id: z.string().uuid('Invalid delivery address ID'),
    start_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
    end_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD')
        .optional()
        .nullable(),
    billing_frequency: z.enum(['DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY']).default('MONTHLY'),
    items: z.array(SubscriptionItemSchema).min(1, 'At least one subscription item is required'),
});
export const SubscriptionExceptionSchema = z.object({
    subscription_id: z.string().uuid(),
    exception_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    shift_id: z.string().uuid().optional().nullable(),
    action: z.enum(['SKIP', 'QUANTITY_OVERRIDE']),
    product_id: z.string().uuid().optional().nullable(),
    override_quantity: z.number().int().min(0).optional().nullable(),
    reason: z.string().max(200).optional().nullable(),
});
export const CreateExtraOrderSchema = z.object({
    organization_id: z.string().uuid(),
    customer_id: z.string().uuid(),
    address_id: z.string().uuid(),
    service_zone_id: z.string().uuid(),
    delivery_shift_id: z.string().uuid(),
    delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    items: z
        .array(z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().min(1),
    }))
        .min(1, 'At least one product required'),
});
export const ScanVerificationSchema = z.object({
    actor_id: z.string().uuid(),
    bag_id: z.string().uuid().optional().nullable(),
    order_id: z.string().uuid().optional().nullable(),
    scan_type: z.enum([
        'PRODUCT_PICK',
        'BAG_PACK_SEAL',
        'RIDER_HANDOVER_VERIFY',
        'RIDER_DISPATCH',
        'CUSTOMER_DELIVERY_DROP',
        'RETURN_CHECKIN',
    ]),
    scanned_code: z.string().min(1, 'Barcode / QR code cannot be empty'),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
    client_timestamp: z.string().datetime(),
    idempotency_key: z.string().min(8),
});
export const DeliveryProofSubmissionSchema = z.object({
    delivery_id: z.string().uuid(),
    proof_type: z.enum(['PHOTO_AND_GPS', 'OTP_CODE', 'SIGNATURE']),
    gps_latitude: z.number().min(-90).max(90),
    gps_longitude: z.number().min(-180).max(180),
    gps_accuracy_meters: z.number().positive().optional().nullable(),
    photo_storage_path: z.string().min(5).optional().nullable(),
    otp_code: z.string().length(4).optional().nullable(),
    cash_collected: z.number().min(0).default(0),
});
export const InventoryAdjustmentSchema = z.object({
    organization_id: z.string().uuid(),
    product_id: z.string().uuid(),
    batch_id: z.string().uuid(),
    location_id: z.string().uuid(),
    movement_type: z.enum([
        'RECEIVE',
        'RESERVE',
        'UNRESERVE',
        'PICK',
        'DISPATCH',
        'DELIVER',
        'RETURN_RESTOCK',
        'DAMAGE_WRITE_OFF',
        'EXPIRE_WRITE_OFF',
        'AUDIT_ADJUSTMENT',
    ]),
    quantity_delta: z.number().int(),
    reason: z.string().min(3, 'Audit reason is mandatory for inventory modifications'),
    reference_id: z.string().uuid().optional().nullable(),
});
export const ComplaintSubmissionSchema = z.object({
    customer_id: z.string().uuid(),
    order_id: z.string().uuid().optional().nullable(),
    category: z.enum([
        'LEAKAGE_OR_DAMAGE',
        'DELIVERY_DELAY',
        'WRONG_ITEM',
        'NOT_DELIVERED',
        'QUALITY_OR_SOUR',
        'RIDER_BEHAVIOR',
        'BILLING_DISPUTE',
    ]),
    description: z.string().min(10, 'Please provide at least 10 characters explaining the issue'),
});
export const OrderStatusTransitionSchema = z.object({
    order_id: z.string().uuid(),
    current_status: z.string(),
    next_status: z.enum([
        'SCHEDULED',
        'PICKING',
        'PACKED_AND_SCANNED',
        'READY_FOR_HANDOVER',
        'ASSIGNED_TO_RIDER',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'ON_HOLD',
        'CANCELLED',
        'FAILED_DELIVERY',
        'RETURNED',
        'PARTIALLY_DELIVERED',
    ]),
    actor_id: z.string().uuid(),
    reason: z.string().optional(),
});
//# sourceMappingURL=index.js.map