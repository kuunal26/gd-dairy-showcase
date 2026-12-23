// Links that open a WhatsApp chat with the message already typed. The person still presses Send.
//
// Do not use wa.me for these: its redirect turns emojis, signs such as ✨ and the Marathi joiner
// into "�" (checked 7 December 2026). api.whatsapp.com/send keeps the text as written.

/** 'app': the phone's WhatsApp. 'web': WhatsApp Web. 'desktop': the WhatsApp app on a computer. */
export type WhatsAppTarget = 'app' | 'web' | 'desktop';

export function whatsappLink(message: string, mobile = '', target: WhatsAppTarget = 'app'): string {
  const digits = mobile.replace(/\D/g, '').slice(-10);
  // A name cut off in the middle of an emoji would make encodeURIComponent throw.
  const text = Array.from(message)
    .filter((ch) => !/^[\uD800-\uDFFF]$/.test(ch))
    .join('');
  const query = `${digits ? `phone=91${digits}&` : ''}text=${encodeURIComponent(text)}`;
  if (target === 'web') return `https://web.whatsapp.com/send?${query}`;
  if (target === 'desktop') return `whatsapp://send?${query}`;
  return `https://api.whatsapp.com/send?${query}`;
}
