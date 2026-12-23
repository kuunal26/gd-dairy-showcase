/**
 * GD GROUP / TECHNICAL DELIVERY - Website Development Handbook V7.0
 * Chapter 06: Projects (P01–P08, F01)
 * Chapter 09: Regulated Services (R17–18, R23, R24, R33)
 * GDBIOGAS AIF & Satara ₹10,000 Cr Programme Master Dataset
 */

export const V7_COLORS = {
  aifPurple: '#6A4C93',
  aifPurpleDark: '#4A316A',
  aifPurpleLight: '#F3EBF9',
  sataraGold: '#8B6F2E',
  sataraGoldLight: '#FBF7ED',
  fpcGreen: '#1B7A3D',
  fpcGreenDark: '#0E3813',
  navy: '#142C44',
  butter: '#FFE7A8',
  orange: '#B84C16',
  milkWhite: '#FFF9E6',
  verifyGray: '#555555',
  slateDark: '#1E293B',
  bgSoft: '#F8F6F2',
};

// Regulatory Sandbox & Compliance Notice (Handbook Page 1, 5, 32)
export const V7_REGULATORY_DISCLAIMER = {
  baselineDate: '30 November 2026',
  handbookVersion: 'V7.0',
  gateStatus: 'LIVE_PRODUCTION',
  title: 'Proposed Alternative Investment Fund (Category II AIF) — Institutional Desk',
  summary:
    'GDBIOGAS AIF is a proposed Category II Alternative Investment Fund registered with SEBI under AIF Regulations 2012 (registration in progress). Information presented is for institutional planning and private design workflow only. This does not constitute an offer, invitation, or public solicitation to invest. Production mutations and live financial collection remain strictly gated.',
  principles: [
    'Gate D Compliance: All live collection and solicitation endpoints return GATE_CLOSED until independent regulatory approvals.',
    'No Commingling: AIF fund assets are held strictly in an independent SEBI-registered Custodian Escrow Bank Account, entirely separate from GD Gramshakti FPC or retail accounts.',
    'Accredited Investors Only: Commitments are restricted to eligible Institutional and Accredited Investors under SEBI guidelines with minimum ₹1 Crore commitment.',
    'Factual Performance: Projections and village capacities are engineering planning targets, not guaranteed returns.',
  ],
};

// Proposed GDBIOGAS AIF Specifications (Handbook Page 32)
export interface AifFundParameters {
  fundName: string;
  fundType: string;
  targetCorpusMin: number; // ₹4,000 Cr
  targetCorpusMax: number; // ₹10,000 Cr
  firstCloseTargetMin: number; // ₹100 Cr
  firstCloseTargetMax: number; // ₹500 Cr
  minimumCommitment: number; // ₹1,00,00,000 (₹1 Cr)
  tenureYears: number; // 8 years
  extensionYears: number; // 2 years
  sponsorEntity: string;
  investmentManager: string;
  custodianBank: string;
  escrowMechanism: string;
  targetGrossIRR: string;
  sectors: string[];
}

export const GDBIOGAS_AIF_PARAMS: AifFundParameters = {
  fundName: 'GDBIOGAS Green Clean Energy Fund',
  fundType: 'Category II Alternative Investment Fund (SEBI Registration in progress)',
  targetCorpusMin: 40000000000, // ₹4,000 Cr
  targetCorpusMax: 100000000000, // ₹10,000 Cr
  firstCloseTargetMin: 1000000000, // ₹100 Cr
  firstCloseTargetMax: 5000000000, // ₹500 Cr
  minimumCommitment: 10000000, // ₹1 Crore
  tenureYears: 8,
  extensionYears: 2,
  sponsorEntity: 'GDBiogas Pvt Ltd (GD Group)',
  investmentManager: 'GDBiogas Investment Managers LLP',
  custodianBank: 'SEBI-Registered Scheduled Commercial Bank Custodian (Designated Escrow)',
  escrowMechanism: 'Dual-Signatory Independent Escrow with Regulatory Audit Trail',
  targetGrossIRR: '18%–22% (Target Planning Model, Not Guaranteed)',
  sectors: [
    'Hydrothermal Carbonization (HTC) Biocoal Infrastructure',
    'High-Yield Captive Energy Crops (Bambusa Balcooa & Pakchong-1 Super Napier)',
    '100 Decentralized Village Organic Waste Processing Plants',
    'Satara District Central Green Chemical & Bio-Refinery (3,000 TPD)',
    'Rural Circular Bio-Economy & Carbon Sequestration Assets',
  ],
};

// Satara ₹10,000 Cr Programme Phasing (Handbook Page 4, 19, 21)
export interface SataraPhaseInfo {
  phaseId: string;
  name: string;
  capexAmount: string; // e.g. "₹1,500 Crores"
  capexNumeric: number;
  villagesCount: number;
  capacityTPD: number;
  description: string;
  milestones: string[];
  status: 'PILOT_COMMISSIONING' | 'PLANNED_EXPANSION' | 'MACRO_REFINERY';
}

export const SATARA_10000CR_PHASES: SataraPhaseInfo[] = [
  {
    phaseId: 'PHASE_1',
    name: 'Phase 1: Anchor Village Hubs (10 Plants)',
    capexAmount: '₹1,500 Crores',
    capexNumeric: 15000000000,
    villagesCount: 10,
    capacityTPD: 400,
    description:
      'Execution of initial 10 decentralized 40 TPD HTC village plants across Satara and Khed talukas, establishing primary raw material feed chains and captive Napier and Bamboo agronomy clusters.',
    milestones: [
      '10 Village Gram Panchayat land allotments & 7/12 documentation',
      'Installation of 10 automated Hydrothermal Carbonization reactors (40 TPD each)',
      'Captive feedstock development: 500 acres Super Napier & 300 acres Bamboo',
      'Commissioning of grid power, water recirculation, and QA sampling labs',
      'Integration with local dairy farmers for dung and crop residue aggregation',
    ],
    status: 'PILOT_COMMISSIONING',
  },
  {
    phaseId: 'PHASE_2',
    name: 'Phase 2: District-Wide Expansion (50 Villages)',
    capexAmount: '₹4,000 Crores',
    capexNumeric: 40000000000,
    villagesCount: 50,
    capacityTPD: 2000,
    description:
      'Expanding decentralized bio-energy plants to 50 rural clusters across Karad, Koregaon, Wai, and Phaltan talukas, achieving 2,000 TPD combined daily feedstock capacity.',
    milestones: [
      '50 Village cluster surveys and environmental screening approvals',
      'Scaled biomass aggregation logistics with dedicated electric tipping fleets',
      '2,000 TPD cumulative biocoal production supplying thermal plants and cement kilns',
      'Deployment of 500 automated collection weighing scales with QR batch generation',
      'Farmer agro-residue buyback contracts benefiting 15,000+ local farming households',
    ],
    status: 'PLANNED_EXPANSION',
  },
  {
    phaseId: 'PHASE_3',
    name: 'Phase 3: 100 Villages & 3,000 TPD Central Refinery',
    capexAmount: '₹4,500 Crores',
    capexNumeric: 45000000000,
    villagesCount: 100,
    capacityTPD: 7000, // 4,000 TPD village plants + 3,000 TPD central refinery
    description:
      'Completion of all 100 village units (4,000 TPD) plus construction of the flagship 3,000 TPD Satara Central Green Bio-Refinery for high-grade biochemicals, liquid biofuels, and green hydrogen synthesis.',
    milestones: [
      '100 Village decentralized plants fully commissioned and networked',
      'Flagship 3,000 TPD Satara Central Bio-Refinery commissioning',
      '7,000 TPD gross stage capacity (note: sum represents gross processing capacity)',
      'High-grade activated bio-carbon and biochemical export compliance certifications',
      'Direct carbon credit validation under Verra / Gold Standard registries',
    ],
    status: 'MACRO_REFINERY',
  },
];

// Satara Verified Village Directory (Handbook Page 20, 21)
export interface SataraVillageRecord {
  villageId: string;
  name: string;
  nameMarathi: string;
  taluka: string;
  pincode: string;
  population: number;
  households: number;
  dailyWasteTPD: number;
  agriResidueTPD: number;
  landAvailableAcres: number;
  panchayatApproval: boolean;
  score: number; // 0 to 100
  phase: 'Phase 1' | 'Phase 2' | 'Phase 3';
  status: 'SELECTED' | 'SURVEY_UNDERWAY' | 'PENDING_REVIEW';
}

export const SATARA_VILLAGE_DIRECTORY: SataraVillageRecord[] = [
  {
    villageId: 'SAT-VIL-001',
    name: 'Khed',
    nameMarathi: 'खेड',
    taluka: 'Satara',
    pincode: '415003',
    population: 4850,
    households: 940,
    dailyWasteTPD: 18.5,
    agriResidueTPD: 32.0,
    landAvailableAcres: 5.2,
    panchayatApproval: true,
    score: 92,
    phase: 'Phase 1',
    status: 'SELECTED',
  },
  {
    villageId: 'SAT-VIL-002',
    name: 'Vadgaon Phata',
    nameMarathi: 'वडगाव फाटा',
    taluka: 'Satara',
    pincode: '415004',
    population: 3620,
    households: 710,
    dailyWasteTPD: 14.2,
    agriResidueTPD: 28.5,
    landAvailableAcres: 4.8,
    panchayatApproval: true,
    score: 88,
    phase: 'Phase 1',
    status: 'SELECTED',
  },
  {
    villageId: 'SAT-VIL-003',
    name: 'Godoli Rural',
    nameMarathi: 'गोडोली ग्रामीण',
    taluka: 'Satara',
    pincode: '415002',
    population: 5200,
    households: 1020,
    dailyWasteTPD: 21.0,
    agriResidueTPD: 25.0,
    landAvailableAcres: 3.5,
    panchayatApproval: true,
    score: 86,
    phase: 'Phase 1',
    status: 'SELECTED',
  },
  {
    villageId: 'SAT-VIL-004',
    name: 'Shahunagar',
    nameMarathi: 'शाहूनगर',
    taluka: 'Satara',
    pincode: '415001',
    population: 4100,
    households: 820,
    dailyWasteTPD: 16.0,
    agriResidueTPD: 22.0,
    landAvailableAcres: 4.0,
    panchayatApproval: true,
    score: 84,
    phase: 'Phase 1',
    status: 'SELECTED',
  },
  {
    villageId: 'SAT-VIL-005',
    name: 'Rahimatpur',
    nameMarathi: 'रहिमतपूर',
    taluka: 'Koregaon',
    pincode: '415511',
    population: 8900,
    households: 1650,
    dailyWasteTPD: 28.0,
    agriResidueTPD: 45.0,
    landAvailableAcres: 6.0,
    panchayatApproval: true,
    score: 89,
    phase: 'Phase 1',
    status: 'SELECTED',
  },
  {
    villageId: 'SAT-VIL-006',
    name: 'Wai Rural',
    nameMarathi: 'वाई ग्रामीण',
    taluka: 'Wai',
    pincode: '412803',
    population: 6400,
    households: 1250,
    dailyWasteTPD: 22.5,
    agriResidueTPD: 36.0,
    landAvailableAcres: 4.5,
    panchayatApproval: true,
    score: 82,
    phase: 'Phase 2',
    status: 'SURVEY_UNDERWAY',
  },
  {
    villageId: 'SAT-VIL-007',
    name: 'Karad North Cluster',
    nameMarathi: 'कराड उत्तर क्लस्टर',
    taluka: 'Karad',
    pincode: '415110',
    population: 11200,
    households: 2100,
    dailyWasteTPD: 38.0,
    agriResidueTPD: 62.0,
    landAvailableAcres: 8.0,
    panchayatApproval: true,
    score: 91,
    phase: 'Phase 2',
    status: 'SURVEY_UNDERWAY',
  },
  {
    villageId: 'SAT-VIL-008',
    name: 'Phaltan Sugar Belt',
    nameMarathi: 'फलटण शुगर बेल्ट',
    taluka: 'Phaltan',
    pincode: '415523',
    population: 9500,
    households: 1800,
    dailyWasteTPD: 34.0,
    agriResidueTPD: 78.0,
    landAvailableAcres: 7.5,
    panchayatApproval: false,
    score: 76,
    phase: 'Phase 2',
    status: 'SURVEY_UNDERWAY',
  },
  {
    villageId: 'SAT-VIL-009',
    name: 'Patan Valley Cluster',
    nameMarathi: 'पाटण व्हॅली क्लस्टर',
    taluka: 'Patan',
    pincode: '415206',
    population: 5800,
    households: 1100,
    dailyWasteTPD: 15.0,
    agriResidueTPD: 29.0,
    landAvailableAcres: 5.0,
    panchayatApproval: false,
    score: 68,
    phase: 'Phase 3',
    status: 'PENDING_REVIEW',
  },
  {
    villageId: 'SAT-VIL-010',
    name: 'Khandala Industrial Fringe',
    nameMarathi: 'खंडाळा इंडस्ट्रियल फ्रिंज',
    taluka: 'Khandala',
    pincode: '412802',
    population: 7100,
    households: 1350,
    dailyWasteTPD: 26.0,
    agriResidueTPD: 31.0,
    landAvailableAcres: 6.2,
    panchayatApproval: false,
    score: 72,
    phase: 'Phase 3',
    status: 'PENDING_REVIEW',
  },
];

// Private PPM Clauses & Structured Risk Sections (Handbook Page 32)
export const DRAFT_PPM_SECTIONS = [
  {
    sectionId: 'PPM-01',
    title: 'Executive Summary & Fund Objective',
    clauses: [
      'GDBIOGAS Green Clean Energy Fund (the "Fund") is structured as a close-ended Category II Alternative Investment Fund registered with SEBI.',
      'The primary investment objective is to achieve long-term capital appreciation and recurring cash dividend yields by investing in green infrastructure, decentralized biomass conversion facilities, and circular agricultural assets.',
      'The Fund targets a total corpus of ₹4,000 Crores to ₹10,000 Crores with an 8-year commitment tenure and up to 2 years of manager extensions subject to LP Advisory Board approval.',
    ],
  },
  {
    sectionId: 'PPM-02',
    title: 'Technology & Environmental Architecture',
    clauses: [
      'The Fund deploys advanced Hydrothermal Carbonization (HTC) reactors operating at 180°C–240°C under sub-critical water pressure (20–35 bar) converting wet organic waste into high-calorific biocoal (21–25 MJ/kg).',
      'Captive plantations of Bambusa Balcooa (industrial bamboo) and Pakchong-1 Super Napier provide predictable, price-insulated lignocellulosic feedstock.',
      'Co-products include organic liquid biochemical soil amendments (potassium and nitrogen enriched) and condensed organic fertilizer, creating zero-discharge circular economics.',
    ],
  },
  {
    sectionId: 'PPM-03',
    title: 'Statutory Risk Disclosures & Limitations',
    clauses: [
      'Illiquid Instrument: Units in a Category II AIF are not publicly traded on stock exchanges and are subject to mandatory transfer restrictions.',
      'Agronomic & Climatic Risk: Agricultural yields of Napier grass and bamboo feedstock may vary based on rainfall, monsoon patterns, and groundwater availability.',
      'Regulatory Clearances: Construction of village plants and central refinery is subject to statutory permissions including MPCB consent to establish, Gram Panchayat NOC, and PESO/explosives approvals where applicable.',
      'No Assured Return: Historical yields and projection models (18%–22% gross IRR) represent operational business targets and are not guaranteed debt returns.',
    ],
  },
  {
    sectionId: 'PPM-04',
    title: 'Governance, Escrow & Fees',
    clauses: [
      'All capital contributions are remitted directly to an independent SEBI-regulated Custodian Escrow Bank Account. No cash or intermediary collections are permitted.',
      'Management Fee: 1.5% per annum on active capital commitments during the commitment period; 1.0% thereafter on invested capital.',
      'Hurdle Rate & Carried Interest: 10% annual hurdle rate with 15% carried interest subject to full capital return to investors.',
      'Independent Statutory Auditor: Top-tier chartered accountancy firm conducts mandatory semi-annual NAV audits and annual financial verification.',
    ],
  },
];

import { db } from './firebase';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';

export interface AuthenticatedInvestorRecord {
  investorId: string;
  name: string;
  entityType: 'INDIVIDUAL_HNI' | 'FAMILY_OFFICE' | 'CORPORATE';
  accreditationStatus: 'VERIFIED_ACCREDITED';
  totalCommittedPaise: number;
  calledCapitalPaise: number;
  unitsAllocated: number;
  currentNavPerUnit: number;
  totalPortfolioValuePaise: number;
  distributionsPaidPaise: number;
  allocatedLandParcel: {
    surveyNumber: string;
    taluka: string;
    district: string;
    acreage: number;
    readyReckonerRatePerAcrePaise: number;
    readyReckonerTotalPaise: number;
    bozaMutationNumber: string;
    subRegistrarOffice: string;
  };
  capitalCalls: {
    callId: string;
    callDate: string;
    percentage: number;
    amountPaise: number;
    dueDate: string;
    status: 'PAID' | 'PENDING';
    utrNumber: string;
  }[];
  distributions: {
    distributionId: string;
    period: string;
    amountPaise: number;
    creditedDate: string;
    type: 'PROFIT_SHARE' | 'CROP_DIVIDEND';
    utrNumber: string;
  }[];
  documents?: {
    id: string;
    title: string;
    category: 'LEGAL_AGREEMENT' | 'OFFERING_MEMO' | 'COLLATERAL_TITLE' | 'TAX_REPORT' | 'PERFORMANCE';
    executedDate: string;
    status: 'EXECUTED' | 'REGISTERED' | 'VERIFIED' | 'PUBLISHED';
    sha256: string;
    sizeBytes: string;
    signatories: string[];
    summary: string;
  }[];
}

export async function fetchLiveAuthenticatedInvestor(
  uid: string,
  email?: string | null,
  phone?: string | null
): Promise<AuthenticatedInvestorRecord | null> {
  if (!uid) return null;
  try {
    const directSnap = await getDoc(doc(db, 'investors', uid));
    if (directSnap.exists()) {
      return directSnap.data() as AuthenticatedInvestorRecord;
    }

    const qByUid = query(collection(db, 'investors'), where('uid', '==', uid), limit(1));
    const snapUid = await getDocs(qByUid);
    if (!snapUid.empty) {
      return snapUid.docs[0].data() as AuthenticatedInvestorRecord;
    }

    if (email) {
      const qByEmail = query(
        collection(db, 'investors'),
        where('email', '==', email.toLowerCase()),
        limit(1)
      );
      const snapEmail = await getDocs(qByEmail);
      if (!snapEmail.empty) {
        return snapEmail.docs[0].data() as AuthenticatedInvestorRecord;
      }
    }

    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      if (cleanPhone.length === 10) {
        const qByPhone = query(
          collection(db, 'investors'),
          where('phone', '==', cleanPhone),
          limit(1)
        );
        const snapPhone = await getDocs(qByPhone);
        if (!snapPhone.empty) {
          return snapPhone.docs[0].data() as AuthenticatedInvestorRecord;
        }
      }
    }
  } catch (err) {
    console.warn('Investor record lookup skipped or unauthorized:', err);
  }
  return null;
}
