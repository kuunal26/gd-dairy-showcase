import {
  OrderStatus,
  InvoiceStatus,
  ShiftCode,
  BagStatus,
  ComplaintStatus,
} from '@milk-dist/shared-types';

/**
 * Currency Formatter (Indian Rupee ₹)
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Liquid Volume Formatter (ml / Litres)
 */
export function formatVolume(volumeMl: number): string {
  if (volumeMl >= 1000) {
    const litres = volumeMl / 1000;
    return `${Number.isInteger(litres) ? litres : litres.toFixed(1)} L`;
  }
  return `${volumeMl} ml`;
}

/**
 * Standard Indian Phone Number Formatter
 */
export function formatIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

/**
 * Format Shift Code to Human Label and Color Theme
 */
export function formatShift(shift: ShiftCode): { label: string; badgeColor: string; icon: string } {
  switch (shift) {
    case 'MORNING':
      return {
        label: 'Morning (06:00 - 09:00)',
        badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
        icon: 'sunrise',
      };
    case 'EVENING':
      return {
        label: 'Evening (19:00 - 21:00)',
        badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300',
        icon: 'moon',
      };
  }
}

/**
 * Status Badge Configuration for Orders
 */
export interface BadgeConfig {
  label: string;
  className: string;
  dotColor: string;
}

export function getOrderStatusBadge(status: OrderStatus): BadgeConfig {
  switch (status) {
    case 'SCHEDULED':
      return { label: 'Scheduled', className: 'bg-slate-100 text-slate-800 border-slate-300', dotColor: 'bg-slate-400' };
    case 'PICKING':
      return { label: 'Picking', className: 'bg-amber-100 text-amber-800 border-amber-300', dotColor: 'bg-amber-500' };
    case 'PACKED_AND_SCANNED':
      return { label: 'Packed & Scanned', className: 'bg-blue-100 text-blue-800 border-blue-300', dotColor: 'bg-blue-500' };
    case 'READY_FOR_HANDOVER':
      return { label: 'Ready for Handover', className: 'bg-purple-100 text-purple-800 border-purple-300', dotColor: 'bg-purple-500' };
    case 'ASSIGNED_TO_RIDER':
      return { label: 'Assigned to Rider', className: 'bg-cyan-100 text-cyan-800 border-cyan-300', dotColor: 'bg-cyan-500' };
    case 'OUT_FOR_DELIVERY':
      return { label: 'Out for Delivery', className: 'bg-orange-100 text-orange-800 border-orange-300', dotColor: 'bg-orange-500 animate-pulse' };
    case 'DELIVERED':
      return { label: 'Delivered', className: 'bg-emerald-100 text-emerald-800 border-emerald-300', dotColor: 'bg-emerald-500' };
    case 'ON_HOLD':
      return { label: 'On Hold', className: 'bg-yellow-100 text-yellow-800 border-yellow-300', dotColor: 'bg-yellow-500' };
    case 'CANCELLED':
      return { label: 'Cancelled', className: 'bg-rose-100 text-rose-800 border-rose-300', dotColor: 'bg-rose-500' };
    case 'FAILED_DELIVERY':
      return { label: 'Failed Delivery', className: 'bg-red-100 text-red-800 border-red-300', dotColor: 'bg-red-500' };
    case 'RETURNED':
      return { label: 'Returned', className: 'bg-zinc-100 text-zinc-800 border-zinc-300', dotColor: 'bg-zinc-500' };
    case 'PARTIALLY_DELIVERED':
      return { label: 'Partially Delivered', className: 'bg-teal-100 text-teal-800 border-teal-300', dotColor: 'bg-teal-500' };
    default:
      return { label: status, className: 'bg-gray-100 text-gray-800 border-gray-300', dotColor: 'bg-gray-400' };
  }
}

/**
 * Invoice Status Badges
 */
export function getInvoiceStatusBadge(status: InvoiceStatus): BadgeConfig {
  switch (status) {
    case 'PAID':
      return { label: 'Paid', className: 'bg-emerald-100 text-emerald-800 border-emerald-300', dotColor: 'bg-emerald-500' };
    case 'PARTIALLY_PAID':
      return { label: 'Partially Paid', className: 'bg-blue-100 text-blue-800 border-blue-300', dotColor: 'bg-blue-500' };
    case 'ISSUED':
      return { label: 'Issued / Due', className: 'bg-amber-100 text-amber-800 border-amber-300', dotColor: 'bg-amber-500' };
    case 'OVERDUE':
      return { label: 'Overdue', className: 'bg-rose-100 text-rose-800 border-rose-300', dotColor: 'bg-rose-500' };
    case 'VOID':
      return { label: 'Void', className: 'bg-zinc-100 text-zinc-800 border-zinc-300', dotColor: 'bg-zinc-500' };
    case 'DRAFT':
    default:
      return { label: 'Draft', className: 'bg-gray-100 text-gray-800 border-gray-300', dotColor: 'bg-gray-400' };
  }
}
