/**
 * GD GRAMSHAKTI FPC Data & Constants
 * Satara, Maharashtra
 */

export const SATARA_TALUKAS = [
  'Satara (सातारा)',
  'Karad (कराड)',
  'Wai (वाई)',
  'Koregaon (कोरेगाव)',
  'Phaltan (फलटण)',
  'Patan (पाटण)',
  'Mahabaleshwar (महाबळेश्वर)',
  'Jawali (जावळी)',
  'Khatav (खटाव)',
  'Man (माण)',
  'Khandala (खंडाळा)',
];

export const PROPOSED_MEMBERSHIP_FEE = 1000;

export interface FpcBenefit {
  id: string;
  icon: string;
  titleMr: string;
  titleEn: string;
  descMr: string;
  descEn: string;
  status: 'AVAILABLE' | 'COMING_SOON' | 'TEMPORARILY_UNAVAILABLE';
}

export const CORE_MEMBERSHIP_BENEFITS: FpcBenefit[] = [
  {
    id: 'milk-procurement',
    icon: '🥛',
    titleMr: 'नियमित व खात्रीशीर दूध संकलन',
    titleEn: 'Reliable Milk Procurement',
    descMr: 'जीडी ग्रामशक्तीच्या संकलन नेटवर्कशी थेट जोडणी, खात्रीशीर दर आणि निश्चित संकलन वेळ.',
    descEn: 'Direct access to GD Gramshakti milk collection network with assured procurement standards.',
    status: 'AVAILABLE',
  },
  {
    id: 'transparent-pricing',
    icon: '⚖️',
    titleMr: 'पारदर्शक फॅट व एसएनएफ आधारित दर',
    titleEn: 'Transparent Milk Pricing',
    descMr: 'अत्याधुनिक ॲनालायझरद्वारे दुधाची फॅट व एसएनएफ अचूक तपासणी आणि प्रमाणित दरपत्रकानुसार थेट भाव.',
    descEn: 'Accurate FAT & SNF testing via digital analysers with approved rate-chart transparent pricing.',
    status: 'AVAILABLE',
  },
  {
    id: 'regular-payments',
    icon: '💳',
    titleMr: 'दर १० दिवसांनी थेट बँक खात्यात पेमेंट',
    titleEn: 'Regular 10-Day Payments',
    descMr: '१ ते १०, ११ ते २० आणि २१ ते महिनाअखेर अशा १० दिवसांच्या सायकलमध्ये २ कामाच्या दिवसांत थेट बँक खात्यात जमा.',
    descEn: 'Structured 10-day payment cycles (1-10, 11-20, 21-month end) credited within 2 working days.',
    status: 'AVAILABLE',
  },
  {
    id: 'digital-receipts',
    icon: '📱',
    titleMr: 'डिजिटल संकलन पावती व एसएमएस',
    titleEn: 'Digital Collection Receipts',
    descMr: 'प्रत्येक वेळच्या संकलनाची लिटर, फॅट, एसएनएफ आणि रकमेची माहिती मोबाईलवर तात्काळ उपलब्ध.',
    descEn: 'Instant digital slip and SMS with litres, FAT, SNF, and rate for morning/evening shifts.',
    status: 'AVAILABLE',
  },
  {
    id: 'cattle-feed',
    icon: '🌾',
    titleMr: 'सवलतीच्या दरात सकस पशुखाद्य व सायलेज',
    titleEn: 'Affordable Cattle Feed & Silage',
    descMr: 'उच्च प्रथिनयुक्त पशुखाद्य, नेपियर गवत आणि सायलेज सभासद शेतकऱ्यांना सवलतीच्या दरात उपलब्ध.',
    descEn: 'High-protein balanced cattle feed, Napier grass, and silage at subsidized member prices.',
    status: 'AVAILABLE',
  },
  {
    id: 'rewards-coins',
    icon: '🪙',
    titleMr: 'शेतकरी कॉइन्स व दिवाळी बोनस',
    titleEn: 'Farmer Rewards & Diwali Bonus',
    descMr: 'सतत दर्जेदार दूध पुरवठ्यावर जीडी फार्मर कॉइन्स आणि दरवर्षी दिवाळीला विशेष रोख लाभांश/प्रोत्साहन.',
    descEn: 'Earn GD Farmer Coins per litre and annual Diwali bonus on consistent high-quality supply.',
    status: 'AVAILABLE',
  },
  {
    id: 'membership-rights',
    icon: '🏛️',
    titleMr: 'कंपनी कायदानुसार सभासदत्वाचे हक्क',
    titleEn: 'Farmer Membership & Shareholder Rights',
    descMr: 'कंपनी कायदा २०१३ नुसार शेतकरी उत्पादक कंपनीचे अधिकृत समभाग व वार्षिक सर्वसाधारण सभेतील अधिकार.',
    descEn: 'Statutory member and shareholder rights under Companies Act and Articles of Association.',
    status: 'AVAILABLE',
  },
  {
    id: 'farmer-dashboard',
    icon: '📊',
    titleMr: 'डिजिटल शेतकरी डॅशबोर्ड',
    titleEn: 'Digital Farmer ERP Dashboard',
    descMr: 'मोबाईलवर संपूर्ण दूध संकलन नोंद, शिल्लक रक्कम, बँक ट्रान्झॅक्शन आणि मासिक हिशोब एका क्लिकवर.',
    descEn: 'Complete mobile ledger with daily dispatch logs, pending dues, bank settlements, and statements.',
    status: 'AVAILABLE',
  },
];

export const UPCOMING_AGRICULTURAL_BENEFITS: FpcBenefit[] = [
  {
    id: 'vet-assistance',
    icon: '🩺',
    titleMr: 'पशुवैद्यकीय सेवा व मार्गदर्शन',
    titleEn: 'Veterinary Assistance & Healthcare',
    descMr: 'तज्ज्ञ डॉक्टरांकडून जनावरांची तपासणी, लसीकरण आणि रोगप्रतिबंधक मार्गदर्शन.',
    descEn: 'On-demand veterinary care, vaccination camps, and herd health advisory.',
    status: 'COMING_SOON',
  },
  {
    id: 'biogas-procurement',
    icon: '⚡',
    titleMr: 'बायोगॅससाठी शेण खरेदी व सेंद्रिय खत',
    titleEn: 'Cow Dung Procurement for Biogas',
    descMr: 'जीडी बायोगॅस प्रकल्पासाठी शेण खरेदी करून शेतकऱ्यांना अतिरिक्त उत्पन्न व स्लरी खत पुरवठा.',
    descEn: 'Monetize farm waste through cow dung procurement for GD Biogas & enriched organic slurry return.',
    status: 'AVAILABLE',
  },
  {
    id: 'farm-implements',
    icon: '🚜',
    titleMr: 'शेती अवजारे व यंत्रसामग्री बँक',
    titleEn: 'Agricultural Equipment Sharing',
    descMr: 'आधुनिक शेती यंत्रे व ट्रॅक्टर अवजारे सभासदांसाठी वाजवी भाडेतत्त्वावर.',
    descEn: 'Custom hiring centre for modern farm machinery and dairy mechanization tools.',
    status: 'COMING_SOON',
  },
  {
    id: 'gov-schemes',
    icon: '📋',
    titleMr: 'शासकीय योजना व अनुदान साहाय्य',
    titleEn: 'Government Scheme Assistance',
    descMr: 'नाबार्ड, आत्मा, राष्ट्रीय गोकुळ मिशन व शेतकरी योजनांसाठी मार्गदर्शन व अर्ज मदत.',
    descEn: 'Guidance and application facilitation for NABARD, dairy development subsidies & grants.',
    status: 'COMING_SOON',
  },
  {
    id: 'livestock-insurance',
    icon: '🛡️',
    titleMr: 'जनावरांचा विमा मार्गदर्शन',
    titleEn: 'Livestock Insurance Guidance',
    descMr: 'कमी हप्त्यात जनावरांचा विमा काढणे आणि क्लेम प्रक्रियेत सहकार्य.',
    descEn: 'Subsidized cattle insurance coverage and hassle-free claim settlement support.',
    status: 'COMING_SOON',
  },
  {
    id: 'farmer-training',
    icon: '🎓',
    titleMr: 'आधुनिक दुग्धव्यवसाय प्रशिक्षण',
    titleEn: 'Modern Dairy Farming Workshops',
    descMr: 'मुक्तसंचार गोठा, उच्च दुग्धोत्पादन आणि जातिवंत पशुसंवर्धनावर मोफत मार्गदर्शन शिबिरे.',
    descEn: 'Hands-on training on loose housing, breed improvement, and balanced nutrition.',
    status: 'AVAILABLE',
  },
];

export interface FpcTermsClause {
  number: string;
  titleMr: string;
  titleEn: string;
  contentMr: string[];
  contentEn: string[];
}

export const FPC_TERMS_CLAUSES: FpcTermsClause[] = [
  {
    number: '6.1',
    titleMr: 'पात्रता आणि सभासदत्व (Eligibility & Membership)',
    titleEn: 'Eligibility & Membership',
    contentMr: [
      'अर्जदार हा सक्रिय शेतकरी, दुग्ध उत्पादक किंवा कृषी उत्पादक असावा.',
      'केवळ अर्ज दाखल केल्याने सभासदत्व निश्चित होत नाही. कागदपत्रे व क्षेत्रीय पडताळणीनंतरच संचालक मंडळाच्या मान्यतेने सभासदत्व मंजूर होईल.',
      'शेतजमीन नसलेले परंतु प्रत्यक्ष दुग्ध व्यवसाय करणारे पशुपालक शेतकरी सभासदत्वासाठी पात्र ठरतील.',
    ],
    contentEn: [
      'Applicants must be active agricultural producers, dairy farmers, or livestock rearers.',
      'Submission of application does not automatically confer membership. Final approval is subject to document and field verification by the Board.',
      'Dairy farmers without agricultural land ownership remain eligible subject to livestock ownership verification.',
    ],
  },
  {
    number: '6.2',
    titleMr: 'प्रस्तावित सभासदत्व रक्कम (Membership Amount)',
    titleEn: 'Membership Amount',
    contentMr: [
      'प्रस्तावित वार्षिक सभासदत्व रक्कम ₹१,००० (एक हजार रुपये) राहील.',
      'सदर रक्कम कंपनीच्या नियमावलीनुसार (AOA) समभाग भांडवल (Share Capital) किंवा अधिकृत सभासद वर्गणी म्हणून जमा केली जाईल.',
      'नोंदणीच्या पहिल्या टप्प्यात कोणतीही रक्कम घेतली जाणार नाही; अधिकृत मंजुरीनंतरच बँक खात्यात किंवा अधिकृत चॅनेलद्वारे भरणा केला जाईल.',
    ],
    contentEn: [
      'Proposed annual membership amount is ₹1,000 (One Thousand Rupees).',
      'The legal treatment follows the Articles of Association (AOA) as approved share capital or membership fee.',
      'No payment is collected during initial Phase 1 registration; fee is payable only after formal application approval via authorized channels.',
    ],
  },
  {
    number: '6.3',
    titleMr: 'दूध संकलन व पुरवठा अटी (Milk Supply Guidelines)',
    titleEn: 'Milk Supply Guidelines',
    contentMr: [
      'सभासदाने मंजूर संकलन वेळेत आणि ठरवून दिलेल्या संकलन केंद्रावर दूध जमा करणे बंधनकारक आहे.',
      'संकलन हे वाहतूक मार्ग आणि कंपनीच्या प्रक्रिया क्षमतेवर अवलंबून राहील.',
      'सभासद झाल्यामुळे अमर्याद दूध खरेदीची कोणतीही हमी कंपनी देत नाही; मंजूर कोट्यानुसार खरेदी होईल.',
    ],
    contentEn: [
      'Members must deliver milk according to approved collection schedules, routes, and collection centres.',
      'Procurement is subject to operational route coverage and daily chilling/processing capacity.',
      'Membership does not guarantee unlimited milk procurement beyond approved daily supply quantities.',
    ],
  },
  {
    number: '6.4',
    titleMr: 'दूध गुणवत्ता निकष (Milk Quality Standards)',
    titleEn: 'Milk Quality Standards',
    contentMr: [
      'दूध पूर्णपणे नैसर्गिक, स्वच्छ व भेसळमुक्त असावे.',
      'पाणी, युरिया, स्टार्च, डिटर्जंट किंवा इतर रसायनांची भेसळ आढळल्यास संकलन तात्काळ नाकारले जाईल.',
      'जनावरांच्या औषधोपचाराचा विथड्रॉल काळ (Withdrawal Period) पाळणे बंधनकारक राहील.',
    ],
    contentEn: [
      'Milk must be hygienically drawn, naturally clean, and 100% free from adulteration.',
      'Milk containing added water, urea, chemicals, or detergent will be rejected immediately with recorded reason.',
      'Veterinary medicine withdrawal periods must be strictly observed before supplying milk.',
    ],
  },
  {
    number: '6.5',
    titleMr: 'दूध दर आकारणी (Milk Pricing Formula)',
    titleEn: 'Milk Pricing Formula',
    contentMr: [
      'दुधाचे दर फॅट (FAT), एसएनएफ (SNF), प्रमाणित लिटर आणि संचालक मंडळाने मंजूर केलेल्या दरपत्रकानुसार (Rate Chart) ठरतील.',
      'दरपत्रकातील कोणताही बदल लागू होण्यापूर्वी सभासदांना संकलन केंद्रावर व एसएमएसद्वारे पूर्वसूचना दिली जाईल.',
    ],
    contentEn: [
      'Milk rates are calculated objectively from FAT %, SNF %, accepted volume, and the official board-approved rate chart.',
      'Any rate chart revisions will be notified in advance at collection centres and via SMS.',
    ],
  },
  {
    number: '6.6',
    titleMr: 'पेमेंट व हिशोब सायकल (Payment Settlements)',
    titleEn: 'Payment Settlements',
    contentMr: [
      'दुधाचे पेमेंट दर १० दिवसांच्या सायकलमध्ये केले जाईल: १ ते १० तारीख, ११ ते २० तारीख आणि २१ ते महिनाअखेर.',
      'सायकल संपल्यानंतर २ कामाच्या दिवसांत सभासदाच्या थेट बँक खात्यात आरटीजीएस/एनईएफटी/युपीआय द्वारे रक्कम जमा होईल.',
    ],
    contentEn: [
      'Milk payouts strictly follow 10-day settlement cycles: 1st-10th, 11th-20th, 21st-month end.',
      'Payments are credited directly to member bank accounts within 2 working days after each cycle closes.',
    ],
  },
  {
    number: '6.7',
    titleMr: 'सभासद लाभ व सवलती (Member Benefits & Incentives)',
    titleEn: 'Member Benefits & Incentives',
    contentMr: [
      'पशुखाद्य, सायलेज, औषधे व अवजारांवरील सवलती उपलब्धतेनुसार दिल्या जातील.',
      'कंपनी भांडवलावर कोणताही निश्चित परतावा किंवा हमी लाभांश देत नाही; लाभ कंपनीच्या आर्थिक कामगिरीनुसार ठरतील.',
    ],
    contentEn: [
      'Discounts on cattle feed, silage, and implements are subject to stock availability and active supply standing.',
      'No fixed financial return or guaranteed dividend is promised on share capital; surplus distribution follows statutory rules.',
    ],
  },
  {
    number: '6.8',
    titleMr: 'रिवॉर्ड्स व दिवाळी लाभांश (Rewards & Diwali Bonus)',
    titleEn: 'Rewards & Diwali Bonus',
    contentMr: [
      'सतत दर्जेदार पुरवठा करणाऱ्या सभासदांना जीडी फार्मर कॉइन्स व वार्षिक दिवाळी लाभांश दिला जाईल.',
    ],
    contentEn: [
      'Members with consistent milk quality and zero adulteration qualify for GD Farmer Coins and annual Diwali rewards.',
    ],
  },
  {
    number: '6.9',
    titleMr: 'उल्लंघन व निलंबन (Violations & Suspension)',
    titleEn: 'Violations & Suspension',
    contentMr: [
      'भेसळ किंवा वारंवार गैरहजरी आढळल्यास प्रथम नोटीस दिली जाईल; गंभीर गैरव्यवहारात सभासदत्व स्थगित किंवा रद्द केले जाईल.',
    ],
    contentEn: [
      'Adulteration or repeated quality failures invite formal notice and hearing before board suspension or termination.',
    ],
  },
  {
    number: '6.10',
    titleMr: 'सभासदत्व राजीनामा व निर्गमन (Membership Exit)',
    titleEn: 'Membership Exit & Share Transfer',
    contentMr: [
      'सभासदाला कंपनी कायद्यानुसार आणि नियमावलीनुसार लेखी नोटीस देऊन सभासदत्व सोडण्याचा व हिशोब पूर्ण करण्याचा अधिकार राहील.',
    ],
    contentEn: [
      'Resignation, share transfers, and final ledger settlement follow the Companies Act and Articles of Association.',
    ],
  },
  {
    number: '6.11',
    titleMr: 'शासकीय योजना साहाय्य (Government Scheme Guidance)',
    titleEn: 'Government Scheme Guidance',
    contentMr: [
      'कंपनी शासकीय अनुदानासाठी मदत करेल; परंतु अनुदानाची अंतिम मंजुरी संबंधित शासकीय प्राधिकरणाच्या नियमांवर अवलंबून राहील.',
    ],
    contentEn: [
      'FPC facilitates government scheme and subsidy documentation, subject to final departmental approval.',
    ],
  },
  {
    number: '6.12',
    titleMr: 'माहिती सुरक्षा व गोपनीयता (Privacy & Data Protection)',
    titleEn: 'Privacy & Data Protection',
    contentMr: [
      'शेतकऱ्यांची वैयक्तिक माहिती, बँक खाते आणि आधार क्रमांक सुरक्षित ठेवले जातील व कोणत्याही त्रयस्थ संस्थेस विकले जाणार नाहीत.',
    ],
    contentEn: [
      'Farmer identity and banking records are strictly protected and never shared or sold to third parties.',
    ],
  },
  {
    number: '6.13',
    titleMr: 'तक्रार निवारण प्रणाली (Grievance Redressal)',
    titleEn: 'Grievance Redressal Mechanism',
    contentMr: [
      'फॅट/दर किंवा पेमेंटबाबत तक्रार असल्यास शेतकरी ग्राहक सेवा क्रमांक ९०२८३४३००४ वर किंवा संकलन अधिकाऱ्याकडे संपर्क साधू शकतात.',
    ],
    contentEn: [
      'Any quality disputes, rate clarifications, or payout delays can be registered at GD Helpline: 0000000000.',
    ],
  },
  {
    number: '6.14',
    titleMr: 'अंतिम संमती (Declaration & Acceptance)',
    titleEn: 'Declaration & Acceptance',
    contentMr: [
      'अर्ज सादर करून अर्जदार वरील सर्व नियमांना आपली संमती देत आहे.',
    ],
    contentEn: [
      'Submitting this registration application signifies full consent to the preliminary FPC onboarding guidelines.',
    ],
  },
];
