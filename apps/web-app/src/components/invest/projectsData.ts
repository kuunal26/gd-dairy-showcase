export interface ProjectDetail {
  slug: string;
  id: number;
  image: string;
  isCollateral: boolean; // false for Nisrale Phata, true for 50-Acre Land Pool
  badge: {
    mr: string;
    hi: string;
    en: string;
  };
  title: {
    mr: string;
    hi: string;
    en: string;
  };
  subtitle: {
    mr: string;
    hi: string;
    en: string;
  };
  location: {
    mr: string;
    hi: string;
    en: string;
  };
  capex: string;
  revenue: string;
  capacity: {
    mr: string;
    hi: string;
    en: string;
  };
  ebitda: string;
  summary: {
    mr: string;
    hi: string;
    en: string;
  };
  overview: {
    mr: string;
    hi: string;
    en: string;
  };
  legalNotice?: {
    mr: string;
    hi: string;
    en: string;
  };
  technicalSpecs: {
    label: { mr: string; hi: string; en: string };
    value: { mr: string; hi: string; en: string };
  }[];
  circularInput: {
    mr: string;
    hi: string;
    en: string;
  };
  circularOutput: {
    mr: string;
    hi: string;
    en: string;
  };
  highlights: {
    mr: string[];
    hi: string[];
    en: string[];
  };
  galleryImages?: {
    url: string;
    caption: { mr: string; hi: string; en: string };
  }[];
  milestones: {
    timeline: string;
    title: { mr: string; hi: string; en: string };
    desc: { mr: string; hi: string; en: string };
  }[];
}

export const PROJECTS_DATA: ProjectDetail[] = [
  {
    slug: 'dairy-processing-plant',
    id: 1,
    image: '/images/projects/p1_dairy_processing.jpg',
    isCollateral: false,
    badge: {
      mr: 'कार्यरत प्रक्रिया प्रकल्प',
      hi: 'सक्रिय प्रसंस्करण संयंत्र',
      en: 'Operational Dairy Plant',
    },
    title: {
      mr: 'प्रकल्प १: आधुनिक स्वयंचलित दूध प्रक्रिया व शीतगृह',
      hi: 'प्रोजेक्ट १: आधुनिक स्वचालित डेयरी प्रसंस्करण एवं कोल्ड चेन',
      en: 'Project 1: Automated Dairy Processing Plant & Cold Storage',
    },
    subtitle: {
      mr: '१०,००० ते २५,००० लिटर/दिवस प्रक्रिया क्षमता • पूर्ण स्वयंचलित १ लिटर बॉटलिंग व पाऊचिंग',
      hi: '१०,००० से २५,००० लीटर/दिन क्षमता • स्वचालित बॉटलिंग एवं पाउचिंग लाइन',
      en: '10,000 scalable to 25,000 LPD • Automated HTST Pasteurization & 1L Packing',
    },
    location: {
      mr: 'सातारा औद्योगिक परिसर, जि. सातारा',
      hi: 'सातारा औद्योगिक क्षेत्र, जिला सातारा',
      en: 'Satara Industrial Zone, Satara District, Maharashtra',
    },
    capex: '₹४.५ कोटी',
    revenue: '₹३८ कोटी / वर्ष (वर्ष ५)',
    capacity: {
      mr: '१०,००० लिटर/दिवस ➔ २५,००० लिटर/दिवस',
      hi: '१०,००० लीटर/दिन ➔ २५,००० लीटर/दिन',
      en: '10,000 LPD ➔ 25,000 LPD Processing',
    },
    ebitda: '२०% निव्वळ नफा मार्जिन',
    summary: {
      mr: 'अत्याधुनिक स्वयंचलित दूध संकलन, HTST पाश्चरायझेशन (७२°C), होमोजनायझेशन आणि व्हॅक्यूम पॅकिंग युनिट. सातारा जिल्ह्यातील ४० खेड्यांतील ताजे दूध संकलित करून दररोज सकाळी थेट ग्राहकांच्या दारात पोहोचवले जाते.',
      hi: 'अत्याधुनिक स्वचालित दुग्ध संकलन, HTST पाश्चराइजेशन, होमोजिनाइजेशन और पैकेजिंग यूनिट। सातारा के ४० गांवों से संकलित शुद्ध दूध सीधे ग्राहकों तक पहुंचाया जाता है।',
      en: 'State-of-the-art automated milk collection with 30-sec Ekomilk analyzers, HTST pasteurization (72°C), homogenization, and tamper-evident packaging serving Satara & Pune.',
    },
    overview: {
      mr: 'हा प्रकल्प जीडी डेअरीच्या महसुलाचा कणा आहे. स्वतःच्या २०० गाईंच्या गोठ्यातील उच्च प्रतीचे दूध आणि स्थानिक ४० खेड्यांतील शेतकरी उत्पादक कंपन्यांकडून घेतलेले दूध प्रोसेस केले जाते. शीतगृहामध्ये २-चेंबर २०,००० लिटर क्षमता असून सौर ऊर्जा बॅकअप आहे.',
      hi: 'यह संयंत्र जीडी डेयरी के मुख्य राजस्व का स्रोत है। अपनी गोशाला और आसपास के गांवों से दूध एकत्र कर वैज्ञानिक ढंग से प्रोसेस किया जाता है। २०,००० लीटर कोल्ड स्टोरेज क्षमता उपलब्ध है।',
      en: 'This facility anchors our core commercial cashflow. Integrating raw milk from our captive 200 HF herd with village producer collection routes, backed by a 20,000L cold room.',
    },
    technicalSpecs: [
      { label: { mr: 'पाश्चरायझेशन तंत्रज्ञान', hi: 'पाश्चराइजेशन तकनीक', en: 'Pasteurization Tech' }, value: { mr: 'HTST continuous flow (७२°C १५ सेकंद)', hi: 'HTST continuous flow (७२°C १५ सेकंड)', en: 'HTST continuous flow (72°C for 15 sec)' } },
      { label: { mr: 'पॅकिंग पर्याय', hi: 'पैकेजिंग विकल्प', en: 'Packaging Lines' }, value: { mr: '१ लिटर पाऊच, काचेच्या बाटल्या, २०० ग्रॅम कप', hi: '१ लीटर पाउच, कांच की बोतलें, कप', en: '1L recyclable pouches, glass bottles, cups' } },
      { label: { mr: 'शीतगृह क्षमता', hi: 'कोल्ड स्टोरेज क्षमता', en: 'Cold Storage' }, value: { mr: '२-चेंबर ४°C (२०,००० लिटर साठवणूक)', hi: '२-कक्षीय ४°C (२०,००० लीटर क्षमता)', en: '2-Chamber 4°C with IoT monitoring (20,000L)' } },
      { label: { mr: 'ऊर्जा स्त्रोत', hi: 'ऊर्जा स्रोत', en: 'Energy Integration' }, value: { mr: 'HTC बायोकोल बॉयलर स्टीम + रूफटॉप सोलर', hi: 'HTC बायोकोल बॉयलर स्टीम + सोलर', en: 'HTC Biocoal boiler steam + solar backup' } },
    ],
    circularInput: {
      mr: 'स्वतःच्या २०० गाईंच्या गोठ्यातील दूध + ४० गावांतील थेट शेतकरी संकलन + HTC प्रकल्पाची बॉयलर वाफ.',
      hi: 'अपनी गोशाला का दूध + ४० गांवों का संकलन + HTC बायोकोल प्लांट की स्टीम।',
      en: 'Captive herd milk + 40 village FPC collection + process steam from HTC Biocoal boiler.',
    },
    circularOutput: {
      mr: '१ लिटर पाश्चराइज्ड पाऊच, तूप, पनीर आणि शेतीसाठी वापरण्यायोग्य शुद्धीकृत वॉश पाणी.',
      hi: '१ लीटर पाश्चराइज्ड दूध, घी, पनीर और खेतों की सिंचाई हेतु शुद्ध पानी।',
      en: 'Pasteurized 1L milk pouches, ghee, paneer, and treated effluent water for farm irrigation.',
    },
    highlights: {
      mr: [
        'दैनिक स्थिर रोख प्रवाह (Cash Flow) आणि सातारा शहरात मजबूत ब्रँड उपस्थिती',
        'अत्याधुनिक जर्मन तंत्रज्ञानाचे स्वयंचलित पॅकिंग युनिट (Zero Human Touch)',
        'Ekomilk ॲनालायझरद्वारे प्रत्येक बॅचचे फॅट व एसएनएफ ३० सेकंदांत पडताळणी',
        'दुष्काळ किंवा हवामान संकटातही अखंडित चालू राहणारी स्वतंत्र वीज व पाणी व्यवस्था',
      ],
      hi: [
        'दैनिक स्थिर नकद प्रवाह और सातारा शहर में मजबूत ब्रांड पहचान',
        'स्वचालित पैकेजिंग लाइन (Zero Human Touch)',
        'Ekomilk विश्लेषक द्वारा गुणवत्ता की त्वरित जांच',
        'सौर ऊर्जा और स्वतंत्र जल आपूर्ति प्रणाली',
      ],
      en: [
        'Predictable daily recurring cashflow with high consumer retention in Satara',
        'Touchless automated filling and pouch packaging infrastructure',
        '30-second digital Fat & SNF testing on every collection batch',
        'Resilient operations powered by captive green energy and solar backup',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/bilona_ghee_extraction.jpg',
        caption: {
          mr: 'पारंपरिक बिलोना तूप व डेअरी प्रक्रिया कक्ष',
          hi: 'पारंपरिक बिलोना घी एवं डेयरी प्रसंस्करण यूनिट',
          en: 'Traditional Vedic Bilona Ghee Processing Unit',
        },
      },
      {
        url: '/images/showcase/satara_corporate_hq.jpg',
        caption: {
          mr: 'सातारा मुख्य वितरण व प्रशासन कार्यालय',
          hi: 'सातारा मुख्य वितरण एवं प्रशासनिक कार्यालय',
          en: 'Satara Distribution & Administrative Headquarters',
        },
      },
    ],
    milestones: [
      { timeline: 'महिने ०–३', title: { mr: 'जमीन व एफएसएसएआय परवाने', hi: 'भूमि एवं अनुमतियां', en: 'Site & FSSAI Approvals' }, desc: { mr: 'कारखाना बांधकाम पूर्ण व अन्न सुरक्षा परवाना प्राप्त.', hi: 'फैक्ट्री निर्माण व एफएसएसएआई लाइसेंस पूर्ण।', en: 'Site construction and state FSSAI dairy license cleared.' } },
      { timeline: 'महिने ४–६', title: { mr: 'मशिनरी इन्स्टॉलेशन', hi: 'मशीनरी संस्थापना', en: 'Plant Commissioning' }, desc: { mr: 'HTST पाश्चरायझर व २०,०००L शीतगृह कार्यान्वित.', hi: 'पाश्चराइजेशन एवं कोल्ड रूम एक्टिवेशन।', en: 'HTST pasteurizer and 20,000L cold room operational.' } },
      { timeline: 'महिने ७+', title: { mr: 'पूर्ण क्षमतेने उत्पादन', hi: 'पूर्ण उत्पादन', en: 'Full Commercial Run' }, desc: { mr: 'सातारा शहरात दररोज सकाळी घरपोच वितरण सुरू.', hi: 'दैनिक घरपहुंच डिलीवरी की शुरुआत।', en: 'Doorstep morning distribution across Satara city.' } },
    ],
  },
  {
    slug: 'nisrale-village-htc-biocoal',
    id: 2,
    image: '/images/projects/p2_htc_biocoal.jpg',
    isCollateral: false,
    badge: {
      mr: 'आगामी व्हिलेज एचटीसी प्रकल्प • रोडफ्रंट जागा',
      hi: 'आगामी विलेज एचटीसी संयंत्र • रोडफ्रंट भूमि',
      en: 'Upcoming Village HTC Plant • 5-Acre Highway Site',
    },
    title: {
      mr: 'प्रकल्प २: कराड-चिपळूण हायवे निसराळे फाटा व्हिलेज एचटीसी बायोकोल प्रकल्प',
      hi: 'प्रोजेक्ट २: कराड-चिपळूण हाईवे निसराले फाटा विलेज एचटीसी बायोकोल संयंत्र',
      en: 'Project 2: Nisrale Phata Highway Village HTC Biocoal Facility',
    },
    subtitle: {
      mr: '४० टन/दिवस ओला कचरा प्रक्रिया • १४ टन उच्च-उष्मांक ग्रीन बायोकोल (६,२०० kcal/kg)',
      hi: '४० टन/दिन अपशिष्ट प्रसंस्करण • १४ टन ग्रीन बायोकोल (६,२०० kcal/kg)',
      en: '40 TPD Wet Biomass Conversion • 14 TPD High-Calorific Green Biocoal',
    },
    location: {
      mr: 'कराड–चिपळूण महामार्ग, निसराळे फाटा, ता. पाटण, जि. सातारा (५ एकर रोडफ्रंट, बाजार मूल्यांकन ₹५ कोटी)',
      hi: 'कराड–चिपळूण हाईवे, निसराले फाटा, ता. पाटण, जि. सातारा (५ एकड़ रोडफ्रंट, बाजार मूल्य ₹५ करोड़)',
      en: 'Karad–Chiplun State Highway, Nisrale Phata, Tal. Patan, Dist. Satara (5 Acres Roadfront, Valuation ₹5 Cr)',
    },
    capex: '₹८.० कोटी',
    revenue: '₹१९ कोटी / वर्ष (वर्ष ५) + ₹१.०८ कोटी कार्बन क्रेडिट्स',
    capacity: {
      mr: '४० टन ओला कचरा/दिवस ➔ १४ टन बायोकोल/दिवस',
      hi: '४० टन अपशिष्ट/दिन ➔ १४ टन बायोकोल/दिन',
      en: '40 TPD Feedstock ➔ 14 TPD Clean Coal',
    },
    ebitda: '३०% सर्वाधिक नफा मार्जिन',
    legalNotice: {
      mr: 'महत्त्वाची नोंद: कराड-चिपळूण महामार्गावरील ही ५ एकर निसराळे फाटा जागा आगामी व्हिलेज एचटीसी बायोकोल प्रकल्पाची असून ती गुंतवणूकदारांचे तारण (Collateral) नाही. तारण केवळ ५० एकर शेतजमीन पूल (₹२० लाख/एकर) आहे.',
      hi: 'महत्वपूर्ण सूचना: कराड-चिपळूण हाईवे पर स्थित यह ५ एकड़ निसराले फाटा भूमि आगामी विलेज एचटीसी संयंत्र की परियोजना भूमि है और यह निवेशकों का तारण (Collateral) नहीं है। तारण केवल ५० एकड़ कृषि भूमि पूल (₹२० लाख/एकड़) है।',
      en: 'Important Clarification: The 5-acre roadfront property at Nisrale Phata on Karad-Chiplun Highway is the site for this upcoming Village HTC Project and is NOT collateral. Collateral is strictly provided via the dedicated 50-Acre Agricultural Land Pool (@ ₹20L/Acre).',
    },
    summary: {
      mr: 'सबक्रिटिकल हायड्रोथर्मल कार्बोनायझेशन (HTC) तंत्रज्ञानावर आधारित हरित ऊर्जा प्रकल्प. गोठ्यातील शेण, शेती कचरा आणि १५ एकर बांबूचा वापर करून १८०–२२०°C दाबाखाली धूरमुक्त उच्च प्रतीचा ग्रीन कोळसा तयार केला जातो.',
      hi: 'Hydrothermal Carbonization (HTC) तकनीक पर आधारित हरित ऊर्जा संयंत्र। १८०–२२०°C तापमान व दबाव पर गोबर और बांस से उच्च क्षमता वाला ग्रीन बायोकोल बनाया जाता है।',
      en: 'Revolutionary pressurized Hydrothermal Carbonization (180–220°C) converting wet cow dung, crop residue, and bamboo into clean industrial coal with zero smoke and zero atmospheric burning.',
    },
    overview: {
      mr: 'कराड-चिपळूण महामार्गावर निसराळे फाटा येथे ५ एकर मोक्याच्या रोडफ्रंट जागेवर हा भव्य प्रकल्प उभारला जात आहे. रोज ४० टन ओल्या कचऱ्याचे रूपांतर १४ टन उच्च उष्मांकाच्या कोळशात (६,२०० kcal/kg) होते. हा कोळसा औद्योगिक बॉयलर व सिमेंट कारखान्यांना थेट पुरवला जातो. याशिवाय ८ टन सेंद्रिय NPK खत तयार होते.',
      hi: 'कराड-चिपळूण राजमार्ग पर ५ एकड़ प्राइम रोडफ्रंट जमीन पर यह संयंत्र स्थापित हो रहा है। प्रतिदिन ४० टन कचरे से १४ टन बायोकोल और ८ टन जैविक खाद उत्पादित होती है, जिसकी औद्योगिक मांग बहुत अधिक है।',
      en: 'Situated on a prime 5-acre roadfront property on the Karad-Chiplun Highway at Nisrale Phata. Produces 14 tons/day of 6,200 kcal/kg industrial coal sold to regional cement plants plus 8 TPD organic NPK fertilizer.',
    },
    technicalSpecs: [
      { label: { mr: 'प्रक्रिया तंत्रज्ञान', hi: 'प्रक्रिया तकनीक', en: 'Process Tech' }, value: { mr: 'HTC सबक्रिटिकल थर्मोकेमिकल (१८०–२२०°C, २५ bar)', hi: 'HTC थर्मोकेमिकल (१८०–२२०°C, २५ bar)', en: 'Subcritical HTC Reactor (180–220°C, 25 bar)' } },
      { label: { mr: 'दैनिक इनपुट फीडस्टॉक', hi: 'दैनिक इनपुट', en: 'Daily Feedstock' }, value: { mr: '१२ टन शेण + १५ टन शेती कचरा + ८ टन बांबू + ५ टन वेस्ट', hi: '१२ टन गोबर + १५ टन कृषि कचरा + ८ टन बांस', en: '12T dung + 15T crop residues + 8T bamboo + 5T wet waste' } },
      { label: { mr: 'दैनिक आउटपुट', hi: 'दैनिक उत्पाद', en: 'Daily Output' }, value: { mr: '१४ टन बायोकोल (@ ₹९,०००/टन) + ८ टन NPK खत', hi: '१४ टन बायोकोल + ८ टन NPK खाद', en: '14T Green Coal (@ ₹9,000/T) + 8T Organic Fertilizer' } },
      { label: { mr: 'कार्बन ऑफसेट', hi: 'कार्बन ऑफसेट', en: 'Carbon Offsets' }, value: { mr: 'वर्षाला ९,००० टन CO2 बचत (₹१.०८ कोटी महसूल)', hi: '९,००० टन CO2/वर्ष की बचत', en: '9,000 Tons CO2 avoided/year (₹1.08 Cr carbon credits)' } },
    ],
    circularInput: {
      mr: 'गोठ्यातील शेण स्लरी + १५ एकर बांबूचे अवशेष + साखर कारखान्याची मळी व शेतातील काडीकचरा.',
      hi: 'गोशाला की गोबर स्लरी + १५ एकड़ बांस अवशेष + कृषि अपशिष्ट।',
      en: 'Dairy dung slurry + bamboo pruning from 15 acres + bagasse & agricultural residue.',
    },
    circularOutput: {
      mr: '१४ टन उच्च-उष्मांक बायोकोल (डेअरी बॉयलर व उद्योगांना) + ८ टन सेंद्रिय NPK 4-3-2 खत शेतीसाठी.',
      hi: '१४ टन बायोकोल (बॉयलर ईंधन) + ८ टन जैविक NPK खाद खेतों के लिए।',
      en: '14 TPD Biocoal for dairy & industrial boilers + 8 TPD organic NPK fertilizer for fodder fields.',
    },
    highlights: {
      mr: [
        'कराड-चिपळूण हायवेवर निसराळे फाटा येथे ५ एकर मोक्याची रोडफ्रंट जागा (₹५ कोटी व्हॅल्युएशन)',
        'प्रदूषणमुक्त प्रक्रिया (Zero Smoke, Zero Ash Dispersion) व MPCB मानकांचे १००% पालन',
        'औद्योगिक सिमेंट व वीज प्रकल्पांशी दीर्घकालीन कोळसा खरेदी करार (Off-take agreements)',
        'वर्षाला ₹१.०८ कोटी अतिरिक्त महसूल देणारे आंतरराष्ट्रीय कार्बन क्रेडिट्स (Verified Gold Standard)',
      ],
      hi: [
        'कराड-चिपळूण हाईवे पर ५ एकड़ प्राइम रोडफ्रंट जमीन (₹५ करोड़ मूल्यांकन)',
        'धुआं रहित एवं प्रदूषण मुक्त प्रक्रिया',
        'सीमेंट एवं ऊर्जा संयंत्रों के साथ दीर्घकालिक आपूर्ति अनुबंध',
        'अंतरराष्ट्रीय कार्बन क्रेडिट्स से प्रतिवर्ष ₹१.०८ करोड़ का अतिरिक्त लाभ',
      ],
      en: [
        'Strategic 5-acre highway frontage at Nisrale Phata (karad-Chiplun corridor, ₹5 Cr valuation)',
        'Zero-emission enclosed thermochemical process compliant with MPCB & CPCB norms',
        'Long-term commercial off-take agreements with cement and industrial boiler operators',
        'Verified Gold Standard carbon credit generation yielding ₹1.08 Cr/year bonus income',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/htc_reactor_industrial.jpg',
        caption: {
          mr: '४० TPD सबक्रिटिकल HTC बायोकोल रिॲक्टर संयंत्र (निसराळे फाटा)',
          hi: '४० TPD सबक्रिटिकल HTC बायोकोल रिएक्टर संयंत्र',
          en: '40 TPD Subcritical HTC Biocoal Reactor Facility',
        },
      },
      {
        url: '/images/showcase/bamboo_plantation_balcooa.jpg',
        caption: {
          mr: 'बायोमास कच्चा माल — १५ एकर बाल्कुआ बांबू लागवड',
          hi: 'कच्चा माल — १५ एकड़ बालकुआ बांस रोपण',
          en: 'Feedstock Supply — 15-Acre Bambusa Balcooa Agroforestry',
        },
      },
    ],
    milestones: [
      { timeline: 'महिने ०–४', title: { mr: 'जागा संपादन व डीपीआर', hi: 'भूमि एवं डीपीआर', en: 'Site & Engineering DPR' }, desc: { mr: 'निसराळे फाटा ५ एकर जागेचा डीपीआर व पर्यावरण मंजुरी.', hi: 'डीपीआर एवं पर्यावरण स्वीकृति पूर्ण।', en: 'DPR approval and Maharashtra Pollution Control Board clearance.' } },
      { timeline: 'महिने ५–१०', title: { mr: 'HTC रिॲक्टर इन्स्टॉलेशन', hi: 'HTC रिएक्टर संस्थापना', en: 'HTC Reactor Erection' }, desc: { mr: '४० TPD सबक्रिटिकल रिॲक्टर व ड्रायर युनिट उभारणी.', hi: 'रिएक्टर और ड्रायर यूनिट की स्थापना।', en: '40 TPD pressure reactor vessel and continuous rotary dryer installed.' } },
      { timeline: 'महिने ११–१४', title: { mr: 'व्यावसायिक बायोकोल उत्पादन', hi: 'व्यावसायिक उत्पादन', en: 'Commercial Biocoal Run' }, desc: { mr: '१४ टन दैनिक बायोकोल व खत उत्पादन पूर्ण क्षमतेने सुरू.', hi: 'पूर्ण क्षमता पर बायोकोल उत्पादन की शुरुआत।', en: 'Full 14 TPD commercial dispatch to off-take industrial partners.' } },
    ],
  },
  {
    slug: 'modern-cow-dairy-farm',
    id: 3,
    image: '/images/projects/p3_gd_farm_cows.jpg',
    isCollateral: false,
    badge: {
      mr: 'थेट गोवंश संगोपन',
      hi: 'गोवंश संवर्धन',
      en: 'Captive Herd Farm',
    },
    title: {
      mr: 'प्रकल्प ३: २०० गाईंचा आधुनिक मुक्तसंचार गोठा व मिल्किंग पार्लर',
      hi: 'प्रोजेक्ट ३: २०० गायों का आधुनिक मुक्त डेयरी शेड एवं मिल्किंग पार्लर',
      en: 'Project 3: 200 HF & Gir Cow Modern Free-Stall Dairy Farm',
    },
    subtitle: {
      mr: '२०० उच्च-उत्पादक गाई • रोज ३,००० लिटर ताजे दूध • १० टन सेंद्रिय शेण स्लरी',
      hi: '२०० उच्च-उत्पादक गायें • ३,००० लीटर/दिन दूध • १० टन गोबर स्लरी',
      en: '200 High-Yield Cows • 3,000+ LPD Milk • 10 TPD Continuous Slurry',
    },
    location: {
      mr: 'सातारा कृषी पट्टा, जि. सातारा',
      hi: 'सातारा कृषि क्षेत्र, जिला सातारा',
      en: 'Satara Rural Agro Corridor, Satara District, Maharashtra',
    },
    capex: '₹३.५ कोटी',
    revenue: '₹१२ कोटी / वर्ष',
    capacity: {
      mr: '२०० गाई (८० गीर A2 + ८० डच HF + ४० साहिवाल)',
      hi: '२०० गायें (८० गीर A2 + ८० HF + ४० साहिवाल)',
      en: '200 Cattle (80 Gir A2 + 80 Dutch HF + 40 Sahiwal)',
    },
    ebitda: '२२% नफा मार्जिन',
    summary: {
      mr: 'शास्त्रीय मुक्तसंचार गोठा पद्धतीवर आधारित २०० गायींचे संगोपन केंद्र. रबरी मॅट्स, स्वयंचलित पंखे व फॉगर्स, स्वच्छ पाणी आणि संगणकीकृत मिल्किंग पार्लरमुळे गाईंचे आरोग्य व दुधाची प्रत उत्तम राहते.',
      hi: 'वैज्ञानिक मुक्त गोशाला में २०० गायों का पालन। स्वचालित मिल्किंग पार्लर, पंखे और स्वच्छ जल व्यवस्था से गायों का स्वास्थ्य और दूध की गुणवत्ता उत्कृष्ट रहती है।',
      en: 'Engineered free-stall housing featuring rubber matting, automated mist cooling, and computerized herringbone milking parlor ensuring zero stress and high fat/SNF milk.',
    },
    overview: {
      mr: 'गोठ्यामध्ये देशी गीर गाईंपासून A2 दूध आणि संकरित डच HF गाईंपासून भरपूर दूध मिळते. स्वतःच्या २५ एकर शेतीतील उच्च प्रथिनांचा सुपर नेपियर चारा असल्याने गाईंचे सरासरी दूध उत्पादन १४ लिटरवरून १७ लिटर/दिवस झाले आहे. रोज मिळणारे १० टन शेण थेट बायोकोल प्रकल्पाला जाते.',
      hi: 'देशी गीर गायों से A2 दूध और डच HF से प्रचुर दूध उत्पादन मिलता है। अपने २५ एकड़ नेपियर चारे से प्रति गाय दूध उत्पादन में वृद्धि हुई है। १० टन गोबर बायोकोल प्लांट को जाता है।',
      en: 'Housing a balanced mix of indigenous Gir cows (for premium A2 milk) and high-yield Holstein Friesians. In-house Napier grass raised average daily yield to 17L/cow.',
    },
    technicalSpecs: [
      { label: { mr: 'गोठा रचना', hi: 'शेड संरचना', en: 'Shed Structure' }, value: { mr: '१.२० एकर मुक्तसंचार, रबरी मॅट्स व ऑटोमॅटिक फॉगर्स', hi: '१.२० एकड़ मुक्त शेड, रबर मैट', en: '1.20 Acre pre-engineered ventilated free-stall barn' } },
      { label: { mr: 'मिल्किंग पार्लर', hi: 'मिल्किंग पार्लर', en: 'Milking Parlor' }, value: { mr: '२x८ हेरिंगबोन ऑटोमॅटिक क्लस्टर (३० मिनिटांत मिल्किंग)', hi: '२x८ स्वचालित क्लस्टर', en: '2x8 Herringbone automated pipeline with flowmeters' } },
      { label: { mr: 'दैनंदिन शेण संकलन', hi: 'दैनिक गोबर', en: 'Slurry Handling' }, value: { mr: '१० टन स्लरी अंडरग्राउंड स्क्रॅपरद्वारे बायोकोल टँकमध्ये', hi: '१० टन गोबर स्क्रैपर प्रणाली', en: 'Automatic subterranean scrapers feeding HTC tanks' } },
      { label: { mr: 'पशुवैद्यकीय दक्षता', hi: 'पशु चिकित्सा', en: 'Veterinary IoT' }, value: { mr: '२४x७ डिजिटल कॉलर सेन्सर्स (आरोग्य व हीट सायकल)', hi: '२४x७ डिजिटल सेन्सर', en: '24/7 neck collar telemetry for rumination & heat cycles' } },
    ],
    circularInput: {
      mr: '५० एकर शेतीतील ३,००० टन ताजा सुपर नेपियर चारा + मक्याचे सायलेज + बारमाही पाणी.',
      hi: '५० एकड़ खेत से ३,००० टन हरा चारा + मक्का साइलेज + स्वच्छ पानी।',
      en: 'Fresh Pakchong-1 Napier fodder from 25 acres + silage maize + perennial canal water.',
    },
    circularOutput: {
      mr: '३,००० लिटर उच्च-प्रत दूध प्रक्रिया प्रकल्पाला + १० टन शेण स्लरी ४० टन HTC बायोकोल प्रकल्पाला.',
      hi: '३,००० लीटर दूध प्रोसेसिंग प्लांट को + १० टन गोबर स्लरी HTC प्लांट को।',
      en: '3,000 LPD milk to processing unit + 10 TPD raw dung slurry to the 40 TPD HTC plant.',
    },
    highlights: {
      mr: [
        'गाईंना तणावमुक्त वातावरण देण्यासाठी स्वयंचलित मसाज ब्रशेस व फॉगर कुलिंग',
        'चाऱ्याचा उत्पादन खर्च स्वतःचा असल्याने दूध उत्पादन खर्च बाजारापेक्षा ४०% कमी',
        'दररोज १० टन शेणाचा शून्य कचरा पुनर्वापर करून हरित कोळसा व खत निर्मिती',
        'स्थानिक गावांतील शेतकऱ्यांसाठी आदर्श दुग्धव्यवसाय प्रशिक्षण केंद्र',
      ],
      hi: [
        'तनावमुक्त वातावरण हेतु स्वचालित मसाज ब्रश और फॉगर सिस्टम',
        'घर का चारा होने से उत्पादन लागत में भारी कमी',
        'गोबर का शून्य अपशिष्ट पुनर्चक्रण',
        'किसानों के लिए उत्कृष्ट प्रशिक्षण केंद्र',
      ],
      en: [
        'Stress-free environment with rotating massage brushes and climate misters',
        'Captive green fodder slashes daily feeding costs by 40% vs market rates',
        '100% zero-waste slurry off-take directly converted into clean energy and PROM',
        'Demonstration farm serving as knowledge center for regional dairy farmers',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/modern_dairy_barn_cows.jpg',
        caption: {
          mr: 'अत्याधुनिक हवेशीर मुक्तसंचार गोठा व स्वयंचलित फीडिंग',
          hi: 'आधुनिक हवादार डेयरी शेड एवं स्वचालित फीडिंग कॉरिडोर',
          en: 'High-Ceiling Ventilated Open Barn with Automated Feed Alley',
        },
      },
      {
        url: '/images/showcase/super_napier_farm.jpg',
        caption: {
          mr: '५० एकर शेतीतील १२ फूट उंच सुपर नेपियर चारा पट्टा',
          hi: '५० एकड़ खेत का १२ फीट ऊंचा सुपर नेपियर हरा चारा',
          en: 'Captive 12-Foot Super Napier High-Protein Green Fodder',
        },
      },
    ],
    milestones: [
      { timeline: 'महिने ०–३', title: { mr: 'गोठा बांधकाम', hi: 'शेड निर्माण', en: 'Barn Civil Works' }, desc: { mr: '१.२० एकर मुक्तसंचार गोठ्याचे स्टील स्ट्रक्चर पूर्ण.', hi: 'शेड का निर्माण कार्य पूर्ण।', en: 'Structural fabrication of 1.20 acre barn completed.' } },
      { timeline: 'महिने ४–६', title: { mr: 'गाईंची निवड व मिल्किंग', hi: 'गोवंश चयन', en: 'Herd Influx & Milking' }, desc: { mr: '२०० निवडक निरोगी गायींचे आगमन व ऑटोमिल्किंग सुरू.', hi: 'गायों का आगमन और मिल्किंग शुरू।', en: 'Arrival of vetted 200 HF/Gir cattle and parlor commission.' } },
      { timeline: 'महिने ७+', title: { mr: '३,००० LPD उत्पादन साध्य', hi: 'स्थिर उत्पादन', en: 'Target Milk Flow' }, desc: { mr: 'रोज ३,००० लिटर दूध संकलन व थेट वितरण स्थिर.', hi: '३,००० लीटर दैनिक आपूर्ति स्थिर।', en: 'Consistent 3,000 LPD dispatch to the processing plant.' } },
    ],
  },
  {
    slug: 'value-added-food-processing',
    id: 4,
    image: '/images/projects/p4_food_processing.jpg',
    isCollateral: false,
    badge: {
      mr: 'उच्च-मार्जिन अन्न प्रक्रिया',
      hi: 'खाद्य प्रसंस्करण इकाई',
      en: 'Food Processing & Byproducts',
    },
    title: {
      mr: 'प्रकल्प ४: उच्च-मूल्य अन्न प्रक्रिया, शुद्ध तूप व पनीर युनिट',
      hi: 'प्रोजेक्ट ४: उच्च-मूल्य खाद्य प्रसंस्करण, शुद्ध घी एवं पनीर इकाई',
      en: 'Project 4: Value-Added Food Processing & Dairy Byproducts Unit',
    },
    subtitle: {
      mr: 'पारंपरिक बिलोना देशी तूप • व्हॅक्यूम पॅक्ड पनीर • प्रोबायोटिक दही • स्वीट कॉर्न प्रक्रिया',
      hi: 'पारंपरिक बिलोना घी • वैक्यूम पनीर • प्रोबायोटिक दही • स्वीट कॉर्न',
      en: 'Traditional Bilona Cow Ghee • Vacuum Paneer • Probiotic Curd • Sweet Corn Silage',
    },
    location: {
      mr: 'सातारा फूड क्लस्टर, जि. सातारा',
      hi: 'सातारा फूड क्लस्टर, जिला सातारा',
      en: 'Satara Food & Agro Processing Cluster, Maharashtra',
    },
    capex: '₹२.५ कोटी',
    revenue: '₹८ कोटी / वर्ष',
    capacity: {
      mr: '१,००० किलो तूप/महिना • ५०० किलो पनीर/दिवस • २,००० कप दही/दिवस',
      hi: '१,००० किग्रा घी/माह • ५०० किग्रा पनीर/दिन • २,००० कप दही/दिन',
      en: '1,000 kg Ghee/mo • 500 kg Paneer/day • 2,000 Curd cups/day',
    },
    ebitda: '२५% नफा मार्जिन',
    summary: {
      mr: 'दुधाचे मूल्यवर्धन करून उच्च मार्जिन उत्पादने तयार करणारा प्रकल्प. पारंपरिक लाकडी घुसळणीचे बिलोना तूप, रासायनिक विरहित ताजे मऊ पनीर, प्रोबायोटिक कप दही आणि शेतातील गोड मक्याचे व्हॅक्यूम पॅक दाणे तयार केले जातात.',
      hi: 'दूध के मूल्यवर्धन से उच्च लाभ वाले उत्पाद बनाने की इकाई। पारंपरिक बिलोना घी, ताजा पनीर, दही और स्वीट कॉर्न पैकेजिंग की आधुनिक व्यवस्था।',
      en: 'High-margin byproduct manufacturing facility producing traditional wooden-churned Bilona A2 ghee, fresh vacuum paneer, set probiotic curd, and sweet corn vacuum packs.',
    },
    overview: {
      mr: 'दुधापेक्षा मूल्यवर्धित उत्पादनांमध्ये (Ghee, Paneer, Curd) नफ्याचे प्रमाण २५% ते ३५% अधिक असते. या युनिटमुळे अतिरिक्त दुधाचे रूपांतर दीर्घकाळ टिकणाऱ्या प्रीमियम उत्पादनांमध्ये होते. पुणे व मुंबईतील ग्राहकांकडून शुद्ध तुपाला प्रचंड मागणी आहे.',
      hi: 'घी, पनीर और दही जैसे उत्पादों से २५% से ३५% अधिक लाभ प्राप्त होता है। अतिरिक्त दूध का उपयोग प्रीमियम उत्पादों में होता है जिसकी पुणे व मुंबई में भारी मांग है।',
      en: 'Byproducts yield 25–35% higher margins than liquid milk. Buffers seasonal milk surplus into stable shelf-life products sold across premium retail outlets in Pune and Mumbai.',
    },
    technicalSpecs: [
      { label: { mr: 'तूप निर्मिती पद्धत', hi: 'घी निर्माण विधि', en: 'Ghee Processing' }, value: { mr: 'पारंपरिक मातीच्या भांड्यातील दही ➔ लाकडी घुसळण (Bilona)', hi: 'पारंपरिक बिलोना विधि', en: 'Traditional cultured curd churning with copper kettles' } },
      { label: { mr: 'पनीर व्हॅक्यूम पॅकिंग', hi: 'पनीर पैकेजिंग', en: 'Paneer Packaging' }, value: { mr: 'स्वयंचलित कटिंग व व्हॅक्यूम सीलिंग (२१ दिवस फ्रेश)', hi: 'वैक्यूम सीलिंग (२१ दिन शेल्फ लाइफ)', en: 'Multivac automated thermoforming & gas flushing (21-day shelf life)' } },
      { label: { mr: 'दही इन्क्युबेटर', hi: 'दही इन्क्यूबेटर', en: 'Curd Fermentation' }, value: { mr: '४२°C नियंत्रित इन्क्युबेशन रूम व रॅपिड ब्लास्ट चिलर', hi: 'नियंत्रित तापमान कक्ष', en: '42°C precision incubation room with blast chillers' } },
    ],
    circularInput: {
      mr: 'डेअरी प्रक्रिया प्रकल्पातील अतिरिक्त मलई, साय आणि १० एकर शेतीतील गोड मका.',
      hi: 'डेयरी प्लांट से अतिरिक्त मलाई और खेत का स्वीट कॉर्न।',
      en: 'Cream & surplus milk from processing plant + sweet corn from 10-acre rotation.',
    },
    circularOutput: {
      mr: 'प्रीमियम काचेच्या बरणीतील तूप, २५०g/५००g पनीर पाऊच, दही कप आणि बायोकोलसाठी मक्याची धाटे.',
      hi: 'कांच की जार में शुद्ध घी, पनीर, दही और बायोकोल हेतु फसल अवशेष।',
      en: 'Glass jar Bilona ghee, 250g/500g paneer pouches, curd cups, and corn residue for HTC coal.',
    },
    highlights: {
      mr: [
        'पारंपरिक आयुर्वेदिक बिलोना पद्धतीमुळे तुपाला ₹१,५००/किलोपर्यंत प्रीमियम दर',
        'कोणतेही प्रिझर्व्हेटिव्ह किंवा केमिकल नसलेली १००% शुद्ध सात्विक उत्पादने',
        'पुणे व मुंबईतील उच्चभ्रू गृहनिर्माण सोसायट्यांमध्ये थेट ॲपद्वारे वितरण',
        'दुधाच्या किमतीतील चढ-उतारापासून व्यवसायाला पूर्ण आर्थिक संरक्षण',
      ],
      hi: [
        'पारंपरिक बिलोना विधि से घी के लिए प्रीमियम मूल्य',
        'बिना किसी रसायन के १००% शुद्ध प्राकृतिक उत्पाद',
        'पुणे और मुंबई में प्रीमियम होम डिलीवरी',
        'दूध के दामों के उतार-चढ़ाव से व्यवसाय को पूर्ण सुरक्षा',
      ],
      en: [
        'Bilona cultured ghee fetches premium institutional prices (₹1,500/kg for A2)',
        '100% natural, preservative-free clean label food products',
        'Direct-to-consumer delivery to high-income societies in Pune and Mumbai',
        'Protects operating margins during seasonal raw milk price fluctuations',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/bilona_ghee_extraction.jpg',
        caption: {
          mr: 'पारंपरिक लाकडी घुसळणीचे सात्विक बिलोना तूप निर्मिती केंद्र',
          hi: 'पारंपरिक लकड़ी की मथनी से वैदिक बिलोना घी निर्माण केंद्र',
          en: 'Authentic Handcrafted Vedic Bilona Ghee Slow Churning Facility',
        },
      },
      {
        url: '/images/projects/p1_dairy_processing.jpg',
        caption: {
          mr: 'स्वयंचलित व्हॅक्यूम सीलिंग व निर्जंतुक फूड पॅकिंग लाइन',
          hi: 'स्वचालित वैक्यूम सीलिंग और स्वच्छ खाद्य पैकेजिंग लाइन',
          en: 'Sanitary Food-Grade Vacuum Packaging & Cleanroom Facility',
        },
      },
    ],
    milestones: [
      { timeline: 'महिने ०–३', title: { mr: 'क्लिनरूम बांधकाम', hi: 'क्लीनरूम निर्माण', en: 'Cleanroom Civil Works' }, desc: { mr: 'FSSAI ग्रेड स्टेनलेस स्टील फूड क्लिनरूम सज्ज.', hi: 'क्लीनरूम तैयार।', en: 'Sanitary food-grade cleanroom construction.' } },
      { timeline: 'महिने ४–६', title: { mr: 'व्हॅक्यूम मशिनरी', hi: 'मशीनरी स्थापना', en: 'Packaging Line Setup' }, desc: { mr: 'पनीर व्हॅक्यूम पॅकिंग व तूप बॉटलिंग लाइन सुरू.', hi: 'पैकेजिंग लाइन एक्टिवेशन।', en: 'Automated paneer vacuum line and bottle sealer commission.' } },
      { timeline: 'महिने ७+', title: { mr: 'रिटेल व ॲप विक्री', hi: 'खुदरा बिक्री', en: 'Direct Retail Launch' }, desc: { mr: 'जीडी डेअरी ॲप व सातारा आऊटलेट्सवर विक्री सुरू.', hi: 'ऐप और स्टोर पर बिक्री।', en: 'Full consumer launch on GD Dairy app and store counters.' } },
    ],
  },
  {
    slug: 'organic-fertilizer-biochemicals',
    id: 5,
    image: '/images/projects/p6_vertical_farming.jpg',
    isCollateral: false,
    badge: {
      mr: 'सेंद्रिय कृषी इनपुट्स',
      hi: 'जैविक खाद निर्माण',
      en: 'Organic Fertilizer & PROM',
    },
    title: {
      mr: 'प्रकल्प ५: सेंद्रिय खत, प्रोम (PROM) व लिक्विड NPK निर्मिती',
      hi: 'प्रोजेक्ट ५: जैविक खाद, प्रोम (PROM) एवं लिक्विड NPK निर्माण इकाई',
      en: 'Project 5: Organic Fertilizer, PROM & Liquid Bio-Chemicals Unit',
    },
    subtitle: {
      mr: '५०० टन प्रोम (PROM) व गांडूळ खत/वर्ष • लिक्विड NPK 4-3-2 • शून्य कचरा चक्रीय मॉडेल',
      hi: '५०० टन प्रोम व वर्मीकम्पोस्ट/वर्ष • लिक्विड NPK 4-3-2 • शून्य अपशिष्ट',
      en: '500 Tons Phosphate Rich Organic Manure (PROM) • Liquid NPK • Soil Regeneration',
    },
    location: {
      mr: 'बायोकोल व गोठा संलग्न परिसर, जि. सातारा',
      hi: 'बायोकोल एवं गोशाला संलग्न क्षेत्र, सातारा',
      en: 'Bio-Energy & Dairy Farm Agro Campus, Satara District, Maharashtra',
    },
    capex: '₹१.५ कोटी',
    revenue: '₹५ कोटी / वर्ष',
    capacity: {
      mr: '५०० टन प्रोम व गांडूळ खत • १ लाख लिटर लिक्विड NPK',
      hi: '५०० टन प्रोम एवं वर्मीकम्पोस्ट • १ लाख लीटर लिक्विड NPK',
      en: '500 Tons Solid Fertilizer • 100,000 Liters Liquid Bio-Fertilizer',
    },
    ebitda: '२८% नफा मार्जिन',
    summary: {
      mr: 'गोठ्यातील शेण स्लरी आणि HTC प्रक्रियेतून मिळणाऱ्या सेंद्रिय द्रवाचे मूल्यवर्धन करून रासायनिक डीएपीला (DAP) सक्षम पर्याय ठरणारे फॉस्फेट रिच ऑरगॅनिक मॅन्युअर (PROM), गांडूळ खत आणि लिक्विड बायो-एनपीके तयार केले जाते.',
      hi: 'गोबर स्लरी और HTC प्लांट के द्रवों से रासायनिक डीएपी के विकल्प के रूप में प्रोम (PROM), केंचुआ खाद और तरल जैव-उर्वरक बनाया जाता है।',
      en: 'Upcycles mineral-rich effluent and HTC process slurry into high-potency Phosphate Rich Organic Manure (PROM), replacing synthetic chemical fertilizers for regional horticulture.',
    },
    overview: {
      mr: 'पश्चिम महाराष्ट्रातील ऊस, द्राक्ष, डाळिंब व हळद बागायतदार शेतकऱ्यांकडून सेंद्रिय खतांना प्रचंड मागणी आहे. रासायनिक खतांमुळे जमिनी नापीक होत असल्याने शेतकऱ्यांना प्रोम व लिक्विड खते अत्यंत फायदेशीर ठरतात. यामुळे प्रकल्पाला शून्य खर्चात अतिरिक्त नियमित महसूल मिळतो.',
      hi: 'गन्ना, अंगूर और हल्दी उत्पादक किसानों द्वारा जैविक खाद की बहुत मांग है। यह रासायनिक उर्वरकों का प्राकृतिक विकल्प बनकर परियोजना को अतिरिक्त लाभ देता है।',
      en: 'Western Maharashtra sugarcane and grape farmers actively seek organic soil conditioners. Yields resilient recurring revenue from zero-cost processing byproducts.',
    },
    technicalSpecs: [
      { label: { mr: 'उत्पादन प्रकार', hi: 'उत्पाद प्रकार', en: 'Product Grades' }, value: { mr: 'PROM (Phospho-Rich Organic Manure), गांडूळ खत, लिक्विड NPK', hi: 'प्रोम खाद, केंचुआ खाद, लिक्विड NPK', en: 'PROM granulate, enriched vermicompost, microbial bio-NPK' } },
      { label: { mr: 'पॅकेजिंग आकार', hi: 'पैकेजिंग', en: 'Packaging Units' }, value: { mr: '५० किलो बॅग्ज, १ लिटर व ५ लिटर कॅन्स', hi: '५० किग्रा बैग, ५ लीटर कैन', en: '50 kg moisture-resistant HDPE bags, 5L concentrate cans' } },
      { label: { mr: 'रासायनिक सामर्थ्य', hi: 'पोषक तत्व', en: 'Nutrient Profile' }, value: { mr: 'सेंद्रिय कार्बन १६%+, फॉस्फरस १०.४%+, सूक्ष्म अन्नद्रव्ये', hi: 'जैविक कार्बन १६%+, फास्फोरस १०.४%+', en: 'Organic Carbon >16%, Available P2O5 >10.4%, Active NPK' } },
    ],
    circularInput: {
      mr: '२०० गाईंच्या गोठ्यातील स्लरी + HTC बायोकोल प्रकल्पाचे द्रव खत + रॉक फॉस्फेट.',
      hi: 'गोशाला की स्लरी + HTC प्लांट का तरल द्रव + रॉक फॉस्फेट।',
      en: 'Digester slurry from dairy barn + liquid condensate from HTC reactor + mineral rock phosphate.',
    },
    circularOutput: {
      mr: '५० एकर चाऱ्याच्या शेतासाठी मोफत सेंद्रिय खत + बाजारात विक्रीसाठी पॅक प्रोम खत बॅग्ज.',
      hi: '५० एकड़ खेत के लिए मुफ्त खाद + बाजार में बिक्री हेतु प्रोम बैग।',
      en: 'Zero-cost organic fertilizer for our 50-acre fodder farm + commercial branded PROM bags.',
    },
    highlights: {
      mr: [
        'रासायनिक खतांच्या तुलनेत २०% स्वस्त व जमिनीची सुपीकता कायम टिकवणारे',
        'कच्चा माल पूर्णपणे इन-हाउस असल्यामुळे उत्पादन खर्च नगण्य',
        'सातारा, सांगली व कोल्हापूर जिल्ह्यातील बागायतदारांशी थेट विक्री करार',
        'पर्यावरणाची हानी टाळणारे आणि मातीत कार्बन साठवणूक वाढवणारे मॉडेल',
      ],
      hi: [
        'रासायनिक खादों की तुलना में २०% सस्ता और उपजाऊपन बढ़ाने वाला',
        'घर का कच्चा माल होने से उत्पादन लागत न्यूनतम',
        'क्षेत्रीय किसानों के साथ सीधे आपूर्ति संबंध',
        'पर्यावरण अनुकूल एवं मृदा स्वास्थ्य रक्षक मॉडल',
      ],
      en: [
        '20% cheaper than chemical DAP while permanently regenerating topsoil health',
        'Near-zero production cost due to captive raw slurry from the adjacent HTC plant',
        'Direct supply agreements with sugarcane & fruit growers across Satara & Sangli',
        'Contributes directly to carbon sequestration and sustainable regenerative farming',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/htc_reactor_industrial.jpg',
        caption: {
          mr: 'HTC प्रक्रियेतून खनिजयुक्त लिक्विड NPK व सेंद्रिय अर्क निर्मिती',
          hi: 'HTC संयंत्र से खनिजयुक्त लिक्विड NPK और जैविक अर्क निष्कर्षण',
          en: 'Subcritical Reactor Effluent & Liquid NPK Organic Extraction Unit',
        },
      },
      {
        url: '/images/showcase/super_napier_farm.jpg',
        caption: {
          mr: '५० एकर सेंद्रिय चारा शेतात थेट लिक्विड खताचा फेर्टिगेशन वापर',
          hi: '५० एकड़ चारे के खेत में सीधे जैविक उर्वरक का उपयोग',
          en: 'Closed-Loop Fertigation Pipeline Feeding 50-Acre Fodder Plantation',
        },
      },
    ],
    milestones: [
      { timeline: 'महिने ०–३', title: { mr: 'ग्रॅन्युलेशन युनिट', hi: 'यूनिट निर्माण', en: 'Granulation Unit Setup' }, desc: { mr: 'कंपोस्टिंग बेड व ग्रॅन्युलेटर मशिनरी उभारणी.', hi: 'ग्रैन्युलेटर मशीन की स्थापना।', en: 'Rotary granulator and compost curing beds commissioned.' } },
      { timeline: 'महिने ४–६', title: { mr: 'कृषी विद्यापीठ चाचणी', hi: 'परीक्षण एवं प्रमाणन', en: 'University Lab Trials' }, desc: { mr: 'खताची लॅब तपासणी व सरकारी गुणवत्ता प्रमाणपत्र.', hi: 'लैब टेस्टिंग और सरकारी प्रमाणन पूर्ण।', en: 'Agricultural university nutrient profiling and fertilizer control order clearance.' } },
      { timeline: 'महिने ७+', title: { mr: 'व्यावसायिक विक्री', hi: 'व्यावसायिक वितरण', en: 'Commercial Distribution' }, desc: { mr: 'शेतकरी सोसायट्यांना ५० किलो बॅग्ज पुरवठा सुरू.', hi: 'सहकारी समितियों को खाद आपूर्ति।', en: 'Commercial 50 kg bag dispatches to regional FPCs and farmer societies.' } },
    ],
  },
  {
    slug: 'agritourism-homestay-resort',
    id: 6,
    image: '/images/projects/p5_homestay_resort.jpg',
    isCollateral: false,
    badge: {
      mr: 'कृषी पर्यटन व आतिथ्य',
      hi: 'कृषि पर्यटन एवं रिसॉर्ट',
      en: 'Agritourism & Farm Resort',
    },
    title: {
      mr: 'प्रकल्प ६: जीडी कृषी पर्यटन, इको-रिसॉर्ट व ग्रामीण सांस्कृतिक केंद्र',
      hi: 'प्रोजेक्ट ६: जीडी कृषि पर्यटन, इको-रिसॉर्ट एवं ग्रामीण सांस्कृतिक केंद्र',
      en: 'Project 6: GD Agritourism, Eco-Resort & Rural Homestays',
    },
    subtitle: {
      mr: '१२ निसर्गरम्य कॉटेजेस • सेंद्रिय शेती अनुभव • अस्सल सातारी जेवण • आधुनिक डेअरी अकॅडमी',
      hi: '१२ सुंदर कॉटेज • जैविक खेती का अनुभव • सातारी भोजन • डेयरी स्कूल',
      en: '12 Luxury Cottages • Organic Farm-to-Table Living • Dairy Education Center',
    },
    location: {
      mr: 'पुणे–सातारा–कोल्हापूर महामार्गालगत निसर्गरम्य परिसर, सातारा',
      hi: 'पुणे–सातारा महामार्ग निकट, सातारा',
      en: 'Pune–Satara–Kolhapur Tourism Corridor, Satara District, Maharashtra',
    },
    capex: '₹३.० कोटी',
    revenue: '₹९ कोटी / वर्ष',
    capacity: {
      mr: '१२ आलिशान ग्रामीण कॉटेजेस • १०० सीटर सेंद्रिय रेस्टॉरंट • ५० सीटर ट्रेनिंग हॉल',
      hi: '१२ कॉटेज • १०० सीटर रेस्टोरेंट • ५० सीटर ट्रेनिंग हॉल',
      en: '12 Cottages • 100-Seat Restaurant • 50-Seat Academy',
    },
    ebitda: '८०% उच्च नफा मार्जिन (अपफ्रंट रोख महसूल)',
    summary: {
      mr: 'शहरी कुटुंबांना व पर्यटकांना ग्रामीण संस्कृती, सेंद्रिय शेती, देशी गोवंशाचा सहवास आणि अस्सल सातारी जेवणाचा अनुभव देणारे निसर्गरम्य कृषी पर्यटन केंद्र. येथे पर्यटनासोबतच शेतकऱ्यांसाठी आधुनिक डेअरी व बायोकोल तंत्रज्ञानाचे प्रशिक्षण दिले जाते.',
      hi: 'शहरी परिवारों और पर्यटकों के लिए ग्रामीण संस्कृति, जैविक खेती, गोवंश और पारंपरिक सातारी भोजन का अनुभव केंद्र। आधुनिक डेयरी का प्रशिक्षण भी दिया जाता है।',
      en: 'Experiential farm tourism destination blending sustainable agro-living, indigenous cow interactions, authentic Maharashtrian farm dining, and a progressive dairy academy.',
    },
    overview: {
      mr: 'महाबळेश्वर, पाचगणी व कास पठाराकडे जाणाऱ्या पर्यटकांसाठी हे हक्काचे मुक्कामाचे ठिकाण आहे. वीकेंडला पर्यटकांची गर्दी असते. येथे मिळणारे अन्न पूर्णपणे स्वतःच्या शेतातील सेंद्रिय भाज्या व ताज्या दुधापासून बनवले जाते. ८०% रोख नफा मार्जिन असलेला हा अत्यंत आकर्षक व्यवसाय आहे.',
      hi: 'महाबलेश्वर और कास पठार के पर्यटन मार्ग पर स्थित यह रिसॉर्ट सप्ताहांत में पर्यटकों से भरा रहता है। शुद्ध जैविक भोजन और आरामदायक कॉटेज इस केंद्र की मुख्य पहचान हैं।',
      en: 'Situated along the high-traffic Western Ghats tourism route to Mahabaleshwar and Kaas Plateau. Operates on 80% upfront cashflow with near-zero food inventory cost.',
    },
    technicalSpecs: [
      { label: { mr: 'कॉटेजेस संख्या', hi: 'कॉटेज संख्या', en: 'Accommodation' }, value: { mr: '१२ इको-फ्रेंडली बांबू व दगडी बांधकामाचे कॉटेजेस', hi: '१२ इको-फ्रेंडली कॉटेज', en: '12 Eco-friendly rammed-earth and bamboo cottages' } },
      { label: { mr: 'भोजन व्यवस्था', hi: 'रेस्टोरेंट', en: 'Farm-to-Table' }, value: { mr: '१०० सीटर सेंद्रिय चुलीवरील जेवण रेस्टॉरंट', hi: '१०० सीटर जैविक रेस्टोरेंट', en: '100-Cover authentic open-air farm kitchen' } },
      { label: { mr: 'अभ्यास दौरे', hi: 'शैक्षिक दौरे', en: 'Academy Tours' }, value: { mr: 'गोठा, बायोकोल प्लांट व नेपियर शेतीची प्रत्यक्ष गाईडेड टूर', hi: 'गाइडेड एग्रो टूर', en: 'Curated technical tours of Cow Shed, HTC Biocoal & Bamboo Farm' } },
    ],
    circularInput: {
      mr: 'स्वतःच्या शेतातील सेंद्रिय भाज्या, ताजे दूध, तूप आणि निसर्गरम्य हिरवेगार वातावरण.',
      hi: 'खेत की जैविक सब्जियां, ताजा दूध, घी और शांत वातावरण।',
      en: 'Fresh dairy milk, bilona ghee, farm-fresh organic vegetables, and solar energy.',
    },
    circularOutput: {
      mr: 'पर्यटन महसूल, स्वतःच्या उत्पादनांची थेट किरकोळ विक्री (तूप, खत) आणि मजबूत ब्रँड निष्ठा.',
      hi: 'पर्यटन आय, उत्पादों की खुदरा बिक्री और मजबूत ब्रांड पहचान।',
      en: 'Upfront hospitality revenue, direct high-margin farm gate retail sales, and loyal brand advocates.',
    },
    highlights: {
      mr: [
        '८०% उच्च नफा मार्जिन — पर्यटनात आगाऊ रोख रक्कम मिळते (No Credit/Receivable Risk)',
        'महाबळेश्वर व पाचगणी महामार्गावरील पर्यटकांचा नैसर्गिक ओघ',
        'देशी गोवंशाचे पूजन, शेतीची कामे आणि ग्रामीण खेळांचा थेट कौटुंबिक आनंद',
        'जीडी डेअरी ब्रँडला उच्चभ्रू ग्राहकांमध्ये थेट प्रतिष्ठा आणि विश्वास मिळवून देणारे केंद्र',
      ],
      hi: [
        '८०% उच्च नकद लाभ मार्जिन — पर्यटकों से नकद अग्रिम भुगतान',
        'महाबलेश्वर-पांचगणी पर्यटन मार्ग का लाभ',
        'परिवारों के लिए ग्रामीण जीवन और गोसेवा का सुंदर अनुभव',
        'जीडी डेयरी ब्रांड को उच्च प्रतिष्ठा दिलाने वाला केंद्र',
      ],
      en: [
        '80% operating cash margin with immediate upfront card/cash guest settlement',
        'Prime location on the booming Mumbai-Pune-Mahabaleshwar tourism circuit',
        'Hands-on cow petting, organic harvesting, and rural outdoor activities for families',
        'Directly drives high-trust brand reputation and word-of-mouth adoption',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/agritourism_cottages_resort.jpg',
        caption: {
          mr: 'सह्याद्रीच्या कुशीत १२ निसर्गरम्य कॉटेजेस व इको-रिसॉर्ट',
          hi: 'सह्याद्रि तलहटी में १२ सुंदर कॉटेज एवं इको-रिसॉर्ट',
          en: '12 Luxury Stone Cottages & Eco-Resort in Sahyadri Foothills',
        },
      },
      {
        url: '/images/showcase/modern_dairy_barn_cows.jpg',
        caption: {
          mr: 'शहरी कुटुंबे व शेतकऱ्यांसाठी सेंद्रिय शेती व गोशाळा अभ्यास सहल',
          hi: 'शहरी परिवारों के लिए गोशाला व जैविक खेती का अध्ययन दौरा',
          en: 'Experiential Organic Farming & Indigenous Dairy Cattle Tour',
        },
      },
    ],
    milestones: [
      { timeline: 'महिने ०–४', title: { mr: 'इको-कॉटेज बांधकाम', hi: 'कॉटेज निर्माण', en: 'Cottage Architecture' }, desc: { mr: '१२ पारंपरिक बांबू व दगडी कॉटेजेसचे काम पूर्ण.', hi: '१२ कॉटेज का निर्माण पूर्ण।', en: '12 Sustainable cottages and landscaping completed.' } },
      { timeline: 'महिने ५–८', title: { mr: 'रेस्टॉरंट व अकॅडमी', hi: 'रेस्टोरेंट व हॉल', en: 'Kitchen & Academy' }, desc: { mr: 'सेंद्रिय रेस्टॉरंट व ट्रेनिंग हॉल सुरू.', hi: 'रेस्टोरेंट और ट्रेनिंग हॉल चालू।', en: 'Open-air kitchen and interactive dairy school operational.' } },
      { timeline: 'महिने ९+', title: { mr: 'पर्यटन उद्घाटन', hi: 'उद्घाटन', en: 'Grand Public Opening' }, desc: { mr: 'वीकेंड बुकिंग व कृषी सहली पूर्ण क्षमतेने सुरू.', hi: 'बुकिंग और पर्यटन की शुरुआत।', en: 'Weekend guest booking active with full occupancy.' } },
    ],
  },
  {
    slug: '50-acre-land-collateral',
    id: 7,
    image: '/images/projects/p7_land_bamboo.jpg',
    isCollateral: true, // TRUE: THIS IS THE EXCLUSIVE COLLATERAL POOL
    badge: {
      mr: '१००% अधिकृत २X तारण सुरक्षा पूल',
      hi: '१००% अधिकृत २X कोलैटरल सुरक्षा पूल',
      en: 'Official 2X Registered Collateral Pool',
    },
    title: {
      mr: 'प्रकल्प ७: ५० एकर सुपीक शेतजमीन — २X तारण सुरक्षा व चारा मॉडेल',
      hi: 'प्रोजेक्ट ७: ५० एकड़ उपजाऊ भूमि — २X कोलैटरल सुरक्षा एवं चारा मॉडल',
      en: 'Project 7: 50-Acre Agricultural Land — 2X Collateral Pool & Raw Feedstock',
    },
    subtitle: {
      mr: '५० एकर प्लॉट (मूल्यांकन ₹२० लाख/एकर = ₹१० कोटी) • पुढील १२० दिवसांत नोंदणीकृत गहाणखत व ७/१२ बोजा',
      hi: '५० एकड़ प्लॉट (मूल्यांकन ₹२० लाख/एकड़ = ₹१० करोड़) • १२० दिनों में रजिस्टर्ड बंधक व ७/१२ बोझा',
      en: '50-Acre Land Pool (Valuation ₹20L/Acre = ₹10 Cr) • Registered Mortgage & 7/12 Boza within 120 Days',
    },
    location: {
      mr: 'मु. पो. माजगाव, ता. पाटण, जि. सातारा (५ एकर) आणि सातारा जिल्हा कृषी परिसर (५० एकर राखीव तारण प्लॉट)',
      hi: 'मु. पो. माजगाव, ता. पाटण, जि. सातारा (५ एकड़) एवं सातारा जिला कृषि क्षेत्र (५० एकड़ तारण प्लॉट)',
      en: 'Post Majgaon, Tal. Patan, Dist. Satara (5 Acres) & Satara District Agro Belt (50-Acre Collateral Pool)',
    },
    capex: '₹१० कोटी तारण क्षमता',
    revenue: 'वार्षिक ₹८४.२५ लाख बचत • ७ वर्षांत ₹५.९० कोटी एकूण मूल्य',
    capacity: {
      mr: '५० एकर (२५ एकर सुपर नेपियर + १५ एकर बांबू + १० एकर मका/ऊस)',
      hi: '५० एकड़ (२५ एकड़ नेपियर + १५ एकड़ बांस + १० एकड़ फसलें)',
      en: '50 Acres (25 Ac Super Napier + 15 Ac Industrial Bamboo + 10 Ac Rotation)',
    },
    ebitda: '२X कायदेशीर तारण सुरक्षा (१००% मुद्दल सुरक्षित)',
    legalNotice: {
      mr: 'अधिकृत तारण हमी: हा ५० एकर शेतजमीन प्लॉट (मूल्यांकन ₹२० लाख/एकर) गुंतवणूकदारांच्या पैशांना २X कायदेशीर तारण (Collateral) म्हणून देण्यास राखीव आहे. गुंतवणूक प्रक्रिया पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक कार्यालयात नोंदणीकृत गहाणखत (Registered Mortgage) व ७/१२ वर बोजा नोंद अधिकृतरीत्या करून दिली जाते.',
      hi: 'आधिकारिक तारण गारंटी: यह ५० एकड़ कृषि भूमि (मूल्यांकन ₹२० लाख/एकड़) निवेशकों की पूंजी को २X कानूनी तारण (Collateral) के रूप में देने हेतु आरक्षित है। निवेश पूरा होने के १२० दिनों में सब-रजिस्ट्रार कार्यालय में पंजीकृत बंधकनामा एवं ७/१२ पर बोझा दर्ज कराया जाता है।',
      en: 'Official Collateral Guarantee: This 50-Acre agricultural land pool (valued at ₹20 Lakh/Acre) is legally reserved to provide 2X collateral security for investor capital. Within 120 days post-investment, an official Simple Mortgage is registered before the Sub-Registrar and permanently entered on the Village Form 7/12 revenue ledger.',
    },
    summary: {
      mr: 'गुंतवणूकदाराच्या पैशांना १००% सुरक्षित ठेवणारी आणि स्वतःच्या सर्व प्रकल्पांना कच्चा माल पुरवणारी ५० एकर सुपीक शेतजमीन. येथे २५ एकर सुपर नेपियर चारा, १५ एकर बाल्कुआ बांबू आणि १० एकर मका-ऊस लागवड आहे.',
      hi: 'निवेशक की पूंजी को सुरक्षित रखने वाली और सभी परियोजनाओं को कच्चा माल देने वाली ५० एकड़ उपजाऊ भूमि। २५ एकड़ में नेपियर चारा, १५ एकड़ में बांस और १० एकड़ में फसलें उगाई जाती हैं।',
      en: 'The definitive asset that anchors investor security. Provides a statutory 2X collateral backing (@ ₹20L/Acre) while producing 3,000 tons of fodder and 375 tons of bamboo biocoal feedstock annually.',
    },
    overview: {
      mr: 'ही ५० एकर जमीन दोन प्रकारे काम करते: प्रथम, गुंतवणूकदारांच्या प्रत्येक रुपयाला २X मूल्याचे कायदेशीर तारण देते (उदा. ₹१० लाख गुंतवणुकीवर १ एकर जमीन तारण). द्वितीय, स्वतःचा चारा व बांबू तयार झाल्यामुळे गोठ्याचा आणि बायोकोल प्लांटचा कच्च्या मालाचा खर्च ४०% कमी होतो. यामुळे वर्षाला ₹८४.२५ लाख बचत होते.',
      hi: 'यह ५० एकड़ भूमि दोहरे लाभ देती है: पहला, निवेशकों को २X पंजीकृत भूमि सुरक्षा मिलती है। दूसरा, अपना चारा और बायोमास होने से दोनों परियोजनाओं का खर्च ४०% घटता है, जिससे प्रतिवर्ष ₹८४.२५ लाख की बचत होती है।',
      en: 'This 50-acre parcel serves a dual purpose: First, it provides dispute-proof 2X registered mortgage collateral (e.g. ₹10L investment secures 1.0 Acre @ ₹20L/acre). Second, in-house fodder and bamboo feedstock slash dairy and biocoal input costs by 40%, generating ₹84.25 Lakhs in annual economic value.',
    },
    technicalSpecs: [
      { label: { mr: 'तारण मूल्यांकन दर', hi: 'तारण मूल्यांकन दर', en: 'Collateral Valuation' }, value: { mr: '₹२० लाख प्रति एकर (एकूण ५० एकर = ₹१० कोटी)', hi: '₹२० लाख/एकड़ (कुल ₹१० करोड़)', en: '₹20 Lakhs per acre (50 Acres = ₹10 Crores total pool)' } },
      { label: { mr: 'कायदेशीर नोंदणी मुदत', hi: 'पंजीकरण अवधि', en: 'Registration Deadline' }, value: { mr: 'गुंतवणूक पूर्ण झाल्यानंतर पुढील १२० दिवसांत', hi: 'निवेश पूर्ण होने के १२० दिनों में', en: 'Collateral documents registered within 120 days' } },
      { label: { mr: 'सुपर नेपियर उत्पादन', hi: 'नेपियर उत्पादन', en: 'Super Napier Yield' }, value: { mr: '३,००० टन/वर्ष (२५ एकर, ४५ दिवसांचे चक्र)', hi: '३,००० टन/वर्ष (२५ एकड़)', en: '3,000 Tons/year (25 Acres Pakchong-1, 45-day cut cycle)' } },
      { label: { mr: 'बांबू बायोमास उत्पादन', hi: 'बांस उत्पादन', en: 'Bamboo Production' }, value: { mr: '३७५ टन बायोमास/वर्ष (६,००० झाडे, १५ एकर)', hi: '३७५ टन बायोमास/वर्ष (१५ एकड़)', en: '375 Tons biomass/year (6,000 Bambusa Balcooa plants)' } },
    ],
    circularInput: {
      mr: 'HTC बायोकोल प्रकल्पाचे द्रव सेंद्रिय खत व गांडूळ खत + बारमाही कालवा पाणी हक्क.',
      hi: 'HTC प्लांट की जैविक खाद + बारहमासी नहर जल।',
      en: 'Organic NPK liquid fertilizer from HTC plant + perennial canal irrigation rights.',
    },
    circularOutput: {
      mr: 'गोठ्यासाठी ३,००० टन प्रथिनांचा चारा + बायोकोलसाठी ३७५ टन जड बायोमास + गुंतवणूकदारांना २X तारण.',
      hi: 'गोशाला हेतु हरा चारा + बायोकोल हेतु बायोमास + निवेशकों को २X भूमि तारण।',
      en: '3,000 Tons green fodder for 200 cows + 375 tons bamboo for biocoal + 2X mortgage security.',
    },
    highlights: {
      mr: [
        '५० एकर प्लॉट @ ₹२० लाख प्रति एकर — गुंतवणूकदारांसाठी २X कोलॅटरल राखीव',
        'गुंतवणूक प्रक्रिया पूर्ण झाल्यानंतर पुढील १२० दिवसांत दुय्यम निबंधक नोंदणीकृत गहाणखत',
        'गाव नमुना ७/१२ च्या इतर अधिकार रकान्यात गुंतवणूकदाराच्या नावे अधिकृत बोजा नोंद',
        'वार्षिक ₹८४.२५ लाख बचत (७ वर्षांत ₹५.९० कोटी एकूण आर्थिक मूल्य)',
      ],
      hi: [
        '५० एकड़ प्लॉट @ ₹२० लाख प्रति एकड़ — निवेशकों हेतु २X कोलैटरल आरक्षित',
        'निवेश पूरा होने के १२० दिनों में सब-रजिस्ट्रार कार्यालय में रजिस्टर्ड बंधकनामा',
        'गांव नमूना ७/१२ के अन्य अधिकार कॉलम में निवेशक के नाम पर आधिकारिक बोझा',
        'प्रतिवर्ष ₹८४.२५ लाख की बचत (७ वर्षों में ₹५.९० करोड़ संचयी लाभ)',
      ],
      en: [
        '50-Acre parcel @ ₹20 Lakhs/Acre — strictly reserved as 2X collateral pool',
        'Simple mortgage registered before Sub-Registrar within 120 days post-investment',
        'Permanent investor lien recorded on certified Village Form 7/12 revenue ledger',
        'Generates ₹84.25 Lakhs annual feed/fuel savings (₹5.90 Crores over 7 years)',
      ],
    },
    galleryImages: [
      {
        url: '/images/showcase/super_napier_farm.jpg',
        caption: {
          mr: '२५ एकर सुपर नेपियर चारा पट्टा (दर ४५ दिवसांनी कापणी)',
          hi: '२५ एकड़ सुपर नेपियर हरा चारा (हर ४५ दिन में कटाई)',
          en: '25-Acre Super Napier Fodder Estate (45-Day Harvest Cycles)',
        },
      },
      {
        url: '/images/showcase/bamboo_plantation_balcooa.jpg',
        caption: {
          mr: '१५ एकर बाल्कुआ बांबू लागवड (४० TPD बायोकोल प्रकल्पासाठी)',
          hi: '१५ एकड़ बालकुआ बांस रोपण (४० TPD बायोकोल संयंत्र हेतु)',
          en: '15-Acre Bambusa Balcooa Agroforestry for 40 TPD HTC Biocoal',
        },
      },
    ],
    milestones: [
      { timeline: 'दिवस १–३०', title: { mr: '३० वर्षांचा सर्च रिपोर्ट', hi: 'सर्च रिपोर्ट', en: 'Title Audit' }, desc: { mr: 'सातारा जिल्हा न्यायालय वकिलांमार्फत निर्वेध प्रमाणपत्र (NEC).', hi: 'वकीलों द्वारा ३० वर्षीय सर्च रिपोर्ट पूर्ण।', en: 'Satara District Court advocate clears 30-year NEC.' } },
      { timeline: 'दिवस ३१–९०', title: { mr: 'दुय्यम निबंधक नोंदणी', hi: 'उपनिबंधक रजिस्ट्री', en: 'Sub-Registrar Deed' }, desc: { mr: 'बायोमेट्रिक ठसे व छायाचित्रांसह गहाणखत दस्त नोंदणी.', hi: 'बायोमेट्रिक सत्यापन के साथ बंधक रजिस्ट्री।', en: 'Biometric execution of simple mortgage in Satara.' } },
      { timeline: 'दिवस ९१–१२०', title: { mr: '७/१२ बोजा उतारा वितरण', hi: '७/१२ बोझा प्रविष्टि', en: 'Certified 7/12 Delivery' }, desc: { mr: 'तलाठी फेरफार नोंद व प्रमाणित ७/१२ उतारा गुंतवणूकदाराला सुपूर्द.', hi: 'तलाठी फेरफार और प्रमाणित ७/१२ निवेशक को वितरण।', en: 'Talathi mutation order and delivery of certified 7/12 extract.' } },
    ],
  },
];
