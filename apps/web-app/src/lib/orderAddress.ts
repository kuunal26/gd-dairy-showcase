// The one place that decides what address and map pin staff see for an order.

export function orderAddressText(order: any): string {
  const a = order?.deliveryAddress || {};
  // Orders placed before `formatted` was saved hold the full text in `society`.
  return a.formatted || order?.address || [a.flat, a.wing, a.society, a.area].filter(Boolean).join(', ') || 'Address missing: call the customer';
}

export function orderHasPin(order: any): boolean {
  return Number.isFinite(order?.deliveryAddress?.pin?.lat) && Number.isFinite(order?.deliveryAddress?.pin?.lng);
}

/** Directions to the customer's GPS pin when there is one, else to the typed address. */
export function orderDirectionsUrl(order: any): string {
  const destination = orderHasPin(order)
    ? `${order.deliveryAddress.pin.lat},${order.deliveryAddress.pin.lng}`
    : `${orderAddressText(order)}, Satara, Maharashtra`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=two_wheeler`;
}
