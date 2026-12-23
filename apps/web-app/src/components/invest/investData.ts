import { InvestorTier } from '@/lib/models';

export const INVEST_COLORS = {
  pine: '#1B5E20', // Primary brand accent, security badges
  forest: '#0E3813', // Hero backgrounds, dark headers
  sand: '#F8F6F2', // Clean base page background
  terracotta: '#B76A49', // Crop revenue indicators
  amber: '#D97706', // Tier badges, bonus callouts
  slate: '#1E293B', // High-contrast typography
};

export interface InvestmentTierInfo {
  tier: InvestorTier;
  name: string;
  minAmount: number;
  labelMarathi: string;
  collateralAcreage: number; // in acres
  collateralValue: number; // ready reckoner value (~4x)
  profitShareBonus: number; // e.g. 0.01 = +1%
  totalBaseReturnRate: number; // e.g. 0.08 = 8%
  effectiveAnnualReturn: number; // e.g. 17.6% to 20.6%
  projected5YrMultiple: number; // e.g. 2.1 to 2.3
  benefits: string[];
  recommended?: boolean;
}

export const INVESTMENT_TIERS: InvestmentTierInfo[] = [
  {
    tier: 'SILVER',
    name: 'Silver Investor',
    labelMarathi: 'चांदी सभासद',
    minAmount: 500000,
    collateralAcreage: 0.5,
    collateralValue: 1000000, // 0.5 Acre @ ₹20L/acre (2X Collateral Cover)
    profitShareBonus: 0.0,
    totalBaseReturnRate: 0.08,
    effectiveAnnualReturn: 0.176, // 8% profit + 6% land + 3.6% crop
    projected5YrMultiple: 2.0,
    benefits: [
      '५० एकर पूलमधून ०.५ एकर सुपीक शेतजमिनीवर २X कायदेशीर तारण (मूल्यांकन ₹१० लाख)',
      'गुंतवणूक पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत',
      'गाव नमुना ७/१२ च्या इतर अधिकार रकान्यात गुंतवणूकदाराच्या नावे अधिकृत बोजा नोंद',
      'दर तिमाही खात्यावर RTGS नफा परतावा',
      '३-पदरी सुरक्षा (शेतजमीन + प्लांट व मशिनरी + इन्व्हेंटरी हायपोथिकेशन)',
    ],
  },
  {
    tier: 'GOLD',
    name: 'Gold Investor',
    labelMarathi: 'सुवर्ण सभासद',
    minAmount: 1000000,
    collateralAcreage: 1.0,
    collateralValue: 2000000, // 1.0 Acre @ ₹20L/acre (2X Collateral Cover)
    profitShareBonus: 0.01,
    totalBaseReturnRate: 0.09,
    effectiveAnnualReturn: 0.186,
    projected5YrMultiple: 2.0,
    recommended: true,
    benefits: [
      '५० एकर पूलमधून १.० एकर सुपीक शेतजमिनीवर २X कायदेशीर तारण (मूल्यांकन ₹२० लाख)',
      'गुंतवणूक पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत',
      'गाव नमुना ७/१२ च्या इतर अधिकार रकान्यात गुंतवणूकदाराच्या नावे अधिकृत बोजा नोंद',
      '९% वार्षिक नफा परतावा (८% बेस + १% गोल्ड बोनस) दर तिमाहीला थेट बँकेत RTGS',
      '१ वर्ष दररोज १ लिटर मोफत शुद्ध गाईचे ताजे दूध घरपोच (सातारा शहर)',
      'जीडी ग्रामशक्ती वार्षिक कृषी पर्यटन महोत्सवासाठी विशेष व्हीआयपी पासेस',
    ],
  },
  {
    tier: 'PLATINUM',
    name: 'Platinum Investor',
    labelMarathi: 'प्लॅटिनम सभासद',
    minAmount: 2500000,
    collateralAcreage: 2.5,
    collateralValue: 5000000, // 2.5 Acres @ ₹20L/acre (2X Collateral Cover)
    profitShareBonus: 0.02,
    totalBaseReturnRate: 0.10,
    effectiveAnnualReturn: 0.196,
    projected5YrMultiple: 2.0,
    benefits: [
      '५० एकर पूलमधून २.५ एकर सुपीक शेतजमिनीवर २X कायदेशीर तारण (मूल्यांकन ₹५० लाख)',
      'गुंतवणूक पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत',
      'गाव नमुना ७/१२ च्या इतर अधिकार रकान्यात गुंतवणूकदाराच्या नावे अधिकृत बोजा नोंद',
      '१०% वार्षिक नफा परतावा (८% बेस + २% प्लॅटिनम बोनस) दर तिमाहीला थेट बँकेत RTGS',
      'कंपनीच्या संचालक मंडळ (Board of Directors) द्विवार्षिक बैठकीत विशेष निमंत्रित स्थान',
      '४० टन HTC बायोकोल प्रकल्पावर सन्माननीय संस्थापक फलकावर नाव (Golden Founder Plaque)',
      'जीडी कृषी पर्यटन केंद्रात वर्षाला ७ दिवस मोफत कौटुंबिक मुक्काम व शेती अनुभव',
    ],
  },
  {
    tier: 'DIAMOND',
    name: 'Diamond Partner',
    labelMarathi: 'डायमंड भागीदार',
    minAmount: 5000000,
    collateralAcreage: 5.0,
    collateralValue: 10000000, // 5.0 Acres @ ₹20L/acre (2X Collateral Cover)
    profitShareBonus: 0.03,
    totalBaseReturnRate: 0.11,
    effectiveAnnualReturn: 0.206,
    projected5YrMultiple: 2.0,
    benefits: [
      '५० एकर पूलमधून ५.० एकर सुपीक शेतजमिनीवर २X कायदेशीर तारण (मूल्यांकन ₹१ कोटी)',
      'गुंतवणूक पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत',
      'गाव नमुना ७/१२ च्या इतर अधिकार रकान्यात गुंतवणूकदाराच्या नावे अधिकृत बोजा नोंद',
      '११% वार्षिक नफा परतावा (८% बेस + ३% डायमंड बोनस) दर तिमाहीला थेट बँकेत RTGS',
      'सातारा जिल्ह्यासाठी एक्सक्लुझिव्ह रिटेल फ्रँचायझी सुरू करण्याचा पहिला अधिकार (First Right of Refusal)',
      'जीडी ग्रुपच्या धोरणात्मक सल्लागार समितीचे (Strategic Advisory Committee) कायमस्वरूपी सदस्यत्व',
      'विशेष समर्पित रिलेशनशिप मॅनेजर व थेट संस्थापक संपर्काची सुविधा',
    ],
  },
];

export function getTierForAmount(amount: number): InvestmentTierInfo {
  if (amount >= 5000000) return INVESTMENT_TIERS[3];
  if (amount >= 2500000) return INVESTMENT_TIERS[2];
  if (amount >= 1000000) return INVESTMENT_TIERS[1];
  return INVESTMENT_TIERS[0];
}

export interface ReturnProjection {
  principal: number;
  tierInfo: InvestmentTierInfo;
  annualProfitShare: number;
  quarterlyPayout: number;
  annualLandAppreciation: number;
  annualCropYieldReturn: number;
  totalAnnualYield: number;
  cagr: number;
  fiveYearMultiple: number;
  total5YearPayout: number;
  yearlyBreakdown: {
    year: number;
    cumulativeCashPaid: number;
    landCollateralValue: number;
    cumulativeTotalValue: number;
  }[];
}

export function calculateInvestmentProjection(principal: number): ReturnProjection {
  const tierInfo = getTierForAmount(principal);
  const profitRate = tierInfo.totalBaseReturnRate; // 8% to 11%
  const landRate = 0.06; // 6% p.a.
  const cropRate = 0.036; // 3.6% p.a.

  const annualProfitShare = principal * profitRate;
  const quarterlyPayout = Math.round(annualProfitShare / 4);
  const annualLandAppreciation = principal * landRate;
  const annualCropYieldReturn = principal * cropRate;
  const totalAnnualYield = annualProfitShare + annualLandAppreciation + annualCropYieldReturn;

  const fiveYearMultiple = tierInfo.projected5YrMultiple;
  const total5YearPayout = Math.round(principal * fiveYearMultiple);
  const cagr = 14.87;

  const initialCollateral = principal * 2; // 2X (200%) statutory land collateral cover
  const yearlyBreakdown = [];

  let cumulativeCash = 0;
  for (let yr = 1; yr <= 5; yr++) {
    cumulativeCash += annualProfitShare;
    const landValue = Math.round(initialCollateral * Math.pow(1 + landRate, yr));
    const cumulativeTotalValue = Math.round(principal + cumulativeCash + (annualCropYieldReturn * yr) + (landValue - initialCollateral) * 0.25);
    yearlyBreakdown.push({
      year: yr,
      cumulativeCashPaid: cumulativeCash,
      landCollateralValue: landValue,
      cumulativeTotalValue: yr === 5 ? total5YearPayout : cumulativeTotalValue,
    });
  }

  return {
    principal,
    tierInfo,
    annualProfitShare,
    quarterlyPayout,
    annualLandAppreciation,
    annualCropYieldReturn,
    totalAnnualYield,
    cagr,
    fiveYearMultiple,
    total5YearPayout,
    yearlyBreakdown,
  };
}

// 50-Acre Farming Model Metrics
export const LAND_MODEL_SPECS = {
  totalAcres: 50,
  valuationReadyReckoner: 100000000, // ₹10 Crores total pool valuation (@ ₹20 Lakhs / Acre)
  location: 'मु. पो. माजगाव, ता. पाटण व सातारा जिल्हा कृषी परिसर (५० एकर राखीव २X तारण पूल)',
  subRegistrarOffice: 'Sub-Registrar Office, Satara',
  taluka: 'Satara & Patan',
  soilType: 'सुपीक काळी कसदार शेतजमीन • बारमाही कालवा व विहीर पाणीपुरवठा',
  zones: [
    {
      id: 'napier',
      name: 'Super Napier Grass Farming',
      marathiName: 'सुपर नेपियर चारा लागवड (Pakchong-1)',
      acres: 25,
      crop: 'Super Napier Hybrid (Pakchong-1)',
      yieldAnnual: '3,000 Tons (120 Tons/Acre/Year)',
      internalCost: '₹1,200 / Ton',
      marketCost: '₹2,500 / Ton',
      annualFeedSavings: 3900000, // ₹39 Lakhs (1,300 x 3,000 tons)
      commercialSalesSurplus: 1500000, // ₹15 Lakhs (500 tons silage @ ₹3,000/ton)
      totalEconomicValue: 5400000, // ₹54 Lakhs / Year
      description: 'Provides continuous high-protein green fodder (16–18% protein) for 200 cows, boosting milk yield from 14L to 17L/day and slashing dairy feed costs by ₹39 Lakhs/year.',
      harvestCycle: 'Single planting lasts 5 years with harvesting every 45 days',
      plantingCost: '₹25,000 / Acre (One-time)',
      annualMaintenance: '₹35,000 / Acre / Year (Water + Labor + Fertilizer)',
      totalAnnualExpense: '₹8.75 Lakhs / Year across 25 acres',
      highlights: [
        '3,000 Tons annual green fodder production (120 tons/acre/year)',
        'Harvested every 45 days in perpetual cutting cycles for 5 continuous years',
        'Direct feed savings: ₹39 Lakhs/year (internal ₹1,200/ton vs market ₹2,500/ton)',
        'Surplus 500 tons fermented silage sold at ₹3,000/ton yielding ₹15 Lakhs/year',
        'Increases herd milk yield from 14 L to 17 L/cow/day due to high natural protein',
      ],
    },
    {
      id: 'bamboo',
      name: 'Industrial Bamboo (Bambusa Balcooa) — The Green Gold Mine',
      marathiName: 'औद्योगिक बांबू लागवड (बाल्कुआ) — ग्रीन गोल्ड माईन',
      acres: 15,
      crop: 'Bambusa Balcooa (High-Biomass Heavy Variety)',
      yieldAnnual: '375 Tons Raw Biomass (25 Tons/Acre/Year at Year 5)',
      saplingsCount: '6,000 Plants (400 plants/acre @ ₹120/plant = ₹7.2L one-time)',
      biocoalConversionRatio: 0.45, // 1 ton bamboo = 0.45 ton biocoal
      biocoalAnnualYieldTons: 168.75, // 375 tons x 0.45
      biocoalMarketPricePerTon: 9000,
      biocoalAnnualRevenue: 1518000, // ₹15.18 Lakhs from HTC Biocoal
      commercialTimberSales: 500000, // ₹5 Lakhs (100 tons surplus poles @ ₹5,000/ton)
      carbonCreditsRevenue: 216000, // ₹2.16 Lakhs (180 tons CO2 absorbed @ ₹1,200/ton)
      totalEconomicValue: 2234000, // ₹22.34 Lakhs / Year at Year 5
      landAppreciationBoost: '1.8x to 2.2x capital gain over 5 years',
      description: 'Dedicated heavy biomass plantation supplying captive raw material to the 40 TPD HTC Biocoal plant, generating high-calorific green coal (4,200+ kcal/kg), carbon credits, and zero expense for 25+ years after Year 3.',
      harvestCycle: 'Year 1-2 growth; Year 3: 30% harvest; Year 4-5: 100% annual harvest for 30 years',
      highlights: [
        '400 plants per acre (6,000 plants total plantation) @ ₹120/plant (₹7.2L one-time)',
        '375 tons biomass/year at Year 5 converted into 168.75 tons Biocoal (₹15.18 Lakhs/year)',
        'Surplus 100 tons timber poles sold for furniture and paper industry (₹5 Lakhs/year)',
        'Carbon Sink: Absorbs 180 tons CO2/year generating ₹2.16 Lakhs in verified carbon credits',
        'Next 25 years maintenance cost is near zero as bamboo shoots regenerate automatically',
        'Land appreciation multiplier: 1.8x to 2.2x land value surge with established bamboo',
      ],
    },
    {
      id: 'rotation',
      name: 'High-Rotation Crops (Sugarcane + Silage Maize + Paddy)',
      marathiName: 'ऊस + मका + भात हंगामी पीक फेरपालट (Crop Rotation)',
      acres: 10,
      crop: 'Sugarcane, Silage Maize (Pioneer), Paddy Rotation',
      yieldAnnual: '450 Tons Total Mixed Ration (TMR) Components & Biomass',
      croppingPattern: 'Seasonal 2 to 3 crops per year',
      internalCost: '₹1,500 / Ton',
      marketCost: '₹3,200 / Ton',
      annualFeedSavings: 1800000, // ₹18 Lakhs
      commercialSalesSurplus: 1200000, // ₹12 Lakhs
      totalEconomicValue: 3000000, // ₹30 Lakhs
      description: 'Multi-season grain, cane, and cereal rotation supplying food processing ingredients, cattle TMR starch, and agricultural waste residue for HTC biocoal conversion.',
      highlights: [
        '2 to 3 seasonal crop cycles per year utilizing organic vermicompost and bio-slurry',
        'Sugarcane bagasse and paddy straw directly routed to 40 TPD HTC Biocoal facility',
        'Produces high-energy fermented corn silage stored in hermetic bunker silos',
      ],
    },
  ],
};

/**
 * ─── 5-ACRE MASTER PLAN (6 INTERCONNECTED CIRCULAR PROJECTS) ───
 * 21,780 sq. meters fully integrated agro-industrial park
 * Total Capex: ₹25 Crores | Year 5 Projected Revenue: ₹79 Crores
 */
export interface MasterPlanProject {
  id: string;
  name: string;
  nameMarathi: string;
  areaAcre: number;
  sqMeters: number;
  capacity: string;
  capexInvestment: number; // in Crores
  year5Revenue: number; // in Crores
  profitMarginPercent: number;
  keyFeatures: string[];
  circularInput: string;
  circularOutput: string;
}

export const MASTER_PLAN_5_ACRES = {
  totalAcres: 5.0,
  totalSqMeters: 21780,
  totalCapexCrores: 25.0,
  year5RevenueCrores: 79.0,
  fundingStructure: {
    bankLoanCrores: 10.0, // 40%
    investorPoolCrores: 10.0, // 40% (20 investors x ₹50L or 40 x ₹25L)
    promoterAndSubsidiesCrores: 5.0, // 20% (PMEGP, NDDB, MSME, Carbon)
  },
  circularEquation: 'गाय ➔ शेण ➔ HTC ➔ Biocoal + खत ➔ खत ➔ Vertical Farm + शेत ➔ चारा + भाजी ➔ चारा ➔ गाय + भाजी ➔ Food Processing + Homestay Kitchen ➔ कचरा ➔ परत HTC ➔ Biocoal ➔ Dairy Plant ला Energy (Zero Waste)',
  timeline: [
    { period: '0–3 Months', milestone: 'Land acquisition, DPR approval, FSSAI & MPCB clearance, Bank term loan sanction' },
    { period: '3–9 Months', milestone: 'Dairy Plant commissioning, 200 Cow Shed construction, Cold Room activation' },
    { period: '9–15 Months', milestone: '40 TPD HTC Biocoal Plant installation & Food Processing unit setup' },
    { period: '15–18 Months', milestone: 'Homestay Cottages, Vertical Farm & Natural Forest Garden Grand Opening' },
  ],
  projects: [
    {
      id: 'dairy-plant',
      name: 'Automated Dairy Processing Plant',
      nameMarathi: 'प्रकल्प १: आधुनिक दूध प्रक्रिया प्रकल्प',
      areaAcre: 0.70,
      sqMeters: 3049,
      capacity: 'Initial 10,000 LPD ➔ Year 3: 25,000 LPD',
      capexInvestment: 4.5,
      year5Revenue: 38.0,
      profitMarginPercent: 20,
      keyFeatures: [
        'Automated Collection: 2 daily shifts from 40 villages with Ekomilk Analyzers (30-sec Fat/SNF)',
        'Processing: HTST Pasteurization (72°C for 15 sec), Homogenization, Cream Separation (500 to 2,000 L/hr)',
        'Automated Packing: 1L Pouches, glass bottles, curd cups, vacuum paneer with batch traceability QR',
        'Cold Storage: 4°C 2 Chamber Cold Room (20,000 L capacity) with IoT monitoring, Solar + Biogas backup',
      ],
      circularInput: 'Captive milk from 200 Cow Shed + FPC village farmer collection',
      circularOutput: 'Pasteurized 1L milk, ghee, paneer + effluent wash water for farm irrigation',
    },
    {
      id: 'htc-biocoal',
      name: 'Waste to HTC Biocoal Facility (40 TPD)',
      nameMarathi: 'प्रकल्प २: कचरा ते एचटीसी बायोकोल (४० टन/दिवस)',
      areaAcre: 0.80,
      sqMeters: 3485,
      capacity: '40 Tons/Day Wet Waste Feedstock ➔ 14 TPD High-Calorific Biocoal',
      capexInvestment: 8.0,
      year5Revenue: 19.0, // 18 Cr Biocoal/fertilizer + 1 Cr Carbon Credits
      profitMarginPercent: 30, // Highest margin project
      keyFeatures: [
        'Hydrothermal Carbonization (HTC): 180–220°C pressurized thermochemical conversion with zero smoke & zero burning',
        'Daily Input (40 TPD): 12T cow dung + 15T crop residues + 8T municipal wet waste + 5T food processing waste',
        'Daily Output: 14T Biocoal (@ ₹9,000/ton = ₹1.26L/day) + 2T Biochemicals (@ ₹40/L) + 8T Organic NPK 4-3-2 Fertilizer',
        'Carbon Credits: Avoids 9,000 tons CO2/year generating ₹1.08 Cr/year bonus revenue',
      ],
      circularInput: 'Cow dung from shed, bamboo from 15 acres, food waste from processing plant',
      circularOutput: 'Biocoal energy for dairy boiler + organic NPK fertilizer for fodder fields',
    },
    {
      id: 'cow-shed',
      name: '200 High-Yield Cow Dairy Farm',
      nameMarathi: 'प्रकल्प ३: २०० गाईंचा आधुनिक मुक्तसंचार गोठा',
      areaAcre: 1.20,
      sqMeters: 5227,
      capacity: '200 Cows (80 Gir A2 + 80 Dutch HF + 40 Sahiwal/Jersey)',
      capexInvestment: 3.5,
      year5Revenue: 4.5,
      profitMarginPercent: 28,
      keyFeatures: [
        'Average daily yield: 14L/cow/day = 2,800 LPD captive base load milk for dairy plant',
        'IoT Telemetry: RFID collar tracking individual cow lactation, estrus cycles, rumination & veterinary health',
        'Robotic scrapers, automated 4-unit milking parlor, misting fans maintaining 24°C in peak summer',
        'Zero Odour Design: Continuous slurry flushing directly into HTC feed hopper & biogas digester',
      ],
      circularInput: 'Super Napier grass & silage from 25-acre farm + vertical farm microgreens',
      circularOutput: '2,800 LPD captive milk to dairy plant + 12 tons wet manure to HTC',
    },
    {
      id: 'food-processing',
      name: 'Agro-Food Processing Plant',
      nameMarathi: 'प्रकल्प ४: अन्न प्रक्रिया व मूल्यवर्धन प्रकल्प',
      areaAcre: 0.60,
      sqMeters: 2614,
      capacity: '5 Tons/Day (Initial 2 TPD)',
      capexInvestment: 2.5,
      year5Revenue: 12.0,
      profitMarginPercent: 25,
      keyFeatures: [
        'Ready-to-Cook: Fresh washed, cut, and vacuum-sealed local vegetables for Satara retail & hotels',
        '12 traditional pickle varieties, stone-ground Satara turmeric, chili powders, fruit jams, and sauces',
        'Satara Special: High-grade strawberry pulp processing, IQF frozen green peas, and sweet corn',
        'Offtake Channels: GD Dairy outlets, Homestay open kitchen, local hotels, e-commerce & UAE exports',
      ],
      circularInput: 'Fruits, vegetables & sugarcane from 10-acre rotation crop farm',
      circularOutput: 'Packaged premium food products + peel/pulp organic waste to HTC plant',
    },
    {
      id: 'homestay',
      name: 'GD Eco-Homestay & Farm-to-Table Open Kitchen',
      nameMarathi: 'प्रकल्प ५: कृषी पर्यटन, होमस्टे व ओपन किचन',
      areaAcre: 0.70,
      sqMeters: 3049,
      capacity: '8 Heritage Cottages + 150-Cover Open Kitchen Restaurant',
      capexInvestment: 2.0,
      year5Revenue: 4.5,
      profitMarginPercent: 40,
      keyFeatures: [
        '8 Luxury Eco-Cottages: 2-guest cottages (₹3,500/night) & 4-guest family villas (₹5,500/night)',
        'Farm-to-Table Open Kitchen: Guests harvest fresh vegetables and cook alongside chefs (₹499/person)',
        'Agritourism Experiences: Morning cow milking, vertical farm tours, HTC clean coal demonstration, evening bonfires',
        'Projected Occupancy: 85% on weekends, 45% on weekdays (60% annual average occupancy)',
      ],
      circularInput: 'Fresh dairy, organic vegetables, and microgreens harvested on-site',
      circularOutput: 'High brand advocacy, lifelong retail dairy customers, kitchen compost to HTC',
    },
    {
      id: 'forest-vertical',
      name: 'Natural Forest Garden & High-Tech Vertical Farming',
      nameMarathi: 'प्रकल्प ६: नैसर्गिक वन उद्यान व व्हर्टिकल फार्मिंग',
      areaAcre: 1.00,
      sqMeters: 4356,
      capacity: '500 Native Fruit Trees + 150 kg/Day Hydroponic Greens + 120 kW Solar',
      capexInvestment: 1.5,
      year5Revenue: 1.1,
      profitMarginPercent: 35,
      keyFeatures: [
        'Natural Forest Garden (0.60 acre): 500 trees (Mango, Jamun, Custard Apple, Medicinal) acting as carbon sink',
        'Vertical Farm (0.40 acre): Hydroponic & aeroponic racks delivering 10x yield with 90% less water',
        'Rainwater Harvesting: 2 reservoir ponds holding 10 Lakh Litres supplying 60% of annual project water',
        '120 kW Rooftop & Ground Solar: Slashes facility electric grid bill by 70%, augmented by night biogas power',
      ],
      circularInput: 'Treated process water from HTC & bio-fertilizer effluent',
      circularOutput: '150 kg/day fresh salad greens, 10L L water security, 120 kW clean solar energy',
    },
  ],
};

// 3-Layer Collateral Protection Details (400% Backing)
export const COLLATERAL_LAYERS = [
  {
    layer: 'Layer A',
    title: 'Registered Land Mortgage (7/12 बोजा नोंद)',
    badge: '100% Primary Legal Charge (200% / 2X Cover)',
    color: '#1B5E20',
    institution: 'Sub-Registrar Office, Satara',
    description: 'First charge mortgage executed and registered under Maharashtra Stamp Act. Official Mutation Entry (फेरफार नोंद) made on Village Form 7/12 ledger naming the investor as legal encumbrance holder.',
    coverageMath: 'तारण मूल्यांकन: ₹२० लाख प्रति एकर • ५० एकर शेतजमीन = ₹१० कोटी अधिकृत तारण पूल. गुंतवणूकदाराच्या मुद्दलीच्या बरोबर २ पट (2X) कायदेशीर तारण नोंदणी. गुंतवणूक प्रक्रिया पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत (Registered Mortgage) व ७/१२ बोजा नोंद.',
    remedy: 'Non-remediable 90-day default remediation clause with pre-agreed arbitration under Satara District Court jurisdiction.',
    features: [
      '30-Year Title Search completed by Satara District Court Advocate',
      'Certified Non-Encumbrance Certificate (NEC) attached',
      'Physical demarcation & survey boundary pegs with GPS coordinates',
      'गुंतवणूक प्रक्रिया पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक नोंदणी व प्रमाणित ७/१२ उतारा',
      'महत्त्वाची नोंद: कराड-चिपळूण हायवेवरील निसराळे फाटा (५ एकर, ₹५ कोटी) ही आगामी व्हिलेज HTC प्रकल्पाची जागा असून तारण नाही; तारण केवळ ५० एकर शेतजमीन पूल आहे',
    ],
  },
  {
    layer: 'Layer B',
    title: 'Plant & Machinery Hypothecation',
    badge: 'Secondary Tangible Security',
    color: '#0E3813',
    institution: 'Ministry of Corporate Affairs (MCA ROC Charge)',
    description: 'Second pari-passu charge hypothecated over the ₹12 Crore state-of-the-art Dairy Processing Plant, Automated Milking Parlour, Cold Room, and 40 TPD HTC Biocoal facility.',
    coverageMath: '₹12 Crores Industrial Assets: Invoices, machine serial numbers, and equipment tags officially registered in agreement schedule.',
    remedy: 'Charge registered on ROC Index of Charges (Form CHG-1) enforceable under Indian Contract Act.',
    features: [
      'Serialized asset tags on all Alfa Laval and GEA pasteurizers',
      'HTC Reactor vessel and high-pressure steam boilers hypothecated',
      'Comprehensive all-risk industrial insurance policy with investor endorsement',
    ],
  },
  {
    layer: 'Layer C',
    title: 'Finished Inventory & Standing Crop Lien',
    badge: 'Floating Working Capital Charge',
    color: '#B76A49',
    institution: 'Commercial Escrow & Warehouse Receipts',
    description: 'Floating lien on cold-stored pasteurized milk pouches, ghee, paneer reserves, cured HTC biocoal briquettes, and 50 acres of standing crop harvest (Super Napier + Bamboo).',
    coverageMath: 'Stock Statement published monthly on Investor Dashboard: Milk, Biocoal, Silage, and Organic Fertilizer inventory.',
    remedy: 'Quarterly liquidation rights over unencumbered inventory if profit distributions are delayed beyond 45 days.',
    features: [
      'Real-time IoT cold chain temperature logs and stock ledger',
      'Offtake supply agreements with Western Maharashtra sugar mills for biocoal',
      'Immediate cash realization via daily retail milk sales in Satara',
    ],
  },
];

/**
 * ─── 12 LEGAL DOCUMENTS CHECKLIST (FOR ADVOCATE & SUB-REGISTRAR) ───
 */
export interface LegalChecklistItem {
  id: number;
  docName: string;
  docNameMarathi: string;
  purpose: string;
  registrationAuthority: string;
  stampDuty: string;
  category: 'CORE_AGREEMENT' | 'LAND_TITLE' | 'STATUTORY_NOC';
}

export const LEGAL_CHECKLIST_12_DOCS: LegalChecklistItem[] = [
  {
    id: 1,
    docName: 'Land Investment Agreement',
    docNameMarathi: 'त्रिपक्षीय जमीन गुंतवणूक करार',
    purpose: 'Investor + GD Gramshakti FPC + Land Owner tripartite pact specifying capital, land parcel, crop sharing, and returns.',
    registrationAuthority: 'Notary Public, Satara',
    stampDuty: 'Stamp Paper ₹500 + Notary Stamp',
    category: 'CORE_AGREEMENT',
  },
  {
    id: 2,
    docName: 'Registered Mortgage Deed (Collateral)',
    docNameMarathi: 'नोंदणीकृत गहाणखत (7/12 बोजा नोंद)',
    purpose: 'Mortgage of agricultural land in favor of investor with official Boza entry on 7/12 extract.',
    registrationAuthority: 'Sub-Registrar Office, Satara',
    stampDuty: 'Maharashtra Stamp Act Art. 40(b) + Registration Fee',
    category: 'CORE_AGREEMENT',
  },
  {
    id: 3,
    docName: 'Registered Agricultural Lease Deed',
    docNameMarathi: 'नोंदणीकृत शेतजमीन भाडेकरार',
    purpose: 'Long-term 5-Year + 5-Year lease deed securing continuous 50-acre operational possession for GD Dairy.',
    registrationAuthority: 'Sub-Registrar Office, Satara',
    stampDuty: 'Sub-Registrar Lease Stamp Schedule',
    category: 'CORE_AGREEMENT',
  },
  {
    id: 4,
    docName: 'Crop Sharing Agreement',
    docNameMarathi: 'पीक वाटप व चारा पुरवठा करार',
    purpose: 'Super Napier & Bamboo production sharing: 70% GD Dairy offtake, 30% Land Owner / Investor dividend allocation.',
    registrationAuthority: 'Notary Public, Satara',
    stampDuty: 'Stamp Paper ₹500',
    category: 'CORE_AGREEMENT',
  },
  {
    id: 5,
    docName: 'Master Investment Agreement (Updated)',
    docNameMarathi: 'मुख्य गुंतवणूक करार (जमीन कलमासह)',
    purpose: 'Comprehensive investment terms incorporating land backing, quarterly RTGS profit shares, and 5-year lock-in.',
    registrationAuthority: 'Corporate Office / ROC Copy',
    stampDuty: 'Stamp Paper ₹500',
    category: 'CORE_AGREEMENT',
  },
  {
    id: 6,
    docName: 'Memorandum of Understanding (MOU)',
    docNameMarathi: 'सामंजस्य करार (MOU - Collateral Backed)',
    purpose: 'Executive MOU executed at initial capital remittance setting milestone dates and registration timeline.',
    registrationAuthority: 'GD Gramshakti FPC Board',
    stampDuty: 'Stamp Paper ₹500',
    category: 'CORE_AGREEMENT',
  },
  {
    id: 7,
    docName: 'Land-Backed Share / Investment Certificate',
    docNameMarathi: 'जमीन-तारण गुंतवणूक प्रमाणपत्र',
    purpose: 'Official certificate stamped with GD Seal, Survey Number, Allocated Acreage, and QR verification link.',
    registrationAuthority: 'GD Dairy Official Registrar & www.gddairy.in/verify',
    stampDuty: 'Company Seal & Directors Signature',
    category: 'STATUTORY_NOC',
  },
  {
    id: 8,
    docName: '7/12 + 8A + Ferfar Extract (30-Yr Search)',
    docNameMarathi: '७/१२, ८अ व फेरफार नोंद (३० वर्षांचा सर्च रिपोर्ट)',
    purpose: 'Certified title search proving clear, unencumbered ownership of land free from prior debts.',
    registrationAuthority: 'Talathi Office / Revenue Department, Satara',
    stampDuty: 'Certified Revenue Extract (Digital e-Hakk)',
    category: 'LAND_TITLE',
  },
  {
    id: 9,
    docName: 'Bank Non-Encumbrance NOC',
    docNameMarathi: 'बँक बिनकर्जी दाखला व ना-हरकत प्रमाणपत्र (NOC)',
    purpose: 'Certified confirmation that land parcel carries zero existing bank hypothecation or primary mortgage.',
    registrationAuthority: 'Lead District Bank, Satara',
    stampDuty: 'Bank Letterhead Stamp',
    category: 'STATUTORY_NOC',
  },
  {
    id: 10,
    docName: 'Crop & Property Insurance Policy',
    docNameMarathi: 'पीक विमा (PMFBY) + बांबू व मालमत्ता विमा',
    purpose: 'Insures Super Napier, Bamboo, and dairy shed against drought, fire, flood, and natural perils.',
    registrationAuthority: 'National Insurance / PMFBY Portal',
    stampDuty: 'Standard Policy Premium Receipt',
    category: 'STATUTORY_NOC',
  },
  {
    id: 11,
    docName: 'Limited Power of Attorney (Non-Alienation)',
    docNameMarathi: 'मर्यादित कुलमुखत्यारपत्र (शेती व्यवस्थापनासाठी)',
    purpose: 'Grants GD Dairy exclusive authority for agronomy, HTC feedstock processing; explicitly bars land sale.',
    registrationAuthority: 'Sub-Registrar Office, Satara',
    stampDuty: 'PoA Stamp Duty Schedule',
    category: 'LAND_TITLE',
  },
  {
    id: 12,
    docName: 'Risk Disclosure & PMLA KYC Portfolio',
    docNameMarathi: 'जोखीम प्रकटीकरण व आधार-PAN KYC संचिका',
    purpose: 'Aadhaar, PAN, Bank verification, Nominee designation, and voluntary acknowledgment of project guidelines.',
    registrationAuthority: 'GD Legal Compliance & PMLA Registry',
    stampDuty: 'Self-Attested KYC + OTP Verification',
    category: 'STATUTORY_NOC',
  },
];

/**
 * ─── PROTECTIVE CLAUSES FOR GD GRAMSHAKTI FPC ───
 */
export const GD_PROTECTIVE_CLAUSES = [
  {
    clause: '1. Non-Sale of Land by Investor',
    marathi: '१. इन्व्हेस्टर जमीन परस्पर विकू शकत नाही',
    description: 'Investor is a secured mortgagee only. Land cannot be alienated, sold, or transferred unless GD Dairy fails to honor exit obligations after a mandatory 90-day cure notice and formal Satara arbitration.',
  },
  {
    clause: '2. Operational Non-Interference',
    marathi: '२. शेती व दैनंदिन व्यवस्थापनात अहस्तक्षेप',
    description: 'GD Dairy holds sole, uninhibited authority over agricultural operations, dairy herd care, harvesting schedules, and HTC plant management. Investor receives reports but cannot dictate farm protocols.',
  },
  {
    clause: '3. Strictly Agricultural Zoning',
    marathi: '३. जमीन केवळ शेतीसाठीच (NA / बांधकाम मनाई)',
    description: 'Land parcel must remain exclusively agricultural under Maharashtra Land Revenue Code for Super Napier, Bamboo, and cattle fodder cultivation.',
  },
  {
    clause: '4. 10% Premature Exit Penalty',
    marathi: '४. ५ वर्षांआधी बाहेर पडल्यास १०% पेनल्टी',
    description: 'The 5-year lock-in enables capital deployment into long-gestation machinery and bamboo plantations. Pre-mature liquidity requests incur a 10% administrative deduction.',
  },
  {
    clause: '5. Net Profit Calculation Basis',
    marathi: '५. नफा वाटप केवळ निव्वळ (Net) नफ्यावर',
    description: 'Quarterly profit dividends are remitted solely from audited Net Profits after operating costs, farmer milk payments, employee salaries, and statutory taxes.',
  },
  {
    clause: '6. Farmer-First Payout Priority',
    marathi: '६. शेतकरी पेमेंटला प्रथम प्राधान्य',
    description: 'Local farmer milk procurement payments take absolute statutory precedence. Protecting farmers ensures supply continuity, sustaining overall enterprise profitability.',
  },
];

/**
 * ─── EXACT 5-YEAR 3-LAYER RETURN TABLE (₹5 LAKH PRINCIPAL) ───
 */
export const FIVE_YEAR_RETURN_TABLE_5L = [
  {
    year: 'Year 1',
    profitShare: 38000,
    landValueShare: 30000,
    cropIncomeShare: 18000,
    totalYearlyValue: 586000,
    note: 'First year Napier establishment + 40 TPD HTC commissioning',
  },
  {
    year: 'Year 2',
    profitShare: 44000,
    landValueShare: 32000,
    cropIncomeShare: 22000,
    totalYearlyValue: 684000,
    note: 'Dairy processing scaling to 15k LPD + biocoal offtake stability',
  },
  {
    year: 'Year 3',
    profitShare: 52000,
    landValueShare: 38000,
    cropIncomeShare: 28000,
    totalYearlyValue: 802000,
    note: 'Bamboo 30% first harvest + Silage surplus sales active',
  },
  {
    year: 'Year 4',
    profitShare: 60000,
    landValueShare: 42000,
    cropIncomeShare: 32000,
    totalYearlyValue: 936000,
    note: 'Bamboo 100% full harvest + Homestay agritourism at 60% occupancy',
  },
  {
    year: 'Year 5',
    profitShare: 168000, // ₹68,000 Annual + ₹1,00,000 Exit Loyalty Bonus
    landValueShare: 48000,
    cropIncomeShare: 36000,
    totalYearlyValue: 1052000,
    note: 'मुदत परतावा: ₹5 Lakhs Principal ➔ ₹10,52,000 Total Value',
  },
];

// Legal Documents Vault
export interface LegalDocumentItem {
  id: string;
  title: string;
  titleMarathi: string;
  category: 'AGREEMENT' | 'MORTGAGE' | 'LAND_REVENUE' | 'RESOLUTION' | 'DISCLOSURE';
  pages: number;
  fileSize: string;
  summary: string;
  clauses: string[];
}

export const LEGAL_DOCUMENTS: LegalDocumentItem[] = [
  {
    id: 'tripartite-agreement',
    title: 'Tripartite Land Investment Agreement Draft',
    titleMarathi: 'त्रिपक्षीय जमीन गुंतवणूक करार मसुदा',
    category: 'AGREEMENT',
    pages: 14,
    fileSize: '1.4 MB',
    summary: 'Binding legal contract between GD Gramshakti FPC Ltd., GD Dairy, and the Investor defining principal protection, 14.87% CAGR target, quarterly profit payouts, and 5-year exit procedures.',
    clauses: [
      'Clause 4.1: Quarterly profit remittance via automated RTGS on the 10th of every quarter month',
      'Clause 7.2: 200% (2X) collateral mortgage security allocation in Sub-Registrar Office, Satara',
      'Clause 11.4: 5-year lock-in period with early exit provision subject to 10% administrative liquidity fee',
      'Clause 16.1: Arbitration under the Arbitration and Conciliation Act, 1996 in Satara jurisdiction',
    ],
  },
  {
    id: 'mortgage-deed-satara',
    title: 'Sub-Registrar Registered Mortgage Deed Template',
    titleMarathi: 'दुय्यम निबंधक कार्यालय नोंदणीकृत गहाणखत नमुना (सातारा)',
    category: 'MORTGAGE',
    pages: 18,
    fileSize: '1.8 MB',
    summary: 'Official deed of simple mortgage drafted under Maharashtra Stamp Act Article 40(b) for execution before the Sub-Registrar, Satara, granting legal charge on agricultural survey parcels.',
    clauses: [
      'Clause 2.1: Legal conveyance of charge without transfer of physical possession (Simple Mortgage)',
      'Clause 5.3: Covenant of title and 30-year non-encumbrance warranty by GD Gramshakti FPC',
      'Clause 8.1: Power of sale through court upon 90-day uncured default of quarterly profit returns',
      'Clause 12.2: Mandatory registration duty and mutation order generation within 21 business days',
    ],
  },
  {
    id: 'sample-712-boza',
    title: 'Sample 7/12 Extract with Lien Mutation (बोजा नोंद)',
    titleMarathi: 'नमुना ७/१२ उतारा - बोजा व फेरफार नोंदीसह',
    category: 'LAND_REVENUE',
    pages: 4,
    fileSize: '820 KB',
    summary: 'Authentic certified Village Form VII/XII ledger sample from Talathi Office, Khed, Satara demonstrating how the investor’s full legal name and mortgage lien are permanently entered in Gaon Namuna 7/12.',
    clauses: [
      'Gat No. 42/1: Total Area 20 Hectares (50 Acres), Khed, Taluka Satara',
      'Kabjedar Column: GD Gramshakti Farmer Producer Company Ltd.',
      'Itar Adhikar (Other Rights) Column: Mortgage Boza registered in favor of Investor for secured principal',
      'Ferfar Entry (Mutation No.): Official Talathi stamp and digital e-Hakk certification',
    ],
  },
  {
    id: 'board-resolution',
    title: 'FPC Board Resolution for Investment Acceptance',
    titleMarathi: 'कंपनी संचालक मंडळ ठराव - गुंतवणूक स्वीकृती व गहाणखत मंजुरी',
    category: 'RESOLUTION',
    pages: 6,
    fileSize: '650 KB',
    summary: 'Certified extract of the unanimous resolution passed by the Board of Directors of GD Gramshakti Farmer Producer Company Limited authorizing execution of land mortgages for investor capital.',
    clauses: [
      'Section 180(1)(a) Compliance: Corporate authority to hypothecate and mortgage agricultural assets',
      'Authorization of Managing Director to execute Sub-Registrar deeds and affix common seal',
      'Creation of dedicated Escrow Account for quarterly investor dividend and profit share payouts',
    ],
  },
  {
    id: 'risk-disclosure',
    title: 'Non-Interference & Risk Disclosure Document',
    titleMarathi: 'अहस्तक्षेप व जोखीम प्रकटीकरण दस्तऐवज',
    category: 'DISCLOSURE',
    pages: 8,
    fileSize: '780 KB',
    summary: 'Standard regulatory investor disclosure establishing that mortgagee status grants secured debt priority without day-to-day farm management liability or interference in operational agronomy.',
    clauses: [
      'Section 3.2: GD Dairy retains sole operational authority over dairy herd, cropping cycles, and biocoal plant',
      'Section 5.1: Agricultural production risks (drought, rainfall variations) covered by comprehensive crop insurance',
      'Section 8.4: Statutory compliance under Companies Act 2013 and Ministry of Corporate Affairs norms',
    ],
  },
];

// FPC Bank Account Details for RTGS / NEFT
export const FPC_BANK_ACCOUNT = {
  accountName: 'GD GRAMSHAKTI FARMER PRODUCER COMPANY LIMITED',
  bankName: 'Bank of Maharashtra',
  accountNumber: '60412894512',
  ifscCode: 'MAHB0000142',
  accountType: 'Current Account',
  branch: 'Satara Main Branch (Code 0142)',
  upiId: 'gdgramshakti@mahb',
  helpline: 'admin@gddairy.in',
  secondaryHelpline: 'admin@gddairy.in',
  officeAddress: '४,००० चौ. फूट (लेव्हल १ व २), अमृतधरा अपार्टमेंट, पोवई नाका, सातारा — ४१५००१',
};
