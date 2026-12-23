import { db } from './firebase';
import { doc, updateDoc, setDoc } from 'firebase/firestore';
import { COL_ORDERS, DeliveryPartner, InstantOrder, RouteStop, DailyRoute } from './models';

/**
 * GD Central Warehouse & Cold Hub (17, Hub Building, Land Record Society, Market Road, Khed, Maharashtra 415001)
 * Plus Code: M2XC+2W Khed, Maharashtra
 */
export const CENTRAL_COLD_HUB = {
  lat: 17.6976,
  lng: 74.0223,
  name: 'GD Central Warehouse, 17, Hub Building, Land Record Society, Market Road, Khed, Maharashtra 415001',
  address: '17, Hub Building, Land Record Society, Market Road, Khed, Maharashtra 415001',
  plusCode: 'M2XC+2W Khed, Maharashtra',
  fssaiLic: 'FSSAI-LICENCE-NUMBER',
};

/**
 * 2 Dedicated Delivery Partners across Satara Circular Delivery Loops
 * Hardcoded roles:
 * Route assignments load live from Firestore.
 * - Prakash Deshmukh - 9881545441 (Route CIR-02: South & West Satara Loop · 60 Pouches)
 */
export const ACTIVE_DELIVERY_PARTNERS: DeliveryPartner[] = [];

/**
 * Haversine formula to compute great-circle distance between two GPS coordinates in km
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Approximate GPS coordinates for major Satara delivery neighborhoods
 */
export function resolveSataraAddressLocation(addressText: string): {
  lat: number;
  lng: number;
  area: string;
} {
  const lower = (addressText || '').toLowerCase();
  if (lower.includes('powai') || lower.includes('naka')) {
    return { lat: 17.6870, lng: 74.0060, area: 'Powai Naka' };
  }
  if (lower.includes('camp') || lower.includes('collector')) {
    return { lat: 17.6920, lng: 74.0090, area: 'Camp Satara' };
  }
  if (lower.includes('godoli') || lower.includes('college')) {
    return { lat: 17.6830, lng: 74.0010, area: 'Godoli' };
  }
  if (lower.includes('midc') || lower.includes('degaon')) {
    return { lat: 17.6740, lng: 73.9930, area: 'MIDC Satara' };
  }
  if (lower.includes('rajwada') || lower.includes('karanje') || lower.includes('peth')) {
    return { lat: 17.6820, lng: 74.0130, area: 'Karanje / Rajwada' };
  }
  if (lower.includes('khind') || lower.includes('wai')) {
    return { lat: 17.6970, lng: 73.9870, area: 'Wai Road / Khind' };
  }
  // Default central Satara location (Market Road)
  return { lat: 17.6860, lng: 74.0050, area: 'Market Road, Satara' };
}

export interface SmartAllocationResult {
  /** null when no delivery partner is listed yet; the order is still placed and assigned later. */
  rider: DeliveryPartner | null;
  etaMinutes: number;
  distanceKm: number;
  allocationReason: string;
  hubLocation: typeof CENTRAL_COLD_HUB;
  customerLocation: { lat: number; lng: number; area: string };
  otpCode: string;
}

/**
 * Blinkit-Style Smart Dispatch & Multi-Rider Allocation Engine
 * Picks the optimal delivery partner out of the 5 fleet riders based on:
 * 1. Online availability & active capacity (< 3 orders)
 * 2. Proximity from Central Cold Storage Hub to Customer
 * 3. Neighborhood zone matching (e.g. Market Road -> Akash, Camp -> Rahul)
 * 4. Driver SLA on-time rating & queue balance
 */
export function allocateDeliveryPartnerBlinkit(
  deliveryAddress: string
): SmartAllocationResult {
  const dest = resolveSataraAddressLocation(deliveryAddress);
  const eligibleRiders = ACTIVE_DELIVERY_PARTNERS.filter(
    (r) => r.status === 'ONLINE' && r.activeOrdersCount < r.maxCapacity
  );

  const pool = eligibleRiders.length > 0 ? eligibleRiders : ACTIVE_DELIVERY_PARTNERS;

  // Score each rider (pool can be empty before partners are listed)
  let bestRider: DeliveryPartner | null = pool[0] || null;
  let minScore = Infinity;
  let bestDistance = 2.5;

  for (const r of pool) {
    const distToCustomer = calculateDistanceKm(
      r.currentLocation.lat,
      r.currentLocation.lng,
      dest.lat,
      dest.lng
    );

    // Zone keyword match bonus (-2.0 km effective distance)
    const zoneMatch = r.zone.toLowerCase().includes(dest.area.toLowerCase()) ? -2.0 : 0;
    // Capacity penalty (+1.0 km per active order)
    const queuePenalty = r.activeOrdersCount * 1.0;
    // Rating bonus (higher rated rider gets slight preference)
    const ratingBonus = (5.0 - r.rating) * 0.5;

    const compositeScore = distToCustomer + zoneMatch + queuePenalty + ratingBonus;

    if (compositeScore < minScore) {
      minScore = compositeScore;
      bestRider = r;
      bestDistance = distToCustomer;
    }
  }

  // Calculate ETA: Hub prep (4 mins) + Transit (3.5 mins per km)
  const etaMinutes = Math.max(10, Math.round(4 + bestDistance * 3.5));
  const otpCode = String(Math.floor(1000 + Math.random() * 9000));

  return {
    rider: bestRider,
    etaMinutes,
    distanceKm: Math.max(0.8, bestDistance),
    allocationReason: bestRider
      ? `Auto-dispatch: Assigned ${bestRider.name} based on zone proximity (${dest.area}).`
      : 'No delivery partner listed yet; assign one when packing.',
    hubLocation: CENTRAL_COLD_HUB,
    customerLocation: dest,
    otpCode,
  };
}

/**
 * Assigns an Instant Order to a Rider in Firestore and updates status
 */
export async function assignOrderToRider(
  orderId: string,
  deliveryAddress: string
): Promise<SmartAllocationResult> {
  const allocation = allocateDeliveryPartnerBlinkit(deliveryAddress);
  const { rider, etaMinutes, hubLocation, customerLocation, otpCode } = allocation;
  if (!rider) return allocation;

  try {
    const ref = doc(db, COL_ORDERS, orderId);
    await updateDoc(ref, {
      assignedRiderId: rider.id,
      assignedRiderName: rider.name,
      assignedRiderPhone: rider.phone,
      assignedRiderVehicle: rider.vehicleNo,
      assignedRiderRating: rider.rating,
      deliveryType: 'SINGLE_PRODUCT_INSTANT',
      orderStatus: 'OUT_FOR_DELIVERY',
      status: `Out for Delivery with ${rider.name} · ETA ${etaMinutes} mins`,
      etaMinutes,
      riderLocation: {
        lat: rider.currentLocation.lat,
        lng: rider.currentLocation.lng,
        updatedAt: new Date().toISOString(),
      },
      hubLocation,
      otpCode,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Could not update order assignment in Firestore:', err);
  }

  return allocation;
}

/**
 * ─── CIRCULAR DELIVERY ROUTE OPTIMIZATION ENGINE (60 POUCHES PER PARTNER) ───
 * Generates an optimal closed Traveling Salesperson (TSP) circular loop:
 * Central Cold Storage Hub (17, Hub Building, Khed) ➔ Stop 1 ➔ ... ➔ Stop 60 ➔ Central Cold Storage Hub
 * Each delivery partner handles ~60 1-Litre pouches in sequential geographic order.
 */

interface SectorStopTemplate {
  society: string;
  area: string;
  wing: string;
  name: string;
  lat: number;
  lng: number;
  milk: '1L Cow Milk Pouch' | '1L Buffalo Milk Pouch';
}

const ROUTE_1_TEMPLATES: SectorStopTemplate[] = [
  // Sector A: Market Road & Hub Building Perimeter (Stops 1-15)
  { society: 'Royal Heights Society', area: 'Market Road', wing: 'A', name: 'Pooja Kulkarni', lat: 17.6970, lng: 74.0210, milk: '1L Cow Milk Pouch' },
  { society: 'Greenfield Enclave', area: 'Market Road', wing: 'B', name: 'Sachin Pawar', lat: 17.6962, lng: 74.0195, milk: '1L Buffalo Milk Pouch' },
  { society: 'Shanti Niketan Apartments', area: 'Market Road', wing: 'A', name: 'Dattatray Shinde', lat: 17.6955, lng: 74.0180, milk: '1L Cow Milk Pouch' },
  { society: 'Ajinkya Tara Residency', area: 'Market Road', wing: 'C', name: 'Sunil Bhosale', lat: 17.6948, lng: 74.0165, milk: '1L Cow Milk Pouch' },
  { society: 'Sai Samarth Park', area: 'Market Road', wing: 'A', name: 'Anjali More', lat: 17.6940, lng: 74.0150, milk: '1L Buffalo Milk Pouch' },
  { society: 'Market Road Housing Society', area: 'Market Road', wing: 'B', name: 'Ganesh Jagtap', lat: 17.6932, lng: 74.0135, milk: '1L Cow Milk Pouch' },
  { society: 'Pratibha Towers', area: 'Market Road', wing: 'A', name: 'Snehal Kadam', lat: 17.6925, lng: 74.0120, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Link Enclave', area: 'Market Road', wing: 'B', name: 'Vijay Salunkhe', lat: 17.6918, lng: 74.0110, milk: '1L Buffalo Milk Pouch' },
  { society: 'Demo Heritage', area: 'Market Road', wing: 'A', name: 'Sunita Demo', lat: 17.6910, lng: 74.0100, milk: '1L Cow Milk Pouch' },
  { society: 'Mauli Krupa Niwas', area: 'Market Road', wing: 'C', name: 'Pravin Mane', lat: 17.6902, lng: 74.0092, milk: '1L Cow Milk Pouch' },
  { society: 'Panchratna Enclave', area: 'Market Road', wing: 'B', name: 'Nilesh Ghorpade', lat: 17.6895, lng: 74.0085, milk: '1L Buffalo Milk Pouch' },
  { society: 'Shivshambho Apartments', area: 'Market Road', wing: 'A', name: 'Kavita Nalawade', lat: 17.6888, lng: 74.0078, milk: '1L Cow Milk Pouch' },
  { society: 'Sudarshan Park', area: 'Market Road', wing: 'B', name: 'Ashok Chavan', lat: 17.6880, lng: 74.0072, milk: '1L Cow Milk Pouch' },
  { society: 'Matoshree Heights', area: 'Market Road', wing: 'A', name: 'Smita Pisal', lat: 17.6875, lng: 74.0068, milk: '1L Buffalo Milk Pouch' },
  { society: 'Powai Corner Residency', area: 'Market Road', wing: 'C', name: 'Rohit Nikam', lat: 17.6870, lng: 74.0062, milk: '1L Cow Milk Pouch' },

  // Sector B: Powai Naka & City Center Junction (Stops 16-30)
  { society: 'Lake View Residency', area: 'Powai Naka', wing: 'A', name: 'Mahesh Deshmukh', lat: 17.6865, lng: 74.0055, milk: '1L Buffalo Milk Pouch' },
  { society: 'Krishna Pride', area: 'Powai Naka', wing: 'B', name: 'Archana Mohite', lat: 17.6858, lng: 74.0048, milk: '1L Cow Milk Pouch' },
  { society: 'Samarth Sankul', area: 'Powai Naka', wing: 'A', name: 'Hemant Patil', lat: 17.6850, lng: 74.0040, milk: '1L Cow Milk Pouch' },
  { society: 'Chhatrapati Shivaji Complex', area: 'Powai Naka', wing: 'C', name: 'Shubhangi Jadhav', lat: 17.6842, lng: 74.0035, milk: '1L Buffalo Milk Pouch' },
  { society: 'Powai Naka Platinum', area: 'Powai Naka', wing: 'B', name: 'Sanjay Thorat', lat: 17.6835, lng: 74.0030, milk: '1L Cow Milk Pouch' },
  { society: 'City Gold Towers', area: 'Powai Naka', wing: 'A', name: 'Deepak Sawant', lat: 17.6828, lng: 74.0025, milk: '1L Cow Milk Pouch' },
  { society: 'Shree Ganesh Krupa', area: 'Powai Naka', wing: 'B', name: 'Priyanka Shelar', lat: 17.6820, lng: 74.0020, milk: '1L Buffalo Milk Pouch' },
  { society: 'Powai Garden Enclave', area: 'Powai Naka', wing: 'A', name: 'Rajendra Gharge', lat: 17.6812, lng: 74.0018, milk: '1L Cow Milk Pouch' },
  { society: 'Ajinkya Plaza', area: 'Powai Naka', wing: 'C', name: 'Vaishali Babar', lat: 17.6805, lng: 74.0015, milk: '1L Cow Milk Pouch' },
  { society: 'Koyna Heights', area: 'Powai Naka', wing: 'B', name: 'Ajay Kadam', lat: 17.6798, lng: 74.0012, milk: '1L Buffalo Milk Pouch' },
  { society: 'Swastik Enclave', area: 'Powai Naka', wing: 'A', name: 'Nandkumar Salunkhe', lat: 17.6790, lng: 74.0010, milk: '1L Cow Milk Pouch' },
  { society: 'Siddhivinayak Homes', area: 'Powai Naka', wing: 'C', name: 'Pallavi Dange', lat: 17.6782, lng: 74.0012, milk: '1L Cow Milk Pouch' },
  { society: 'Powai Pride', area: 'Powai Naka', wing: 'B', name: 'Suresh Raje', lat: 17.6775, lng: 74.0018, milk: '1L Buffalo Milk Pouch' },
  { society: 'Venkatesh Park', area: 'Powai Naka', wing: 'A', name: 'Rekha Shirke', lat: 17.6768, lng: 74.0025, milk: '1L Cow Milk Pouch' },
  { society: 'Godoli Gateway', area: 'Godoli Link', wing: 'B', name: 'Vikas More', lat: 17.6760, lng: 74.0035, milk: '1L Cow Milk Pouch' },

  // Sector C: Godoli North & South (Stops 31-45)
  { society: 'Godoli Greens', area: 'Godoli', wing: 'A', name: 'Sudhir Jagdale', lat: 17.6752, lng: 74.0050, milk: '1L Buffalo Milk Pouch' },
  { society: 'Sai Angan Residency', area: 'Godoli', wing: 'B', name: 'Tanaji Shinde', lat: 17.6745, lng: 74.0068, milk: '1L Cow Milk Pouch' },
  { society: 'Vasant Vihar', area: 'Godoli', wing: 'A', name: 'Neeta Kulkarni', lat: 17.6738, lng: 74.0085, milk: '1L Cow Milk Pouch' },
  { society: 'Chaitanya Park', area: 'Godoli', wing: 'C', name: 'Hanmant Patil', lat: 17.6732, lng: 74.0102, milk: '1L Buffalo Milk Pouch' },
  { society: 'Godoli Meadows', area: 'Godoli', wing: 'B', name: 'Pooja Pisal', lat: 17.6725, lng: 74.0120, milk: '1L Cow Milk Pouch' },
  { society: 'Rajarshi Enclave', area: 'Godoli', wing: 'A', name: 'Amol Deshmukh', lat: 17.6720, lng: 74.0138, milk: '1L Cow Milk Pouch' },
  { society: 'Godoli Orchid', area: 'Godoli', wing: 'B', name: 'Lata Bhosale', lat: 17.6718, lng: 74.0155, milk: '1L Buffalo Milk Pouch' },
  { society: 'Shree Siddheshwar Homes', area: 'Godoli', wing: 'C', name: 'Kishor Chavan', lat: 17.6722, lng: 74.0172, milk: '1L Cow Milk Pouch' },
  { society: 'Godoli City Heights', area: 'Godoli', wing: 'A', name: 'Ujjwala Pawar', lat: 17.6728, lng: 74.0188, milk: '1L Cow Milk Pouch' },
  { society: 'Gurukrupa Apartments', area: 'Godoli', wing: 'B', name: 'Santosh Jadhav', lat: 17.6735, lng: 74.0202, milk: '1L Buffalo Milk Pouch' },
  { society: 'Navnath Park', area: 'Godoli', wing: 'A', name: 'Sarika Salunkhe', lat: 17.6745, lng: 74.0215, milk: '1L Cow Milk Pouch' },
  { society: 'Green Valley Enclave', area: 'Godoli', wing: 'C', name: 'Manish Jagtap', lat: 17.6758, lng: 74.0225, milk: '1L Cow Milk Pouch' },
  { society: 'Godoli Sunrise', area: 'Godoli', wing: 'B', name: 'Aparna Kadam', lat: 17.6772, lng: 74.0232, milk: '1L Buffalo Milk Pouch' },
  { society: 'Bhakti Park', area: 'Godoli', wing: 'A', name: 'Sandip Mane', lat: 17.6788, lng: 74.0238, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Phata Residency', area: 'Khed Road', wing: 'B', name: 'Rupali Mohite', lat: 17.6805, lng: 74.0242, milk: '1L Cow Milk Pouch' },

  // Sector D: Khed Bypass & Loop Return to Hub Building Hub (Stops 46-60)
  { society: 'Sahyadri View', area: 'Khed Bypass', wing: 'A', name: 'Baburao Shinde', lat: 17.6822, lng: 74.0245, milk: '1L Buffalo Milk Pouch' },
  { society: 'Prathamesh Heritage', area: 'Khed Bypass', wing: 'B', name: 'Meena Bhosale', lat: 17.6840, lng: 74.0246, milk: '1L Cow Milk Pouch' },
  { society: 'Om Sai Residency', area: 'Khed Road', wing: 'A', name: 'Tukaram Patil', lat: 17.6858, lng: 74.0245, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Green City', area: 'Khed Road', wing: 'C', name: 'Komal Deshmukh', lat: 17.6875, lng: 74.0242, milk: '1L Buffalo Milk Pouch' },
  { society: 'Shivneri Enclave', area: 'Khed', wing: 'B', name: 'Pradeep Jadhav', lat: 17.6892, lng: 74.0240, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Heights', area: 'Khed', wing: 'A', name: 'Sunita Chavan', lat: 17.6908, lng: 74.0238, milk: '1L Cow Milk Pouch' },
  { society: 'Gajanan Krupa', area: 'Khed', wing: 'B', name: 'Pandurang Mane', lat: 17.6922, lng: 74.0235, milk: '1L Buffalo Milk Pouch' },
  { society: 'Land Record Society North', area: 'Market Road', wing: 'A', name: 'Manjusha Pawar', lat: 17.6935, lng: 74.0232, milk: '1L Cow Milk Pouch' },
  { society: 'Market Road Green', area: 'Market Road', wing: 'C', name: 'Eknath Salunkhe', lat: 17.6948, lng: 74.0230, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Lakeview', area: 'Khed', wing: 'B', name: 'Vidya Kadam', lat: 17.6958, lng: 74.0228, milk: '1L Buffalo Milk Pouch' },
  { society: 'Hub Building Lane 1', area: 'Market Road', wing: 'A', name: 'Arun Jagtap', lat: 17.6965, lng: 74.0226, milk: '1L Cow Milk Pouch' },
  { society: 'Hub Building Lane 2', area: 'Market Road', wing: 'B', name: 'Kavita Demo', lat: 17.6970, lng: 74.0225, milk: '1L Cow Milk Pouch' },
  { society: 'Hub Perimeter North', area: 'Market Road', wing: 'A', name: 'Dilip Pisal', lat: 17.6973, lng: 74.0224, milk: '1L Buffalo Milk Pouch' },
  { society: 'Hub Building East Gate', area: 'Khed', wing: 'B', name: 'Shobha Shinde', lat: 17.6975, lng: 74.0223, milk: '1L Cow Milk Pouch' },
  { society: 'Central Warehouse Stop 60 (Circular Complete)', area: '17, Hub Building', wing: 'A', name: 'Nitin More', lat: 17.6976, lng: 74.0223, milk: '1L Cow Milk Pouch' },
];

const ROUTE_2_TEMPLATES: SectorStopTemplate[] = [
  // Sector A: Camp Satara & Collector Office Loop (Stops 1-15)
  { society: 'Collector Colony Enclave', area: 'Camp Satara', wing: 'A', name: 'Abhijit Shinde', lat: 17.6960, lng: 74.0180, milk: '1L Cow Milk Pouch' },
  { society: 'Camp Meadows', area: 'Camp Satara', wing: 'B', name: 'Supriya Deshmukh', lat: 17.6945, lng: 74.0150, milk: '1L Buffalo Milk Pouch' },
  { society: 'Officers Enclave', area: 'Camp Satara', wing: 'A', name: 'Ravindra Kulkarni', lat: 17.6930, lng: 74.0125, milk: '1L Cow Milk Pouch' },
  { society: 'Circuit House Residency', area: 'Camp Satara', wing: 'C', name: 'Ashwini Patil', lat: 17.6918, lng: 74.0100, milk: '1L Cow Milk Pouch' },
  { society: 'Camp Vista', area: 'Camp Satara', wing: 'B', name: 'Shashikant Pawar', lat: 17.6905, lng: 74.0075, milk: '1L Buffalo Milk Pouch' },
  { society: 'Judicial Colony', area: 'Camp Satara', wing: 'A', name: 'Geeta Bhosale', lat: 17.6890, lng: 74.0055, milk: '1L Cow Milk Pouch' },
  { society: 'Satara Club View', area: 'Camp Satara', wing: 'B', name: 'Vinayak Jadhav', lat: 17.6875, lng: 74.0040, milk: '1L Cow Milk Pouch' },
  { society: 'Camp Green Valley', area: 'Camp Satara', wing: 'A', name: 'Pratibha More', lat: 17.6860, lng: 74.0028, milk: '1L Buffalo Milk Pouch' },
  { society: 'Bombay Restaurant Link', area: 'Bombay Restaurant Rd', wing: 'C', name: 'Chandrakant Mane', lat: 17.6845, lng: 74.0018, milk: '1L Cow Milk Pouch' },
  { society: 'Sai Shanti Enclave', area: 'Shahupuri Link', wing: 'B', name: 'Madhuri Salunkhe', lat: 17.6830, lng: 74.0010, milk: '1L Cow Milk Pouch' },
  { society: 'Shahupuri North Gate', area: 'Shahupuri', wing: 'A', name: 'Dhananjay Chavan', lat: 17.6815, lng: 74.0008, milk: '1L Buffalo Milk Pouch' },
  { society: 'Chhatrapati Shahu Nagar 1', area: 'Shahupuri', wing: 'B', name: 'Alka Jagtap', lat: 17.6800, lng: 74.0006, milk: '1L Cow Milk Pouch' },
  { society: 'Chhatrapati Shahu Nagar 2', area: 'Shahupuri', wing: 'A', name: 'Pramod Kadam', lat: 17.6785, lng: 74.0005, milk: '1L Cow Milk Pouch' },
  { society: 'Radhika Palace Residency', area: 'Radhika Road', wing: 'C', name: 'Nutan Mohite', lat: 17.6770, lng: 74.0008, milk: '1L Buffalo Milk Pouch' },
  { society: 'Radhika Green Park', area: 'Radhika Road', wing: 'B', name: 'Bhalchandra Pisal', lat: 17.6755, lng: 74.0015, milk: '1L Cow Milk Pouch' },

  // Sector B: Shahupuri & Radhika Road (Stops 16-30)
  { society: 'Anand Park Residency', area: 'Shahupuri', wing: 'A', name: 'Surekha Shinde', lat: 17.6740, lng: 74.0025, milk: '1L Cow Milk Pouch' },
  { society: 'Radhika Heritage', area: 'Radhika Road', wing: 'B', name: 'Anant Deshmukh', lat: 17.6730, lng: 74.0040, milk: '1L Buffalo Milk Pouch' },
  { society: 'Shahupuri Central Towers', area: 'Shahupuri', wing: 'A', name: 'Varsha Patil', lat: 17.6722, lng: 74.0060, milk: '1L Cow Milk Pouch' },
  { society: 'Mangalwar Peth Link', area: 'Mangalwar Peth', wing: 'C', name: 'Gajanan Pawar', lat: 17.6718, lng: 74.0080, milk: '1L Cow Milk Pouch' },
  { society: 'Mangalwar Peth Heights', area: 'Mangalwar Peth', wing: 'B', name: 'Anita Bhosale', lat: 17.6715, lng: 74.0100, milk: '1L Buffalo Milk Pouch' },
  { society: 'Rajwada Gateway Enclave', area: 'Rajwada', wing: 'A', name: 'Kailas Jadhav', lat: 17.6715, lng: 74.0120, milk: '1L Cow Milk Pouch' },
  { society: 'Karanje Peth North', area: 'Karanje Peth', wing: 'B', name: 'Suvarna More', lat: 17.6718, lng: 74.0140, milk: '1L Cow Milk Pouch' },
  { society: 'Karanje Heights', area: 'Karanje Peth', wing: 'A', name: 'Jaywant Mane', lat: 17.6725, lng: 74.0160, milk: '1L Buffalo Milk Pouch' },
  { society: 'Karanje Pride', area: 'Karanje Peth', wing: 'C', name: 'Rohini Salunkhe', lat: 17.6735, lng: 74.0175, milk: '1L Cow Milk Pouch' },
  { society: 'Sai Samarth Colony Karanje', area: 'Karanje Peth', wing: 'B', name: 'Santosh Chavan', lat: 17.6748, lng: 74.0185, milk: '1L Cow Milk Pouch' },
  { society: 'Karanje Lake View', area: 'Karanje Peth', wing: 'A', name: 'Shital Jagtap', lat: 17.6762, lng: 74.0192, milk: '1L Buffalo Milk Pouch' },
  { society: 'Degaon Road Enclave', area: 'Karanje Peth', wing: 'B', name: 'Yogesh Kadam', lat: 17.6778, lng: 74.0195, milk: '1L Cow Milk Pouch' },
  { society: 'MIDC Satara Link Road', area: 'MIDC Satara', wing: 'A', name: 'Sunita Mohite', lat: 17.6795, lng: 74.0198, milk: '1L Cow Milk Pouch' },
  { society: 'Industrial Pride', area: 'MIDC Satara', wing: 'C', name: 'Sambhaji Pisal', lat: 17.6812, lng: 74.0200, milk: '1L Buffalo Milk Pouch' },
  { society: 'MIDC Green Enclave', area: 'MIDC Satara', wing: 'B', name: 'Usha Shinde', lat: 17.6830, lng: 74.0202, milk: '1L Cow Milk Pouch' },

  // Sector C: Karanje Peth & Rajwada Perimeter (Stops 31-45)
  { society: 'Rajwada Palace View', area: 'Rajwada', wing: 'A', name: 'Makarand Deshmukh', lat: 17.6845, lng: 74.0205, milk: '1L Cow Milk Pouch' },
  { society: 'Shahu Stadium Enclave', area: 'Rajwada', wing: 'B', name: 'Pallavi Patil', lat: 17.6860, lng: 74.0208, milk: '1L Buffalo Milk Pouch' },
  { society: 'Bhavani Mandir Chowk', area: 'Rajwada', wing: 'A', name: 'Sharad Pawar', lat: 17.6872, lng: 74.0210, milk: '1L Cow Milk Pouch' },
  { society: 'Old Motor Stand Residency', area: 'Satara City', wing: 'C', name: 'Aarti Bhosale', lat: 17.6885, lng: 74.0212, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Link Gateway', area: 'Satara City', wing: 'B', name: 'Vilas Jadhav', lat: 17.6898, lng: 74.0214, milk: '1L Buffalo Milk Pouch' },
  { society: 'Ajinkya View Complex', area: 'Satara City', wing: 'A', name: 'Chitra More', lat: 17.6910, lng: 74.0215, milk: '1L Cow Milk Pouch' },
  { society: 'Shivaji Circle Towers', area: 'Satara City', wing: 'B', name: 'Raju Mane', lat: 17.6922, lng: 74.0216, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Road Enclave', area: 'Khed Road', wing: 'A', name: 'Sadhana Salunkhe', lat: 17.6932, lng: 74.0218, milk: '1L Buffalo Milk Pouch' },
  { society: 'Demo Marg Homes 1', area: 'Market Road', wing: 'C', name: 'Anil Chavan', lat: 17.6942, lng: 74.0219, milk: '1L Cow Milk Pouch' },
  { society: 'Demo Marg Homes 2', area: 'Market Road', wing: 'B', name: 'Lalita Jagtap', lat: 17.6950, lng: 74.0220, milk: '1L Cow Milk Pouch' },
  { society: 'Land Record West Gate', area: 'Market Road', wing: 'A', name: 'Kiran Kadam', lat: 17.6958, lng: 74.0221, milk: '1L Buffalo Milk Pouch' },
  { society: 'Cold Hub Approach Road 1', area: 'Market Road', wing: 'B', name: 'Varun Mohite', lat: 17.6964, lng: 74.0221, milk: '1L Cow Milk Pouch' },
  { society: 'Cold Hub Approach Road 2', area: 'Market Road', wing: 'A', name: 'Megha Pisal', lat: 17.6970, lng: 74.0222, milk: '1L Cow Milk Pouch' },
  { society: 'Plot 17 Perimeter South', area: 'Market Road', wing: 'C', name: 'Bapu Shinde', lat: 17.6973, lng: 74.0222, milk: '1L Buffalo Milk Pouch' },
  { society: 'Plot 17 Perimeter North', area: 'Market Road', wing: 'B', name: 'Smita Deshmukh', lat: 17.6975, lng: 74.0223, milk: '1L Cow Milk Pouch' },

  // Sector D: Final Loop Return to 17 Hub Building Central Cold Hub (Stops 46-60)
  { society: 'Market Road Society Gate 1', area: 'Market Road', wing: 'A', name: 'Sachin Patil', lat: 17.6978, lng: 74.0224, milk: '1L Cow Milk Pouch' },
  { society: 'Market Road Society Gate 2', area: 'Market Road', wing: 'B', name: 'Manisha Pawar', lat: 17.6980, lng: 74.0225, milk: '1L Buffalo Milk Pouch' },
  { society: 'Khed North Meadows', area: 'Khed', wing: 'A', name: 'Ajit Bhosale', lat: 17.6982, lng: 74.0226, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Enclave 1', area: 'Khed', wing: 'C', name: 'Tejaswini Jadhav', lat: 17.6983, lng: 74.0227, milk: '1L Cow Milk Pouch' },
  { society: 'Khed Enclave 2', area: 'Khed', wing: 'B', name: 'Shrikant More', lat: 17.6982, lng: 74.0228, milk: '1L Buffalo Milk Pouch' },
  { society: 'Hub Building Colony 1', area: 'Market Road', wing: 'A', name: 'Pushpa Mane', lat: 17.6980, lng: 74.0228, milk: '1L Cow Milk Pouch' },
  { society: 'Hub Building Colony 2', area: 'Market Road', wing: 'B', name: 'Deepak Salunkhe', lat: 17.6978, lng: 74.0227, milk: '1L Cow Milk Pouch' },
  { society: 'Hub Building Colony 3', area: 'Market Road', wing: 'A', name: 'Anuradha Chavan', lat: 17.6977, lng: 74.0226, milk: '1L Buffalo Milk Pouch' },
  { society: 'Land Record Housing 10', area: 'Market Road', wing: 'C', name: 'Gautam Jagtap', lat: 17.6976, lng: 74.0225, milk: '1L Cow Milk Pouch' },
  { society: 'Land Record Housing 11', area: 'Market Road', wing: 'B', name: 'Surekha Kadam', lat: 17.6975, lng: 74.0224, milk: '1L Cow Milk Pouch' },
  { society: 'Land Record Housing 12', area: 'Market Road', wing: 'A', name: 'Vasant Mohite', lat: 17.6975, lng: 74.0223, milk: '1L Buffalo Milk Pouch' },
  { society: 'Hub Building Plot 15', area: 'Market Road', wing: 'B', name: 'Jayshree Pisal', lat: 17.6976, lng: 74.0223, milk: '1L Cow Milk Pouch' },
  { society: 'Hub Building Plot 16', area: 'Market Road', wing: 'A', name: 'Sanjay Shinde', lat: 17.6976, lng: 74.0223, milk: '1L Cow Milk Pouch' },
  { society: 'Hub Building Plot 17 Front', area: '17, Hub Building', wing: 'B', name: 'Vidya Deshmukh', lat: 17.6976, lng: 74.0223, milk: '1L Buffalo Milk Pouch' },
  { society: 'Central Cold Hub Depot (Loop Complete)', area: '17, Hub Building', wing: 'A', name: 'Ramesh Patil', lat: 17.6976, lng: 74.0223, milk: '1L Cow Milk Pouch' },
];

/**
 * Returns empty initial stop list (routes populate strictly from real Firestore orders/subscriptions).
 */
export function generateCircularRouteStops(
  _routeId: string,
  _partnerId: string,
  _totalPouchCount: number = 0
): RouteStop[] {
  return [];
}

/**
 * Builds an empty live DailyRoute scaffold for a delivery partner.
 */
export function generateCircularDailyRoute(
  partner: DeliveryPartner,
  shift: 'MORNING' | 'EVENING' = 'MORNING'
): DailyRoute {
  return {
    id: `route_${partner.routeId.toLowerCase()}`,
    routeId: partner.routeId,
    riderId: partner.id,
    riderName: partner.name,
    date: new Date().toISOString().slice(0, 10),
    shift,
    totalStops: 0,
    completedStops: 0,
    status: 'IN_PROGRESS',
    stops: [],
    isCircular: true,
    totalPouches: 0,
    deliveredPouches: 0,
    loopTotalKm: 0,
    hubStartLocation: CENTRAL_COLD_HUB,
    estimatedCompletionTime: '07:15 AM',
  };
}
