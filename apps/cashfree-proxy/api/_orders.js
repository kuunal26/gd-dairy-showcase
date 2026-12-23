// Builds an order on the server: prices come from the live price list (see _catalogStore.js), never from the
// customer's app.
const { randomInt } = require('crypto');
const RULES = require('./_rules');
const { Refusal } = require('./_refusal');
const { bundledEffective } = require('./_catalogStore');

const HUB = {
  lat: 17.6976,
  lng: 74.0223,
  name: 'GD Central Warehouse, 17, Hub Building, Land Record Society, Market Road, Khed, Maharashtra 415001',
  address: '17, Hub Building, Land Record Society, Market Road, Khed, Maharashtra 415001',
  plusCode: 'M2XC+2W Khed, Maharashtra',
  fssaiLic: 'FSSAI-LICENCE-NUMBER',
};

const text = (value, max) => String(value ?? '').trim().slice(0, max);
const round2 = (n) => Math.round(n * 100) / 100;

// The 4-digit code the customer reads out at the door. It is kept in order_secrets, which only the
// customer who ordered (and the admin) can read, never in the order itself that riders can read.
const newDoorstepCode = () => String(randomInt(1000, 10000));

// A GPS pin inside India, or null.
function validPin(pin) {
  const lat = Number(pin?.lat);
  const lng = Number(pin?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat > 6 && lat < 36 && lng > 68 && lng < 98 ? { lat, lng } : null;
}

// Prices from the live price list plus the delivery fee. There are no coupons. `catalog` is the list in force
// (loadCatalog); without one, the prices in the code are used.
function priceCart(items, catalog = bundledEffective()) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 15) {
    throw new Refusal('An order needs between 1 and 15 products.');
  }
  const lines = items.map((item) => {
    const id = String(item?.productId ?? '');
    const product = Object.prototype.hasOwnProperty.call(catalog.products, id) ? catalog.products[id] : null;
    const unit = String(item?.unit ?? '');
    const pack = product ? product.packs.find((p) => p.unit === unit) : null;
    // "Coming soon" products are shown in the app but cannot be bought yet; products and packs the admin has
    // switched off cannot be bought either.
    if (!product || !product.sellable || !product.available || !pack || !pack.available) {
      throw new Refusal('A product in your cart is no longer available. Please refresh and try again.');
    }
    // A whole number, sent as a number (not "2", "0x4" or [5]).
    const quantity = item.quantity;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      throw new Refusal('Invalid quantity.');
    }
    const price = pack.price;
    return { productId: id, productName: product.name, unit, price, quantity, subtotal: price * quantity };
  });

  const subtotal = round2(lines.reduce((sum, line) => sum + line.subtotal, 0));
  if (subtotal < RULES.MIN_INSTANT_ORDER) {
    throw new Refusal(`The minimum order is ₹${RULES.MIN_INSTANT_ORDER}.`);
  }
  const deliveryFee = RULES.instantFee(subtotal);
  return { lines, subtotal, deliveryFee, total: round2(subtotal + deliveryFee) };
}

function buildOrder({ id, orderNumber, uid, profile, phone, body, lines, subtotal, deliveryFee, total, paymentMethod, paymentReference, paymentStatus = 'PAID' }) {
  // The address is typed text; anything else (an object, a list) is not an address.
  if (typeof body.address !== 'string') throw new Refusal('Enter a complete delivery address.');
  const address = text(body.address, 500);
  if (address.length < 10) throw new Refusal('Enter a complete delivery address.');
  const slot = text(body.slot, 80) || 'Instant Delivery';
  // While instant delivery is paused every order waits for the next milk round, whatever the app sends.
  const round = RULES.INSTANT_DELIVERY ? null : RULES.nextRound();
  const instant = !round && (lines.length === 1 || /instant|express/i.test(slot));

  const area = text(body.location?.area, 60) || 'Market Road';
  // Only a real GPS pin goes on the order: the one sent now, or the one saved with this same address.
  // A guessed location would send the rider to the wrong door.
  const saved = profile.address?.formatted === address ? profile.address.coordinates : null;
  const pin = validPin(body.pin) || validPin(saved);
  const outside = RULES.areaProblem(pin);
  if (outside) throw new Refusal(outside);
  // The delivery promise, whatever the app sends: 15 minutes for an instant order; a round order has no countdown,
  // its promise is the round kept in estimatedDeliveryTime (an existing order field, so the database rules need no change).
  const etaMinutes = round ? undefined : 15;
  const roundName = round ? (round.slot === 'MORNING' ? 'Morning' : 'Evening') : '';
  const roundTimes = round ? (round.slot === 'MORNING' ? RULES.MORNING_LABEL : RULES.EVENING_LABEL) : '';

  return {
    id,
    orderNumber,
    customerId: uid,
    customerName: text(profile.name || body.customerName, 120) || 'Customer',
    phone: text(phone || profile.phone, 20),
    address,
    deliveryAddress: {
      formatted: address,
      ...(pin ? { pin } : {}),
      city: 'Satara',
      area,
      society: address,
      flat: '',
      wing: '',
      pincode: '415001',
      // A round order is handed over against the doorstep code, so the rider rings.
      deliveryPreference: instant || round ? 'RING_BELL' : 'SILENT_BAG',
    },
    slot: round ? `${roundName} delivery ${roundTimes} (${round.date})` : instant ? `Instant Delivery (${etaMinutes} Mins)` : slot,
    items: lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    deliveryFee,
    totalAmount: total,
    paymentMethod,
    // Cash on delivery stays PENDING until the rider collects the cash and delivers (ops.js, COMPLETE_ORDER).
    paymentStatus,
    paymentReference,
    deliveryType: round ? 'SCHEDULED_ROUND' : instant ? 'SINGLE_PRODUCT_INSTANT' : 'SUBSCRIPTION_MORNING',
    // A round order is PREPARING at once, so it is in the warehouse's packing queue (and can be cancelled until packed).
    orderStatus: instant || round ? 'PREPARING' : 'PLACED',
    status: instant || round ? 'Warehouse is preparing your order' : 'Confirmed · Scheduled for 5:30 AM – 7:30 AM Doorstep Drop',
    ...(round ? { estimatedDeliveryTime: RULES.roundStart(round) } : {}),
    packed: false,
    packedAt: null,
    assignedRiderId: null,
    assignedRiderName: null,
    assignedRiderPhone: null,
    assignedRiderVehicle: null,
    assignedRiderRating: null,
    riderLocation: null,
    hubLocation: HUB,
    ...(pin ? { customerLocation: { lat: pin.lat, lng: pin.lng, area } } : {}),
    ...(etaMinutes ? { etaMinutes } : {}),
    createdAt: new Date().toISOString(),
  };
}

module.exports = { Refusal, priceCart, buildOrder, round2, newDoorstepCode };
