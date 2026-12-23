/**
 * The 10 digits of an Indian mobile number from whatever was typed or pasted:
 * "+91 98765 43210", "919876543210", "09876543210", "98765-43210" all give "9876543210".
 * A 10-digit number that happens to start with 91 is left alone.
 */
export function tenDigits(raw: string): string {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10) digits = digits.replace(/^0+/, ''); // 0 or 00 in front
  if (digits.length >= 12 && digits.startsWith('91')) digits = digits.slice(2); // country code
  return digits.slice(0, 10);
}

/** Longest text a phone box may hold, so a pasted "+91 98765 43210" arrives whole and is tidied by tenDigits. */
export const PHONE_BOX_MAX = 20;
