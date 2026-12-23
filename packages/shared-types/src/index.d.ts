/**
 * Enterprise Milk Distribution Management System
 * Shared Domain Types, Enums, and Interfaces
 */
export type UserRole = 'super_admin' | 'admin' | 'dispatcher' | 'warehouse_manager' | 'picker' | 'rider' | 'customer';
export type ShiftCode = 'MORNING' | 'EVENING';
export type PackageType = 'POUCH' | 'GLASS_BOTTLE' | 'TETRA_PAK';
export type QualityTestStatus = 'PENDING' | 'PASSED' | 'REJECTED';
export type LocationType = 'COLD_ROOM' | 'STAGING_BAY' | 'VEHICLE' | 'QUARANTINE';
export type InventoryMovementType = 'RECEIVE' | 'RESERVE' | 'UNRESERVE' | 'PICK' | 'DISPATCH' | 'DELIVER' | 'RETURN_RESTOCK' | 'DAMAGE_WRITE_OFF' | 'EXPIRE_WRITE_OFF' | 'AUDIT_ADJUSTMENT';
export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'EXPIRED' | 'CANCELLED';
export type BillingFrequency = 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
export type ExceptionAction = 'SKIP' | 'QUANTITY_OVERRIDE';
export type OrderType = 'SUBSCRIPTION' | 'ONE_TIME';
export type OrderStatus = 'SCHEDULED' | 'PICKING' | 'PACKED_AND_SCANNED' | 'READY_FOR_HANDOVER' | 'ASSIGNED_TO_RIDER' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'ON_HOLD' | 'CANCELLED' | 'FAILED_DELIVERY' | 'RETURNED' | 'PARTIALLY_DELIVERED';
export type PickerTaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type BagStatus = 'CREATED' | 'PACKED' | 'HANDED_OVER' | 'DELIVERED' | 'RETURNED';
export type ScanType = 'PRODUCT_PICK' | 'BAG_PACK_SEAL' | 'RIDER_HANDOVER_VERIFY' | 'RIDER_DISPATCH' | 'CUSTOMER_DELIVERY_DROP' | 'RETURN_CHECKIN';
export type RiderShiftStatus = 'SCHEDULED' | 'CHECKED_IN' | 'IN_TRANSIT' | 'COMPLETED' | 'ABSENT';
export type VehicleType = 'BIKE' | 'ELECTRIC_SCOOTER' | 'VAN' | 'AUTO';
export type RouteStatus = 'DRAFT' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
export type RouteStopStatus = 'PENDING' | 'ARRIVED' | 'DELIVERED' | 'FAILED' | 'SKIPPED';
export type DeliveryStatus = 'ASSIGNED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'FAILED' | 'RETURNED';
export type ProofType = 'PHOTO_AND_GPS' | 'OTP_CODE' | 'SIGNATURE';
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'VOID';
export type PaymentProvider = 'RAZORPAY' | 'STRIPE' | 'UPI_DIRECT' | 'CASH' | 'WALLET_CREDIT';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
export type RefundStatus = 'PENDING' | 'PROCESSED' | 'FAILED';
export type ComplaintCategory = 'LEAKAGE_OR_DAMAGE' | 'DELIVERY_DELAY' | 'WRONG_ITEM' | 'NOT_DELIVERED' | 'QUALITY_OR_SOUR' | 'RIDER_BEHAVIOR' | 'BILLING_DISPUTE';
export type ComplaintStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'REJECTED';
export type NotificationType = 'ORDER_DELIVERED' | 'ORDER_OUT_FOR_DELIVERY' | 'INVOICE_GENERATED' | 'LOW_WALLET_BALANCE' | 'DELIVERY_EXCEPTION' | 'COMPLAINT_UPDATE';
export interface BaseEntity {
    id: string;
    created_at: string;
    updated_at?: string;
}
export interface Organization extends BaseEntity {
    name: string;
    slug: string;
    contact_email: string;
    contact_phone: string;
    timezone: string;
    currency: string;
}
export interface Profile extends BaseEntity {
    organization_id: string;
    full_name: string;
    phone: string;
    email?: string | null;
    avatar_url?: string | null;
    is_active: boolean;
}
export interface UserRoleRecord {
    id: string;
    user_id: string;
    organization_id: string;
    role: UserRole;
    created_at: string;
}
export interface CustomerAddress extends BaseEntity {
    organization_id: string;
    customer_id: string;
    service_zone_id?: string | null;
    address_line1: string;
    address_line2?: string | null;
    apartment_society?: string | null;
    tower_wing?: string | null;
    flat_number: string;
    floor_number?: number | null;
    landmark?: string | null;
    pincode: string;
    latitude?: number | null;
    longitude?: number | null;
    delivery_instructions?: string | null;
    door_photo_url?: string | null;
    is_default: boolean;
}
export interface ServiceZone {
    id: string;
    organization_id: string;
    name: string;
    code: string;
    hub_address?: string | null;
    polygon_geojson?: Record<string, unknown> | null;
    is_active: boolean;
    created_at: string;
}
export interface DeliveryShift {
    id: string;
    organization_id: string;
    code: ShiftCode;
    name: string;
    start_time: string;
    end_time: string;
    order_cutoff_time: string;
    is_active: boolean;
    created_at: string;
}
export interface Product extends BaseEntity {
    organization_id: string;
    name: string;
    sku: string;
    barcode?: string | null;
    description?: string | null;
    package_size_ml: number;
    package_type: PackageType;
    shelf_life_days: number;
    is_subscription_enabled: boolean;
    image_url?: string | null;
    is_active: boolean;
}
export interface ProductBatch {
    id: string;
    organization_id: string;
    product_id: string;
    batch_number: string;
    supplier_name?: string | null;
    manufactured_at: string;
    expires_at: string;
    received_quantity: number;
    cost_price_per_unit: number;
    quality_test_status: QualityTestStatus;
    created_at: string;
}
export interface InventoryLocation {
    id: string;
    organization_id: string;
    service_zone_id?: string | null;
    name: string;
    location_type: LocationType;
    is_active: boolean;
    created_at: string;
}
export interface InventoryBalance {
    id: string;
    organization_id: string;
    product_id: string;
    batch_id: string;
    location_id: string;
    quantity_on_hand: number;
    quantity_reserved: number;
    quantity_picked: number;
    updated_at: string;
}
export interface InventoryMovement {
    id: string;
    organization_id: string;
    product_id: string;
    batch_id: string;
    location_id: string;
    movement_type: InventoryMovementType;
    quantity_delta: number;
    reference_id?: string | null;
    reference_type?: string | null;
    actor_id: string;
    reason?: string | null;
    created_at: string;
}
export interface Subscription extends BaseEntity {
    organization_id: string;
    customer_id: string;
    address_id: string;
    start_date: string;
    end_date?: string | null;
    billing_frequency: BillingFrequency;
    status: SubscriptionStatus;
}
export interface SubscriptionItem {
    id: string;
    subscription_id: string;
    product_id: string;
    shift_id: string;
    days_of_week: number[];
    quantity: number;
    created_at: string;
    updated_at: string;
}
export interface SubscriptionException {
    id: string;
    subscription_id: string;
    exception_date: string;
    shift_id?: string | null;
    action: ExceptionAction;
    product_id?: string | null;
    override_quantity?: number | null;
    reason?: string | null;
    created_at: string;
}
export interface Order extends BaseEntity {
    organization_id: string;
    order_number: string;
    customer_id: string;
    subscription_id?: string | null;
    address_id: string;
    service_zone_id: string;
    delivery_shift_id: string;
    delivery_date: string;
    order_type: OrderType;
    status: OrderStatus;
    subtotal_amount: number;
    delivery_fee: number;
    discount_amount: number;
    tax_amount: number;
    total_amount: number;
    cancellation_reason?: string | null;
}
export interface OrderItem {
    id: string;
    order_id: string;
    product_id: string;
    batch_id?: string | null;
    quantity: number;
    unit_price_snapshot: number;
    total_price_snapshot: number;
    price_rule_id?: string | null;
    created_at: string;
}
export interface PickerTask {
    id: string;
    organization_id: string;
    picker_id: string;
    delivery_shift_id: string;
    service_zone_id: string;
    task_date: string;
    status: PickerTaskStatus;
    started_at?: string | null;
    completed_at?: string | null;
    created_at: string;
}
export interface Bag {
    id: string;
    organization_id: string;
    bag_qr_code: string;
    order_id: string;
    picker_task_id?: string | null;
    picker_id?: string | null;
    status: BagStatus;
    sealed_at?: string | null;
    created_at: string;
}
export interface BagItem {
    id: string;
    bag_id: string;
    product_id: string;
    batch_id: string;
    scanned_barcode: string;
    quantity: number;
    verified_at: string;
}
export interface ScanEvent {
    id: string;
    organization_id: string;
    actor_id: string;
    bag_id?: string | null;
    order_id?: string | null;
    scan_type: ScanType;
    scanned_code: string;
    is_valid: boolean;
    failure_reason?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    client_timestamp: string;
    server_timestamp: string;
    idempotency_key?: string | null;
}
export interface RiderShift {
    id: string;
    organization_id: string;
    rider_id: string;
    delivery_shift_id: string;
    shift_date: string;
    status: RiderShiftStatus;
    vehicle_type?: VehicleType | null;
    check_in_at?: string | null;
    check_out_at?: string | null;
    created_at: string;
}
export interface DeliveryRoute extends BaseEntity {
    organization_id: string;
    route_name: string;
    service_zone_id: string;
    delivery_shift_id: string;
    route_date: string;
    assigned_rider_id?: string | null;
    total_stops: number;
    completed_stops: number;
    status: RouteStatus;
}
export interface RouteStop {
    id: string;
    route_id: string;
    order_id: string;
    sequence_order: number;
    estimated_arrival?: string | null;
    status: RouteStopStatus;
    created_at: string;
}
export interface Delivery extends BaseEntity {
    organization_id: string;
    order_id: string;
    rider_id: string;
    bag_id: string;
    route_stop_id?: string | null;
    status: DeliveryStatus;
    delivered_at?: string | null;
    failure_reason?: string | null;
    cash_collected: number;
}
export interface DeliveryProof {
    id: string;
    delivery_id: string;
    proof_type: ProofType;
    photo_storage_path?: string | null;
    gps_latitude: number;
    gps_longitude: number;
    gps_accuracy_meters?: number | null;
    otp_verified: boolean;
    verified_at: string;
    created_at: string;
}
export interface PriceRule {
    id: string;
    organization_id: string;
    product_id: string;
    service_zone_id?: string | null;
    delivery_shift_id?: string | null;
    base_price_unit: number;
    delivery_surcharge: number;
    effective_from: string;
    effective_to?: string | null;
    is_active: boolean;
    created_at: string;
}
export interface Invoice extends BaseEntity {
    organization_id: string;
    customer_id: string;
    invoice_number: string;
    billing_period_start: string;
    billing_period_end: string;
    due_date: string;
    total_items_amount: number;
    delivery_charges: number;
    tax_amount: number;
    discount_amount: number;
    net_payable_amount: number;
    paid_amount: number;
    outstanding_amount: number;
    status: InvoiceStatus;
}
export interface InvoiceItem {
    id: string;
    invoice_id: string;
    order_id?: string | null;
    product_name_snapshot: string;
    quantity: number;
    unit_price_snapshot: number;
    total_price_snapshot: number;
    created_at: string;
}
export interface Payment {
    id: string;
    organization_id: string;
    customer_id: string;
    payment_reference: string;
    gateway_provider: PaymentProvider;
    gateway_transaction_id?: string | null;
    amount: number;
    payment_date: string;
    status: PaymentStatus;
    raw_webhook_payload?: Record<string, unknown> | null;
    created_at: string;
}
export interface PaymentAllocation {
    id: string;
    payment_id: string;
    invoice_id: string;
    allocated_amount: number;
    created_at: string;
}
export interface Refund {
    id: string;
    organization_id: string;
    payment_id: string;
    customer_id: string;
    refund_reference: string;
    amount: number;
    reason: string;
    gateway_refund_id?: string | null;
    status: RefundStatus;
    created_at: string;
}
export interface Complaint extends BaseEntity {
    organization_id: string;
    customer_id: string;
    order_id?: string | null;
    category: ComplaintCategory;
    description: string;
    status: ComplaintStatus;
    resolution_notes?: string | null;
    refund_amount: number;
    resolved_by?: string | null;
}
export interface Notification {
    id: string;
    organization_id: string;
    recipient_id: string;
    title: string;
    body: string;
    notification_type: NotificationType;
    metadata?: Record<string, unknown> | null;
    is_read: boolean;
    sent_at: string;
}
export interface AuditLog {
    id: string;
    organization_id: string;
    actor_id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    old_values?: Record<string, unknown> | null;
    new_values?: Record<string, unknown> | null;
    ip_address?: string | null;
    user_agent?: string | null;
    created_at: string;
}
export interface OrganizationSettings {
    id: string;
    organization_id: string;
    morning_cutoff_hours_before: number;
    evening_cutoff_hours_before: number;
    allow_cod: boolean;
    auto_reserve_stock: boolean;
    min_wallet_balance_for_delivery: number;
    require_delivery_photo: boolean;
    require_otp_above_amount: number;
    created_at: string;
    updated_at: string;
}
export interface DashboardMetrics {
    totalCustomers: number;
    activeCustomers: number;
    activeSubscriptions: number;
    availableRiders: number;
    activePickers: number;
    todayOrdersByShift: {
        morning: number;
        evening: number;
    };
    orderStatusCounts: {
        scheduled: number;
        picking: number;
        packed: number;
        outForDelivery: number;
        delivered: number;
        failed: number;
    };
    litresSummary: {
        ordered: number;
        picked: number;
        dispatched: number;
        delivered: number;
    };
    inventorySummary: {
        totalOnHandMl: number;
        totalReservedMl: number;
        lowStockBatches: number;
    };
    financeSummary: {
        outstandingTotal: number;
        collectionsToday: number;
    };
}
//# sourceMappingURL=index.d.ts.map