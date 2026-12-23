// The WhatsApp messages a Business Associate sends.
// Layout: short blocks with a blank line between them, the link alone on its line,
// and *text* shows as bold in WhatsApp. {name} is filled in for each contact.

export type TemplateKey = 'milk' | 'fpc' | 'investor' | 'gdbiogas' | 'tourism' | 'short' | 'english';

export interface MessageSender {
  /** Referral link to the ordering app. */
  link: string;
  code: string;
  name: string;
  phone: string;
}

/** Offered when sending to many contacts at once. The investor message is left out: mass invitations to invest need legal advice. */
export const BULK_TEMPLATES: [TemplateKey, string][] = [
  ['milk', '🥛 दूध ग्राहक'],
  ['short', '⚡ थोडक्यात'],
  ['english', '🇬🇧 English'],
  ['fpc', '🌾 FPC सभासद'],
  ['gdbiogas', '⚡ GDBIOGAS BA'],
  ['tourism', '🌿 कृषी पर्यटन'],
];

const blocks = (...parts: string[]) => parts.filter(Boolean).join('\n\n');
const lines = (...parts: string[]) => parts.filter(Boolean).join('\n');

const GREETING = '*नमस्कार {name} जी!* 🙏';

function template(key: Exclude<TemplateKey, 'investor'>, s: MessageSender): string {
  switch (key) {
    case 'milk':
      return blocks(
        GREETING,
        lines(
          '*GD Dairy, सातारा* 🥛',
          'थेट साताऱ्यातील शेतकऱ्यांकडून शुद्ध व ताजे गाई-म्हशीचे दूध, तुमच्या दारात.',
          'रोज सकाळी ६ ते ९ वाजता घरपोच सेवा.'
        ),
        lines('*१ महिन्याचा प्लॅन सुरू करा:*', s.link),
        `Business Associate Code: *${s.code}*`
      );
    case 'short':
      return blocks(
        GREETING,
        lines('*GD Dairy, सातारा: १ महिन्याची खास ऑफर* 🥛', 'रोज सकाळी ६ ते ९ शुद्ध दूध थेट घरी.'),
        lines('*प्लॅन सुरू करा:*', s.link),
        `कोड: *${s.code}*`
      );
    case 'english':
      return blocks(
        '*Hello {name}!* 👋',
        lines(
          '*Pure farm-fresh milk delivery in Satara* 🥛',
          '100% pure Cow, Buffalo and Desi A2 milk, delivered to your doorstep every morning.'
        ),
        lines('*Start your 1-month plan:*', s.link),
        `Referral code: *${s.code}*`,
        'GD Dairy · Satara'
      );
    case 'fpc':
      return blocks(
        GREETING,
        '*GD Gramshakti Farmer Producer Company (FPC)* 🌾',
        'सातारा जिल्ह्यातील शेतकऱ्यांसाठी आधुनिक शेती, प्रक्रिया उद्योग व दुग्धव्यवसायातून समृद्धी देणारी शेतकरी उत्पादक कंपनी.',
        lines('*केवळ ₹१०० ठेव शुल्कात (Deposit Fee) सभासद व्हा:*', `https://gddairy.in/fpc?ref=${s.code}`),
        `Business Associate Code: *${s.code}*`
      );
    case 'gdbiogas':
      return blocks(
        GREETING,
        '*व्यवसाय संधी* ⚡',
        'गावोगावी बायो-कोल (HTC), ग्रीन एनर्जी, सीएनजी पंप व ईव्ही चार्जिंग स्टेशन विस्तारासाठी *GDBIOGAS Business Associate* नियुक्ती.',
        lines('• Security Deposit: Variable ₹५ लाख आणि अधिक', '• आकर्षक मासिक उत्पन्न व कमिशन'),
        lines('*प्रकल्प सादरीकरण पहा:*', `https://gddairy.in/gdbiogas?ref=${s.code}`),
        'GD Group · GDBIOGAS Satara'
      );
    case 'tourism':
      return blocks(
        GREETING,
        '*सातारा निसर्गरम्य कृषी पर्यटन व होमस्टे बुकिंग* 🌿',
        'GD Gramshakti तर्फे अस्सल ग्रामीण शेती अनुभव, निसर्गरम्य कॉटेजेस, स्वच्छ होमस्टे व अस्सल चुलीवरचे जेवण (ओपन किचन).',
        lines(
          '*कौटुंबिक सुट्टी किंवा वीकेंड बुकिंगसाठी आजच संपर्क करा:*',
          s.phone ? `${s.name}: +91 ${s.phone}` : '',
          `https://gddairy.in/app?ref=${s.code}`
        ),
        `Business Associate Code: *${s.code}*`
      );
  }
}

// The investor messages promise no return and no bank guarantee. Do not add either without legal advice.
const investorGeneral = (s: MessageSender) =>
  blocks(
    '*गुंतवणूक संधी, GD Group सातारा* 📈',
    'कृषी जमीन व हाय-टेक बायो-कोल / डेअरी प्रकल्प गुंतवणूक.',
    lines('• कायदेशीर जमिनीची सुरक्षितता', '• कर सवलत लागू (Tax Concession Applies)'),
    lines('*संपूर्ण प्रकल्प सादरीकरण व इन्व्हेस्टर डेक पहा:*', `https://gddairy.in/invest?ref=${s.code}`),
    lines(`अधिक माहितीसाठी संपर्क: ${s.name} (+91 ${s.phone})`, 'GD Group · Satara')
  );

const investorForContact = (s: MessageSender) =>
  blocks(
    GREETING,
    lines('*GD Group: कृषी जमीन व हाय-टेक प्रकल्प गुंतवणूक* 📈', 'कर सवलत लागू.'),
    lines('*इन्व्हेस्टर डेक येथे अभ्यासा:*', `https://gddairy.in/invest?ref=${s.code}`)
  );

/** A contact imported without a name is saved as "Contact 4821" or "Customer 4821". */
export function greetingName(name = ''): string {
  const clean = name.replace(/[*_~`{}]/g, '').replace(/\s+/g, ' ').trim();
  return /^(Contact|Customer) \d{4}$/.test(clean) ? '' : clean;
}

/** Fills {name}. Without a name the greeting is just "नमस्कार!" or "Hello!". */
export function personalise(text: string, contactName?: string): string {
  const name = greetingName(contactName);
  if (!name) return text.replace(/ ?\{name\}( जी)?/g, '');
  const hasJi = /(^| )(जी|ji)$/i.test(name);
  return text.replace(/\{name\}( जी)?/g, (_, ji?: string) => name + (ji && !hasJi ? ji : ''));
}

/** The standard message with {name} still in it. */
function standardTemplate(key: TemplateKey, s: MessageSender): string {
  return key === 'investor' ? investorGeneral(s) : template(key, s);
}

/** The message with {name} still in it, for sending to many contacts. `saved` is the associate's own wording, if any. */
export function messageTemplate(key: TemplateKey, s: MessageSender, saved?: string): string {
  return saved ? fillSaved(saved, s) : standardTemplate(key, s);
}

/** The standard message for one contact (or a general share), ignoring anything the associate saved. */
export function standardMessage(key: TemplateKey, s: MessageSender, contactName?: string): string {
  if (key === 'investor') {
    return contactName === undefined ? investorGeneral(s) : personalise(investorForContact(s), contactName);
  }
  return personalise(template(key, s), contactName);
}

/** The finished message for one contact, or for a general share when no name is given. */
export function buildMessage(key: TemplateKey, s: MessageSender, contactName?: string, saved?: string): string {
  return saved ? personalise(fillSaved(saved, s), contactName) : standardMessage(key, s, contactName);
}

// ─── The associate's own wording ───────────────────────────────────────────────
// When an associate edits a message it is kept on this device, one text per message type, and
// used the next time. It is kept as a template: {link} and {code} stand for the associate's own
// link and code, and {name} for the contact's name, so one saved text suits every contact.

export type SavedMessages = Partial<Record<TemplateKey, string>>;

const SAVED_KEYS: TemplateKey[] = ['milk', 'fpc', 'investor', 'gdbiogas', 'tourism', 'short', 'english'];
const savedStoreKey = (staffId: string) => `gddairy_sharemsgs_${staffId}`;

function fillSaved(text: string, s: MessageSender): string {
  return text.split('{link}').join(s.link).split('{code}').join(s.code);
}

/** The associate's saved messages on this device. */
export function loadSavedMessages(staffId: string): SavedMessages {
  try {
    const raw = JSON.parse(localStorage.getItem(savedStoreKey(staffId)) || '{}');
    const out: SavedMessages = {};
    for (const key of SAVED_KEYS) if (typeof raw?.[key] === 'string' && raw[key].trim()) out[key] = raw[key];
    return out;
  } catch {
    return {};
  }
}

/** Keeps (or, with null, forgets) one saved message. Returns the full set now saved. */
export function rememberMessage(staffId: string, key: TemplateKey, text: string | null): SavedMessages {
  const all = loadSavedMessages(staffId);
  if (text && text.trim()) all[key] = text;
  else delete all[key];
  try {
    if (Object.keys(all).length) localStorage.setItem(savedStoreKey(staffId), JSON.stringify(all));
    else localStorage.removeItem(savedStoreKey(staffId));
  } catch {
    // Storage is full or blocked: the message still works for this send, it is just not kept.
  }
  return all;
}

/**
 * Turns the text the associate sees back into a template to keep.
 * `shown` is that text. `current` is the template it came from, with {name} in it.
 * `contactName` is who the shown text was written for, if anyone. `raw` means the text still
 * has {name} typed in it (the many-contacts window), so no name needs putting back.
 */
export function toSavedTemplate(
  shown: string,
  s: MessageSender,
  current: string,
  contactName?: string,
  raw = false
): string {
  let t = shown.replace(/\r\n/g, '\n');
  if (!raw) {
    const firstTpl = current.split('\n')[0];
    const firstShown = personalise(firstTpl, contactName);
    if (firstTpl.includes('{name}') && t.split('\n')[0] === firstShown) {
      // The greeting was left alone: put its {name} back.
      t = firstTpl + t.slice(firstShown.length);
    } else {
      const name = greetingName(contactName);
      if (name) {
        try {
          const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'gu'), '{name}');
        } catch {
          // An old browser without this pattern support: the name stays as typed.
        }
      }
    }
  }
  if (s.link) t = t.split(s.link).join('{link}');
  if (s.code.length >= 3) t = t.split(s.code).join('{code}');
  return t;
}

export function productMessage(
  product: { mr: string; name: string; price: number | string; unit: string },
  s: MessageSender
): string {
  return blocks(
    '*GD Dairy, सातारा* 🥛',
    lines(`*${product.mr}* (${product.name})`, `₹${product.price} / ${product.unit}`),
    lines('*ऑर्डर करा:*', s.link),
    `Referral code: *${s.code}*`
  );
}
