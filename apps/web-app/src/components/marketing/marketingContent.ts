// Display content for the Business Associate marketing desk.

import { products } from '@/baseline/demo';

export type ShareTemplate = 'milk' | 'fpc' | 'investor' | 'gdbiogas' | 'tourism';

// Names, prices and units come from the customer app catalogue so they never drift.
const SHELF: readonly [name: string, mr: string, image: string][] = [
  ['Cow Milk', 'गाईचे दूध', 'cow-milk'],
  ['Buffalo Milk', 'म्हशीचे दूध', 'buffalo-milk'],
  ['Desi Cow Milk', 'देशी गाईचे दूध', 'desi-cow-milk'],
  ['Cultured Cow Ghee', 'कल्चर्ड गाईचे तूप', 'cow-ghee'],
  ['Paneer', 'पनीर', 'paneer'],
  ['Curd', 'दही', 'curd'],
  ['Shrikhand', 'श्रीखंड', 'shrikhand'],
  ['Basundi', 'बासुंदी', 'basundi'],
];

// A function, not a constant: the prices change when the admin publishes a new price list while the page is open.
export const shelfProducts = () =>
  SHELF.flatMap(([name, mr, image]) => {
    const product = products.find((p) => p.name === name);
    return product && product.available !== false
      ? [{ name, mr, price: product.price, unit: product.unit, image: `/images/marketing/p-${image}.jpg` }]
      : [];
  });

export type ShelfProduct = ReturnType<typeof shelfProducts>[number];

export interface IncomeStream {
  tag: string;
  title: string;
  image: string;
  alt: string;
  // [label, value]; the last row is highlighted.
  rows: [string, string][];
  description: string;
  action:
    | { kind: 'share'; template: ShareTemplate; label: string }
    | { kind: 'link'; href: string; label: string };
}

export const INCOME_STREAMS: IncomeStream[] = [
  {
    tag: '१. दूध ग्राहक',
    title: 'GD Dairy दूध ग्राहक जोडणे',
    image: '/portal/pouring.webp',
    alt: 'Farmer pouring fresh milk at a collection point',
    rows: [
      ['कमिशन दर', '₹५० एकदाच (मासिक वर्गणी)'],
      ['मासिक उद्दिष्ट', '३०० ग्राहक / लिटर'],
      ['संभाव्य उत्पन्न', '₹१५,०००'],
    ],
    description: 'सातारा शहरात रोज सकाळी ६ ते ९ शुद्ध गाई-म्हशीचे ताजे दूध घरपोच पोहोचवणे.',
    action: { kind: 'share', template: 'milk', label: 'दूध ऑफर WhatsApp वर पाठवा' },
  },
  {
    tag: '२. शेतकरी FPC',
    title: 'शेतकरी उत्पादक कंपनी सभासद जोडणे',
    image: '/portal/harvest.webp',
    alt: 'Silage harvest loading into a tractor trolley',
    rows: [
      ['ठेव शुल्क (Deposit Fee)', '₹१०० Deposit Fee'],
      ['कमिशन दर', '₹५० प्रति सभासद'],
      ['मासिक उद्दिष्ट', '१० सभासद'],
      ['संभाव्य उत्पन्न', '₹५००'],
    ],
    description: 'शेतकऱ्यांना आधुनिक कृषी अवजारे, प्रक्रिया उद्योग व थेट हमीभाव दुग्ध खरेदी नेटवर्कमध्ये समाविष्ट करणे.',
    action: { kind: 'share', template: 'fpc', label: 'FPC सभासद माहिती पाठवा' },
  },
  {
    tag: '३. GDBIOGAS BA',
    title: 'GDBIOGAS Business Associate नियुक्ती',
    image: '/images/marketing/htc-reactor.jpg',
    alt: 'Hydrothermal carbonisation reactor unit',
    rows: [
      ['Security Deposit', 'Variable ₹५ लाख आणि अधिक'],
      ['कमिशन दर', '₹३,५००* प्रति नियुक्ती'],
      ['मासिक उद्दिष्ट', '२ BA नियुक्ती'],
      ['संभाव्य उत्पन्न', '₹७,०००*'],
    ],
    description: 'गावोगावी बायोगॅस, सीएनजी पंप, ईव्ही चार्जिंग व बायो-कोल डिस्ट्रीब्युशन हब उभारणीसाठी उद्योजक जोडणे.',
    action: { kind: 'share', template: 'gdbiogas', label: 'GDBIOGAS BA माहिती पाठवा' },
  },
  {
    tag: '४. प्रकल्प गुंतवणूक',
    title: 'कृषी जमीन व प्रकल्प गुंतवणूक',
    image: '/images/marketing/barn.jpg',
    alt: 'Modern dairy barn with cows at feeding troughs',
    rows: [
      ['कमिशन दर', '२% थेट कमिशन (2%)'],
      ['उदा. ₹२० लाख गुंतवणूक', '₹४०,००० कमिशन'],
      ['गुंतवणूक प्रकार', 'हाय-टेक प्रकल्प व जमीन'],
      ['संभाव्य कमिशन', '₹४०,००० (₹२० लाखांवर)'],
    ],
    description: 'GD Dairy हाय-टेक फार्म, निसराळे HTC बायो-कोल व ग्रीन एनर्जी प्रकल्पांसाठी थेट भांडवली गुंतवणूक.',
    action: { kind: 'share', template: 'investor', label: 'प्रकल्प गुंतवणूक सादरीकरण पाठवा' },
  },
  {
    tag: '५. जमीन गुंतवणूक',
    title: 'कृषी जमीन गुंतवणूक योजना',
    image: '/images/marketing/bamboo.jpg',
    alt: 'Bamboo plantation',
    rows: [
      ['योजना स्वरूप', 'कृषी जमीन व प्रकल्प गुंतवणूक'],
      ['कर सवलत (Tax)', 'Tax Concession Applies'],
      ['BA कमिशन दर', '२% थेट कमिशन'],
      ['सुरक्षितता', 'जमीन नोंदणी'],
    ],
    description: 'गुंतवणूकदारांसाठी कायदेशीर 7/12 हमी व आयकर सवलतीचे लाभ.',
    action: { kind: 'link', href: '/invest', label: 'इन्व्हेस्टर डेक पहा (/invest) ↗' },
  },
  {
    tag: '६. Village HTC संचालक',
    title: 'Village HTC Project संचालक निवड',
    image: '/images/projects/p2_htc_biocoal.jpg',
    alt: 'Bio-coal processing plant towers',
    rows: [
      ['कमिशन दर', '₹५,००० प्रति संचालक निवड'],
      ['मासिक उद्दिष्ट', '१० संचालक'],
      ['संभाव्य उत्पन्न', '₹५०,०००'],
    ],
    description: 'ग्रामपातळीवर 10,000 टन HTC बायो-कोल प्रक्रिया युनिटचे स्थानिक संचालक व व्यवस्थापन मंडळ निवडणे.',
    action: { kind: 'link', href: '/projects/nisrale-village-htc-biocoal', label: 'Village HTC प्रकल्प पहा ↗' },
  },
  {
    tag: '७. Dealer / Distributor',
    title: 'Dealer, Distributor, Supplier नियुक्ती',
    image: '/portal/quality.webp',
    alt: 'GD Dairy farmer and milk quality testing',
    rows: [
      ['कमिशन दर', '₹५,००० प्रति नियुक्ती'],
      ['मासिक उद्दिष्ट', '१० नियुक्ती'],
      ['संभाव्य उत्पन्न', '₹५०,०००'],
    ],
    description: 'सेंद्रिय खत (Prom/Slurry), डेअरी उत्पादने व बायो-कोलसाठी तालुका व गावस्तरीय वितरक जाळे तयार करणे.',
    action: { kind: 'link', href: '/gdbiogas', label: 'GDBIOGAS नेटवर्क पहा ↗' },
  },
  {
    tag: '८. कृषी पर्यटन & होमस्टे',
    title: 'कृषी पर्यटन, होमस्टे व ओपन किचन बुकिंग',
    image: '/images/projects/p5_homestay_resort.jpg',
    alt: 'Agri-tourism cottages and open kitchen resort in Satara',
    rows: [
      ['कमिशन दर', '₹१०० प्रति बुकिंग'],
      ['मासिक उद्दिष्ट', '५ बुकिंग'],
      ['संभाव्य उत्पन्न', '₹५००'],
    ],
    description: 'सातारा परिसरातील निसर्गरम्य कृषी पर्यटन, होमस्टे व अस्सल चुलीवरच्या ओपन किचन अनुभवासाठी ग्राहकांची बुकिंग करणे.',
    action: { kind: 'share', template: 'tourism', label: 'कृषी पर्यटन माहिती पाठवा' },
  },
];

export interface StudyModule {
  tag: string;
  title: string;
  image: string;
  alt: string;
  description: string;
  chips: string[];
  href: string;
  linkLabel: string;
  template: ShareTemplate;
  shareLabel: string;
}

export const STUDY_MODULES: StudyModule[] = [
  {
    tag: 'गुंतवणूक सादरीकरण',
    title: 'Satara ₹10,000 Cr Green Economy Vision & Investor Deck',
    image: '/images/marketing/napier-farm.jpg',
    alt: 'Super Napier fields below the Satara hills',
    description:
      '१५ वर्षांचा सविस्तर मास्टरप्लॅन, १०-स्तरीय कॅपिटल सेफ्टी स्टॅक, थेट परतावा कॅल्क्युलेटर, कर सवलत माहिती आणि कृषी जमीन हमी.',
    chips: ['15-Yr Masterplan', 'Tax Concessions', '2% BA Commission'],
    href: '/invest',
    linkLabel: 'डेक अभ्यासा ↗',
    template: 'investor',
    shareLabel: 'WhatsApp वर पाठवा',
  },
  {
    tag: 'शेतकरी समृद्धी',
    title: 'GD Gramshakti Farmer Producer Company (FPC)',
    image: '/portal/collection.webp',
    alt: 'Farmers delivering milk at a GD Dairy collection centre',
    description:
      'शेतकरी सभासद नोंदणी (केवळ ₹१०० ठेव शुल्क), ५,०००+ सातारा शेतकरी नेटवर्क, दुग्ध प्रक्रिया, आधुनिक कृषी अवजारे आणि हमीभाव खरेदी माहिती.',
    chips: ['₹100 Deposit Fee', '5,000+ Farmers', 'Organic Farming', 'Fair Price Dairy'],
    href: '/fpc',
    linkLabel: 'FPC पोर्टल पहा ↗',
    template: 'fpc',
    shareLabel: 'FPC मेसेज पाठवा',
  },
  {
    tag: 'ग्रीन एनर्जी क्लस्टर',
    title: 'GDBIOGAS & 10,000-Ton Nisrale HTC Bio-coal Plant',
    image: '/images/marketing/htc-reactor.jpg',
    alt: 'Hydrothermal carbonisation reactor unit',
    description:
      'सिक्युरिटी डिपॉझिट व्हेरिएबल ₹५ लाख+, हायड्रोथर्मल कार्बोनायझेशन (HTC) तंत्रज्ञान, सीएनजी पंप, ईव्ही चार्जिंग स्टेशन आणि २५ Village HTC क्लस्टर्स.',
    chips: ['HTC Bio-coal', 'CNG & EV Hubs', '₹5L+ Security Deposit', 'Village HTC Model'],
    href: '/gdbiogas',
    linkLabel: 'GDBIOGAS पहा ↗',
    template: 'gdbiogas',
    shareLabel: 'BA ऑफर पाठवा',
  },
  {
    tag: 'कायदेशीर हमी',
    title: 'कायदेशीर कागदपत्रे व सुरक्षितता व्हॉल्ट',
    image: '/images/marketing/bamboo.jpg',
    alt: 'Bamboo plantation',
    description:
      '7/12 जमीन दस्तऐवज, MPCB प्रदूषण नियंत्रण मंजुरी, त्रिपक्षीय करार (Tripartite Agreement) आणि कर सवलतींची माहिती (Tax Concessions).',
    chips: ['7/12 Land Title', 'MPCB Compliant', 'Tax Concession Law'],
    href: '/invest/documents',
    linkLabel: 'दस्तऐवज व्हॉल्ट पहा ↗',
    template: 'investor',
    shareLabel: 'विश्वास व सुरक्षा पाठवा',
  },
];
