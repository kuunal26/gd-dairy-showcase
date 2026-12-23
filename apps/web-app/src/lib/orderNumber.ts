/**
 * The order number a customer sees. It is the same GD-ORD-… number the wallet history and every staff
 * screen show, so a customer and support always talk about the same order. Orders without one
 * (very old records) fall back to the last digits of the order id.
 */
export const orderNo = (order: any): string => String(order?.orderNumber || String(order?.id || '').slice(-4));
