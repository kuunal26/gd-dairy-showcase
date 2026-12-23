export type UserRole =
  | 'ADMIN'
  | 'MARKETING'
  | 'SUPPLIER'
  | 'TRANSPORTER'
  | 'WAREHOUSE'
  | 'RIDER'
  | 'CUSTOMER';

export type AddressLabel = 'HOME' | 'OFFICE' | 'PARENTS' | 'OTHER';

export interface UserAddress {
  id?: string;
  label?: AddressLabel;
  isDefault?: boolean;
  city: string; // Satara
  area: string; // e.g. Market Road, Powai Naka, Godoli, Karanje, Shahupuri
  pincode: string; // e.g. 415001, 415002
  society: string; // e.g. Ajinkya Heights
  wing: string; // e.g. B Wing
  flat: string; // e.g. B-402
  floor?: string;
  hasLift?: boolean;
  deliveryPreference: 'SILENT_BAG' | 'RING_BELL' | 'SECURITY_GUARD';
  specialInstructions?: string;
}

export interface AppUser {
  id: string;
  uid?: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  address?: UserAddress;
  addresses?: UserAddress[];
  walletBalance?: number;
  meta?: Record<string, any>;
  hasCompletedOnboarding?: boolean;
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  category: 'MILK' | 'DAIRY_ESSENTIALS' | 'GHEE_BUTTER' | 'BEVERAGES';
  price: number;
  unit: string;
  fat?: string;
  snf?: string;
  description: string;
  inStock: boolean;
  badge?: string;
  availableForSubscription?: boolean;
  availableForInstant?: boolean;
  estimatedMinutes?: number;
}

export interface Subscription {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  society: string;
  flat: string;
  morningCowLiters: number;
  morningBuffLiters: number;
  eveningCowLiters: number;
  eveningBuffLiters: number;
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
  frequency: 'DAILY' | 'ALTERNATE_DAYS' | 'WEEKDAYS';
  pausedDates: string[]; // YYYY-MM-DD
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  unit: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface InstantOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  phone: string;
  deliveryAddress: UserAddress;
  items: OrderItem[];
  itemCount: number;
  totalAmount: number;
  paymentMethod: 'WALLET' | 'UPI_CASHFREE' | 'COD';
  paymentStatus: 'PAID' | 'PENDING';
  orderStatus: 'PLACED' | 'PACKING' | 'OUT_FOR_DELIVERY' | 'DELIVERED';
  deliveryType?: 'SINGLE_PRODUCT_INSTANT' | 'SUBSCRIPTION_MORNING';
  estimatedDeliveryTime?: string;
  etaMinutes?: number;
  assignedRiderId?: string;
  assignedRiderName?: string;
  assignedRiderPhone?: string;
  assignedRiderVehicle?: string;
  assignedRiderRating?: number;
  assignedRiderPhoto?: string;
  riderLocation?: {
    lat: number;
    lng: number;
    updatedAt?: string;
  };
  hubLocation?: {
    lat: number;
    lng: number;
    name: string;
  };
  otpCode?: string;
  createdAt: string;
  deliveredAt?: string;
}

export interface DeliveryPartner {
  id: string;
  name: string;
  phone: string;
  photo?: string;
  rating: number;
  totalDeliveries: number;
  vehicleNo: string;
  vehicleModel: string;
  routeId: string;
  zone: string;
  status: 'ONLINE' | 'BUSY' | 'OFFLINE';
  currentLocation: {
    lat: number;
    lng: number;
    area: string;
  };
  activeOrdersCount: number;
  maxCapacity: number;
}

export interface RouteStop {
  stopNumber: number;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  phone?: string;
  address: string;
  lat?: number;
  lng?: number;
  society?: string;
  wing?: string;
  flat?: string;
  items: string;
  litres?: number; // Total volume in litres (e.g. 1.0, 1.5, 2.0)
  status: 'PENDING' | 'DELIVERED' | 'FAILED';
  deliveryPreference?: 'SILENT_BAG' | 'RING_BELL' | 'SECURITY_GUARD';
  dropPreference?: 'SILENT_BAG' | 'RING_BELL' | 'SECURITY_GUARD';
  specialInstructions?: string;
  deliveredAt?: string;
  proofType?: 'PHOTO' | 'OTP';
  proofPhotoUrl?: string;
  watermarkDetails?: {
    timestamp: string;
    location: string;
    flat: string;
  };
  otpCode?: string;
}

export interface RiderKYC {
  panNumber: string;
  panDocUrl?: string;
  aadhaarNumber: string; // Encrypted / Masked (e.g. XXXX-XXXX-4891)
  aadhaarDocUrl?: string;
  selfieUrl?: string;
  vehicleNo: string; // e.g. MH-11-AX-4492 (Satara)
  vehicleType?: 'MOTORCYCLE' | 'SCOOTER' | 'EV';
  vehicleInsuranceNo: string;
  vehicleInsuranceDocUrl?: string;
  personalAccidentInsuranceNo: string;
  personalAccidentDocUrl?: string;
  bankAccountNo: string;
  bankIfsc: string;
  bankHolderName: string;
  bankBranch?: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  verifiedAt?: string;
  residentialAddress?: string;
}

export interface RiderStrike {
  id: string;
  level: 1 | 2 | 3;
  title: string;
  reason: string;
  timestamp: string;
  resolved: boolean;
}

export interface RiderProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  routeId: string;
  area: string;
  shift: 'MORNING' | 'EVENING';
  shiftStartTime: string; // e.g. 06:00 AM
  hasCompletedOnboarding: boolean;
  termsAccepted: boolean;
  termsAcceptedAt?: string;
  signatureText?: string;
  kyc: RiderKYC;
  strikesCount: number; // 0 to 3
  strikes: RiderStrike[];
  todayCompletedStops: number;
  todayTotalStops: number;
  todayLitres?: number; // Total litres delivered today
  todayEarnings: number; // ₹4.50 per Litre base commission
  todayDiwaliBonus?: number; // ₹0.50 per Litre Diwali bonus
  cashCollectedToday: number; // COD collection
  pendingPayout15Days: number; // Accumulated ₹4.50/L for 15th / 30th payout
  diwaliBonusAccumulated: number; // ₹0.50 per Litre accumulated for October payout
  diwaliPayoutMonth?: string; // e.g. "Every October"
  quarterlyIncentivePoints?: number; // Legacy/optional
  diwaliCoins?: number; // Legacy/seasonal performance coins
  status: 'ACTIVE' | 'SUSPENDED' | 'OFF_DUTY' | 'ONBOARDING';
  updatedAt?: string;
}

export interface DailyRoute {
  id: string;
  routeId: string;
  riderId: string;
  riderName: string;
  date: string;
  shift: 'MORNING' | 'EVENING';
  totalStops: number;
  completedStops: number;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
  stops: RouteStop[];
  isCircular?: boolean;
  totalPouches?: number;
  deliveredPouches?: number;
  loopTotalKm?: number;
  hubStartLocation?: { lat: number; lng: number; address: string };
  estimatedCompletionTime?: string;
}

export interface WarehouseBatch {
  id: string;
  batchCode: string;
  milkType: 'COW' | 'BUFFALO';
  quantityLiters: number;
  allocatedLiters: number;
  packedDate: string;
  expiryDate: string;
  storageChiller: string;
  tempCelsius: number;
  status: 'CHILLED' | 'DISPATCHING' | 'EMPTY';
}

export interface TransportTrip {
  id: string;
  transporterId: string;
  transporterName: string;
  vehicleNo: string;
  collectionCenter: string;
  cansCollected: number;
  totalLiters: number;
  tempCelsius: number;
  status: 'EN_ROUTE' | 'COLLECTING' | 'DELIVERED_TO_PLANT';
  updatedAt: string;
}

export interface SupplierEntry {
  id: string;
  supplierId: string;
  supplierName: string;
  centerName: string;
  shift: 'MORNING' | 'EVENING';
  milkType: 'COW' | 'BUFFALO';
  liters: number;
  fat: number;
  snf: number;
  ratePerLiter: number;
  totalPayout: number;
  status: 'VERIFIED' | 'PENDING';
  date: string;
}

export interface WalletTransaction {
  id: string;
  customerId: string;
  type: 'CREDIT' | 'DEBIT';
  amount: number;
  description: string;
  balanceAfter: number;
  timestamp: string;
  paymentId?: string;
}

// Single Source of Truth for Collection Names
export const COL_USERS = 'users';
export const COL_PRODUCTS = 'products';
export const COL_ORDERS = 'orders';
export const COL_SUBSCRIPTIONS = 'subscriptions';
export const COL_DAILY_ROUTES = 'daily_routes';
export const COL_RIDERS = 'riders';
export const COL_WAREHOUSE_BATCHES = 'warehouse_batches';
export const COL_WAREHOUSE_MANAGERS = 'warehouse_managers';
export const COL_STAFF_CREDENTIALS = 'staff_credentials';
export const COL_TRANSPORT_TRIPS = 'transport_trips';
export const COL_SUPPLIER_ENTRIES = 'supplier_entries';
export const COL_WALLET_TXNS = 'wallet_transactions';
export const COL_SUPPLIER_PROFILES = 'supplier_profiles';
export const COL_TRANSPORTER_PROFILES = 'transporter_profiles';
export const COL_WAREHOUSE_WASTAGE = 'warehouse_wastage';
export const COL_SUPPORT_TICKETS = 'supportTickets';
export const COL_INVESTOR_APPLICATIONS = 'investorApplications';
export const COL_COLLATERAL_RECORDS = 'collateralRecords';
export const COL_REFERRALS = 'referrals';

export interface ConsumerReferral {
  id: string;
  referrerId: string;
  referrerName: string;
  referrerPhone: string;
  consumerName: string;
  consumerPhone: string;
  pointsEarned: number;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED';
  createdAt: string;
  date: string;
}

export type InvestorTier = 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';

export interface InvestorApplication {
  id?: string;
  applicationId: string; // e.g. "GD-INV-2026-0042"
  applicantName: string;
  phone: string;
  email: string;
  panNumber: string;
  maskedAadhaar?: string;
  occupation?: string;
  address: string;
  nominee: {
    name: string;
    relationship: string;
    phone?: string;
    dob?: string;
  };
  tier: InvestorTier;
  proposedAmount: number;
  paymentMode: 'RTGS' | 'NEFT' | 'CHEQUE';
  bankDetails: {
    accountNumberMasked: string;
    ifsc: string;
    bankName: string;
  };
  applicationStatus: 'SUBMITTED' | 'UNDER_REVIEW' | 'KYC_VERIFIED' | 'MORTGAGE_PENDING' | 'ACTIVE';
  termsAccepted: boolean;
  termsAcceptedAt: string;
  allocatedSurveyNo?: string;
  mortgageDeedNumber?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CollateralRecord {
  id?: string;
  recordId: string;
  surveyNumber: string;
  village: string;
  taluka: string;
  district: string;
  totalAcreage: number; // e.g. 50
  allocatedAcreage: number;
  unallocatedAcreage: number;
  readyReckonerRatePerAcre: number;
  subRegistrarOffice: string;
  mutationOrderNo: string;
  investorLienAllocations: {
    investorId: string;
    investorNameMasked: string;
    applicationId: string;
    mortgageDeedNumber: string;
    allocatedAreaAcres: number; // e.g. 0.5
    subRegistrarOffice: string; // "Satara"
    mutationDate: string;
    status: 'ACTIVE' | 'RELEASED';
  }[];
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  category: string;
  orderId?: string | null;
  orderDetails?: string | null;
  photoUrl?: string | null;
  message: string;
  rating?: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WarehouseWastageEntry {
  id: string;
  batchId: string;
  batchCode: string;
  productName: string;
  quantityLost: number;
  unit: string;
  estimatedCost: number;
  reason: 'POUCH_BURST' | 'SEAL_DEFECT' | 'COLD_CHAIN_BREACH' | 'EXPIRY_RETURN' | 'OTHER';
  notes?: string;
  timestamp: string;
  status: 'PENDING_REVIEW' | 'APPROVED_COST' | 'DISMISSED';
  dueProcessWindowHours: number; // 48-hour window per B3
}

export interface StaffAccount {
  id: string;
  name: string;
  role: 'WAREHOUSE' | 'RIDER' | 'TRANSPORTER' | 'SUPPLIER' | 'MARKETING';
  username: string;
  password: string;
  phone: string;
  email: string;
  facilityOrRoute: string;
  salaryOrRate: string;
  referralCode?: string;
  commissionPerMonthlySub?: number;
  upiId?: string;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  termsVersion?: string;
  signatureText?: string;
  registrationFeePaid?: boolean;
  registrationFeeAmount?: number;
  registrationOrderId?: string;
  registrationCfOrderId?: string;
  registrationPaidAt?: string;
  feeWaived?: boolean;
  feeWaivedAt?: string;
  feeWaivedBy?: string;
  status: 'ACTIVE' | 'SUSPENDED';
  assignedBy?: string;
  assignedAt: string;
  updatedAt?: string;
}

export const COL_MARKETING_REGISTRATIONS = 'marketing_registrations';

export interface MarketingRegistrationRecord {
  id: string; // canonical `ba_${cleanPhone}`
  staffId: string;
  name: string;
  phone: string;
  referralCode: string;
  upiId?: string;
  termsAccepted: boolean;
  termsAcceptedAt?: string;
  termsVersion?: string;
  signatureText?: string;
  registrationFeePaid: boolean;
  registrationFeeAmount: number;
  registrationOrderId?: string;
  registrationCfOrderId?: string;
  registrationPaidAt?: string;
  feeWaived?: boolean;
  feeWaivedAt?: string;
  feeWaivedBy?: string;
  pendingOrderId?: string;
  pendingSignatureText?: string;
  pendingUpiId?: string;
  pendingCreatedAt?: string;
  paymentStatus?: 'PENDING' | 'PAID' | 'FAILED' | 'WAIVED';
  updatedAt: string;
}

export const COL_MARKETING_LEADS = 'marketing_leads';

export type LeadStatus = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'NOT_INTERESTED';

export interface MarketingLead {
  id: string;
  staffId: string;
  staffName: string;
  staffPhone: string;
  referralCode: string;
  customerName: string;
  customerPhone: string;
  societyOrArea?: string;
  source: 'MANUAL' | 'CSV_IMPORT' | 'VCF_IMPORT' | 'INCOMING_LINK' | 'CUSTOMER_SIGNUP';
  status: LeadStatus;
  monthlySubscribed: boolean;
  subscriptionPlan?: string;
  commissionCredited: boolean;
  commissionAmount: number; // ₹50 for first monthly subscription
  notes?: string;
  lastContactedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseKYC {
  panNumber: string;
  aadhaarNumber: string;
  selfieUrl?: string;
  insurancePolicyNo: string; // Personal & Occupational Hazard Insurance (₹10 Lakh Cover)
  equipmentForkliftLicenseNo: string; // Material Handling & Forklift Operator License
  bankAccountNo: string;
  bankIfsc: string;
  bankHolderName: string;
  bankBranch: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  residentialAddress?: string;
}

export interface WarehouseProtocol {
  date: string;
  morningColdRoomCheck: boolean; // +4.2°C Temperature check
  coldRoomTempCelsius: number; // e.g. 4.2
  coldRoomTempAt?: string; // when the manager last typed a reading in (no sensor is connected)
  packingTargetDone: boolean; // Daily milk packing target
  fefoScanCompleted: boolean; // First Expired First Out verified
  closingAuditCompleted: boolean; // Night stock audit done
}

export interface WarehouseReminder {
  id: string;
  level: 1 | 2 | 3;
  title: string;
  reason: string;
  timestamp: string;
  resolved: boolean;
}

export interface WarehouseMonthlyBill {
  month: string; // e.g. "November 2026"
  baseSalary: number; // ₹25,000
  performanceIncentive: number; // ₹3,000 (Zero Wastage Bonus)
  penalties: number; // ₹0
  netPayable: number; // ₹28,000
  payoutStatus: 'SCHEDULED' | 'TRANSFERRED';
  payoutDate: string; // "10th of Next Month (10th Dec 2026)"
}

export interface WarehouseManagerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  warehouseId: string;
  facilityName: string;
  coldRoom: string;
  hasCompletedOnboarding: boolean;
  termsAccepted: boolean;
  termsAcceptedAt?: string;
  signatureText?: string;
  kyc: WarehouseKYC;
  protocol: WarehouseProtocol;
  remindersCount: number;
  reminders: WarehouseReminder[];
  rewardCoins: number; // GD Warehouse Coins
  monthlyBilling: WarehouseMonthlyBill;
  status: 'ACTIVE' | 'SUSPENDED' | 'ONBOARDING';
  updatedAt?: string;
}

/* ═══════════════════════════════════════════════════════════════
   FARMER (MILK SUPPLIER) PROFILE & AUTOMATION MODELS
   ═══════════════════════════════════════════════════════════════ */
export interface FarmerKYC {
  panNumber: string;
  aadhaarNumber: string; // Encrypted / Masked (e.g. XXXX-XXXX-7721)
  selfieUrl?: string;
  bankAccountNo: string;
  bankIfsc: string;
  bankHolderName: string;
  residentialAddress?: string;
  membershipFeePaid: boolean; // ₹1,000/- annual membership fee
  membershipTxnId?: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface FarmerReminder {
  id: string;
  level: 1 | 2 | 3; // 1: Mild reminder (low FAT/SNF or delay), 2: Warning notice, 3: Final suspension
  title: string;
  reason: string;
  timestamp: string;
  resolved: boolean;
}

export interface FarmerMilkSupplyEntry {
  id: string;
  date: string;
  shift: 'MORNING' | 'EVENING';
  milkType: 'COW' | 'BUFFALO' | 'DESI_COW';
  liters: number; // e.g. 45.5 L
  fat: number; // e.g. 6.5 %
  snf: number; // e.g. 9.0 %
  ratePerLiter: number; // e.g. ₹68 / L
  totalPayout: number; // liters * rate
  slipNo: string;
  whatsappSent: boolean;
  timestamp: string;
}

export interface FarmerMonthlyBill {
  month: string; // e.g. "November 2026"
  totalLitersSupplied: number;
  grossAmount: number;
  bonuses: number;
  deductions: number;
  netPayable: number;
  payoutStatus: 'SCHEDULED' | 'TRANSFERRED';
  payoutDate: string; // "10th of Next Month (10th Dec 2026)"
  weekendPayoutBalance: number; // Weekly direct transfer
}

export interface FarmerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  villageCenter: string;
  hasCompletedOnboarding: boolean;
  termsAccepted: boolean;
  termsAcceptedAt?: string;
  signatureText?: string;
  kyc: FarmerKYC;
  remindersCount: number;
  reminders: FarmerReminder[];
  gdFarmerCoins: number; // Reward points for high FAT/SNF
  monthlyBilling: FarmerMonthlyBill;
  status: 'ACTIVE' | 'SUSPENDED' | 'ONBOARDING';
  updatedAt?: string;
}

/* ═══════════════════════════════════════════════════════════════
   TRANSPORTER & PROCESSING UNIT OPERATOR MODELS
   ═══════════════════════════════════════════════════════════════ */
export interface TransporterKYC {
  panNumber: string;
  aadhaarNumber: string; // Encrypted / Masked
  selfieUrl?: string;
  vehicleNo: string; // e.g. MH-13-AB-1234
  vehicleInsuranceNo: string;
  personalAccidentInsuranceNo: string;
  bankAccountNo: string;
  bankIfsc: string;
  bankHolderName: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface TransporterReminder {
  id: string;
  level: 1 | 2 | 3; // 1: Delay/mistake, 2: Temp rise / late record penalty, 3: Account lock
  title: string;
  reason: string;
  timestamp: string;
  resolved: boolean;
}

export interface TransporterCollectionStop {
  id: string;
  stopNumber: number;
  village: string; // Mohol, Penur, etc.
  centerName: string;
  expectedCans: number;
  collectedCans: number;
  collectedLiters: number;
  geoStatus: 'CHECKED_IN' | 'PENDING';
  arrivedAt?: string;
}

export interface TransporterMonthlyBill {
  month: string;
  milkProcessedLiters: number; // Total LPD processed (₹1 per L)
  fruitVegPackedKg: number; // Total Kgs sorted & packed (₹1 per Kg)
  milkIncentiveEarned: number; // ₹1 / Liter
  fruitVegIncentiveEarned: number; // ₹1 / Kg
  damageDeductions: number;
  netPayable: number;
  payoutStatus: 'SCHEDULED' | 'TRANSFERRED';
  payoutDate: string; // "10th of Next Month"
}

export interface TransporterProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicleNo: string;
  collectionRoute: string; // "Mohol -> Penur -> Dairy Plant"
  currentTempCelsius: number; // Safe: 2°C - 4°C
  hasCompletedOnboarding: boolean;
  termsAccepted: boolean;
  termsAcceptedAt?: string;
  signatureText?: string;
  kyc: TransporterKYC;
  remindersCount: number;
  reminders: TransporterReminder[];
  gdGramshaktiCoins: number;
  todayMilkLiters: number; // Daily target 5,000 LPD
  todayFruitVegKg: number; // Daily target 2,000 Kg
  monthlyBilling: TransporterMonthlyBill;
  status: 'ACTIVE' | 'SUSPENDED' | 'ONBOARDING';
  updatedAt?: string;
}
