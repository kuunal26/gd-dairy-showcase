import { z } from 'zod';
export declare const IndianPhoneRegex: RegExp;
export declare const IndianPincodeRegex: RegExp;
export declare const BagQrRegex: RegExp;
export declare const AuthLoginSchema: z.ZodObject<{
    phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    otp: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    phone: string;
    otp?: string | undefined;
}, {
    phone: string;
    otp?: string | undefined;
}>;
export declare const CustomerAddressSchema: z.ZodObject<{
    address_line1: z.ZodString;
    address_line2: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    apartment_society: z.ZodString;
    tower_wing: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    flat_number: z.ZodString;
    floor_number: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    landmark: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    pincode: z.ZodString;
    latitude: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    longitude: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    delivery_instructions: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    door_photo_url: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    is_default: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    address_line1: string;
    apartment_society: string;
    flat_number: string;
    pincode: string;
    is_default: boolean;
    address_line2?: string | null | undefined;
    tower_wing?: string | null | undefined;
    floor_number?: number | null | undefined;
    landmark?: string | null | undefined;
    latitude?: number | null | undefined;
    longitude?: number | null | undefined;
    delivery_instructions?: string | null | undefined;
    door_photo_url?: string | null | undefined;
}, {
    address_line1: string;
    apartment_society: string;
    flat_number: string;
    pincode: string;
    address_line2?: string | null | undefined;
    tower_wing?: string | null | undefined;
    floor_number?: number | null | undefined;
    landmark?: string | null | undefined;
    latitude?: number | null | undefined;
    longitude?: number | null | undefined;
    delivery_instructions?: string | null | undefined;
    door_photo_url?: string | null | undefined;
    is_default?: boolean | undefined;
}>;
export declare const SubscriptionItemSchema: z.ZodObject<{
    product_id: z.ZodString;
    shift_id: z.ZodString;
    days_of_week: z.ZodArray<z.ZodNumber, "many">;
    quantity: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    product_id: string;
    shift_id: string;
    days_of_week: number[];
    quantity: number;
}, {
    product_id: string;
    shift_id: string;
    days_of_week: number[];
    quantity: number;
}>;
export declare const CreateSubscriptionSchema: z.ZodObject<{
    organization_id: z.ZodString;
    customer_id: z.ZodString;
    address_id: z.ZodString;
    start_date: z.ZodString;
    end_date: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    billing_frequency: z.ZodDefault<z.ZodEnum<["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY"]>>;
    items: z.ZodArray<z.ZodObject<{
        product_id: z.ZodString;
        shift_id: z.ZodString;
        days_of_week: z.ZodArray<z.ZodNumber, "many">;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        product_id: string;
        shift_id: string;
        days_of_week: number[];
        quantity: number;
    }, {
        product_id: string;
        shift_id: string;
        days_of_week: number[];
        quantity: number;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    organization_id: string;
    customer_id: string;
    address_id: string;
    start_date: string;
    billing_frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY";
    items: {
        product_id: string;
        shift_id: string;
        days_of_week: number[];
        quantity: number;
    }[];
    end_date?: string | null | undefined;
}, {
    organization_id: string;
    customer_id: string;
    address_id: string;
    start_date: string;
    items: {
        product_id: string;
        shift_id: string;
        days_of_week: number[];
        quantity: number;
    }[];
    end_date?: string | null | undefined;
    billing_frequency?: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | undefined;
}>;
export declare const SubscriptionExceptionSchema: z.ZodObject<{
    subscription_id: z.ZodString;
    exception_date: z.ZodString;
    shift_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    action: z.ZodEnum<["SKIP", "QUANTITY_OVERRIDE"]>;
    product_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    override_quantity: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    subscription_id: string;
    exception_date: string;
    action: "SKIP" | "QUANTITY_OVERRIDE";
    product_id?: string | null | undefined;
    shift_id?: string | null | undefined;
    override_quantity?: number | null | undefined;
    reason?: string | null | undefined;
}, {
    subscription_id: string;
    exception_date: string;
    action: "SKIP" | "QUANTITY_OVERRIDE";
    product_id?: string | null | undefined;
    shift_id?: string | null | undefined;
    override_quantity?: number | null | undefined;
    reason?: string | null | undefined;
}>;
export declare const CreateExtraOrderSchema: z.ZodObject<{
    organization_id: z.ZodString;
    customer_id: z.ZodString;
    address_id: z.ZodString;
    service_zone_id: z.ZodString;
    delivery_shift_id: z.ZodString;
    delivery_date: z.ZodString;
    items: z.ZodArray<z.ZodObject<{
        product_id: z.ZodString;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        product_id: string;
        quantity: number;
    }, {
        product_id: string;
        quantity: number;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    organization_id: string;
    customer_id: string;
    address_id: string;
    items: {
        product_id: string;
        quantity: number;
    }[];
    service_zone_id: string;
    delivery_shift_id: string;
    delivery_date: string;
}, {
    organization_id: string;
    customer_id: string;
    address_id: string;
    items: {
        product_id: string;
        quantity: number;
    }[];
    service_zone_id: string;
    delivery_shift_id: string;
    delivery_date: string;
}>;
export declare const ScanVerificationSchema: z.ZodObject<{
    actor_id: z.ZodString;
    bag_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    order_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    scan_type: z.ZodEnum<["PRODUCT_PICK", "BAG_PACK_SEAL", "RIDER_HANDOVER_VERIFY", "RIDER_DISPATCH", "CUSTOMER_DELIVERY_DROP", "RETURN_CHECKIN"]>;
    scanned_code: z.ZodString;
    latitude: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    longitude: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    client_timestamp: z.ZodString;
    idempotency_key: z.ZodString;
}, "strip", z.ZodTypeAny, {
    actor_id: string;
    scan_type: "PRODUCT_PICK" | "BAG_PACK_SEAL" | "RIDER_HANDOVER_VERIFY" | "RIDER_DISPATCH" | "CUSTOMER_DELIVERY_DROP" | "RETURN_CHECKIN";
    scanned_code: string;
    client_timestamp: string;
    idempotency_key: string;
    latitude?: number | null | undefined;
    longitude?: number | null | undefined;
    bag_id?: string | null | undefined;
    order_id?: string | null | undefined;
}, {
    actor_id: string;
    scan_type: "PRODUCT_PICK" | "BAG_PACK_SEAL" | "RIDER_HANDOVER_VERIFY" | "RIDER_DISPATCH" | "CUSTOMER_DELIVERY_DROP" | "RETURN_CHECKIN";
    scanned_code: string;
    client_timestamp: string;
    idempotency_key: string;
    latitude?: number | null | undefined;
    longitude?: number | null | undefined;
    bag_id?: string | null | undefined;
    order_id?: string | null | undefined;
}>;
export declare const DeliveryProofSubmissionSchema: z.ZodObject<{
    delivery_id: z.ZodString;
    proof_type: z.ZodEnum<["PHOTO_AND_GPS", "OTP_CODE", "SIGNATURE"]>;
    gps_latitude: z.ZodNumber;
    gps_longitude: z.ZodNumber;
    gps_accuracy_meters: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    photo_storage_path: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    otp_code: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    cash_collected: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    delivery_id: string;
    proof_type: "PHOTO_AND_GPS" | "OTP_CODE" | "SIGNATURE";
    gps_latitude: number;
    gps_longitude: number;
    cash_collected: number;
    gps_accuracy_meters?: number | null | undefined;
    photo_storage_path?: string | null | undefined;
    otp_code?: string | null | undefined;
}, {
    delivery_id: string;
    proof_type: "PHOTO_AND_GPS" | "OTP_CODE" | "SIGNATURE";
    gps_latitude: number;
    gps_longitude: number;
    gps_accuracy_meters?: number | null | undefined;
    photo_storage_path?: string | null | undefined;
    otp_code?: string | null | undefined;
    cash_collected?: number | undefined;
}>;
export declare const InventoryAdjustmentSchema: z.ZodObject<{
    organization_id: z.ZodString;
    product_id: z.ZodString;
    batch_id: z.ZodString;
    location_id: z.ZodString;
    movement_type: z.ZodEnum<["RECEIVE", "RESERVE", "UNRESERVE", "PICK", "DISPATCH", "DELIVER", "RETURN_RESTOCK", "DAMAGE_WRITE_OFF", "EXPIRE_WRITE_OFF", "AUDIT_ADJUSTMENT"]>;
    quantity_delta: z.ZodNumber;
    reason: z.ZodString;
    reference_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    product_id: string;
    organization_id: string;
    reason: string;
    batch_id: string;
    location_id: string;
    movement_type: "RECEIVE" | "RESERVE" | "UNRESERVE" | "PICK" | "DISPATCH" | "DELIVER" | "RETURN_RESTOCK" | "DAMAGE_WRITE_OFF" | "EXPIRE_WRITE_OFF" | "AUDIT_ADJUSTMENT";
    quantity_delta: number;
    reference_id?: string | null | undefined;
}, {
    product_id: string;
    organization_id: string;
    reason: string;
    batch_id: string;
    location_id: string;
    movement_type: "RECEIVE" | "RESERVE" | "UNRESERVE" | "PICK" | "DISPATCH" | "DELIVER" | "RETURN_RESTOCK" | "DAMAGE_WRITE_OFF" | "EXPIRE_WRITE_OFF" | "AUDIT_ADJUSTMENT";
    quantity_delta: number;
    reference_id?: string | null | undefined;
}>;
export declare const ComplaintSubmissionSchema: z.ZodObject<{
    customer_id: z.ZodString;
    order_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    category: z.ZodEnum<["LEAKAGE_OR_DAMAGE", "DELIVERY_DELAY", "WRONG_ITEM", "NOT_DELIVERED", "QUALITY_OR_SOUR", "RIDER_BEHAVIOR", "BILLING_DISPUTE"]>;
    description: z.ZodString;
}, "strip", z.ZodTypeAny, {
    customer_id: string;
    category: "LEAKAGE_OR_DAMAGE" | "DELIVERY_DELAY" | "WRONG_ITEM" | "NOT_DELIVERED" | "QUALITY_OR_SOUR" | "RIDER_BEHAVIOR" | "BILLING_DISPUTE";
    description: string;
    order_id?: string | null | undefined;
}, {
    customer_id: string;
    category: "LEAKAGE_OR_DAMAGE" | "DELIVERY_DELAY" | "WRONG_ITEM" | "NOT_DELIVERED" | "QUALITY_OR_SOUR" | "RIDER_BEHAVIOR" | "BILLING_DISPUTE";
    description: string;
    order_id?: string | null | undefined;
}>;
export declare const OrderStatusTransitionSchema: z.ZodObject<{
    order_id: z.ZodString;
    current_status: z.ZodString;
    next_status: z.ZodEnum<["SCHEDULED", "PICKING", "PACKED_AND_SCANNED", "READY_FOR_HANDOVER", "ASSIGNED_TO_RIDER", "OUT_FOR_DELIVERY", "DELIVERED", "ON_HOLD", "CANCELLED", "FAILED_DELIVERY", "RETURNED", "PARTIALLY_DELIVERED"]>;
    actor_id: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    actor_id: string;
    order_id: string;
    current_status: string;
    next_status: "SCHEDULED" | "PICKING" | "PACKED_AND_SCANNED" | "READY_FOR_HANDOVER" | "ASSIGNED_TO_RIDER" | "OUT_FOR_DELIVERY" | "DELIVERED" | "ON_HOLD" | "CANCELLED" | "FAILED_DELIVERY" | "RETURNED" | "PARTIALLY_DELIVERED";
    reason?: string | undefined;
}, {
    actor_id: string;
    order_id: string;
    current_status: string;
    next_status: "SCHEDULED" | "PICKING" | "PACKED_AND_SCANNED" | "READY_FOR_HANDOVER" | "ASSIGNED_TO_RIDER" | "OUT_FOR_DELIVERY" | "DELIVERED" | "ON_HOLD" | "CANCELLED" | "FAILED_DELIVERY" | "RETURNED" | "PARTIALLY_DELIVERED";
    reason?: string | undefined;
}>;
//# sourceMappingURL=index.d.ts.map