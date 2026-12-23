import { OrderStatus, InvoiceStatus, ShiftCode } from '@milk-dist/shared-types';
/**
 * Currency Formatter (Indian Rupee ₹)
 */
export declare function formatINR(amount: number): string;
/**
 * Liquid Volume Formatter (ml / Litres)
 */
export declare function formatVolume(volumeMl: number): string;
/**
 * Standard Indian Phone Number Formatter
 */
export declare function formatIndianPhone(phone: string): string;
/**
 * Format Shift Code to Human Label and Color Theme
 */
export declare function formatShift(shift: ShiftCode): {
    label: string;
    badgeColor: string;
    icon: string;
};
/**
 * Status Badge Configuration for Orders
 */
export interface BadgeConfig {
    label: string;
    className: string;
    dotColor: string;
}
export declare function getOrderStatusBadge(status: OrderStatus): BadgeConfig;
/**
 * Invoice Status Badges
 */
export declare function getInvoiceStatusBadge(status: InvoiceStatus): BadgeConfig;
//# sourceMappingURL=index.d.ts.map