// Parsers for phonebook exports (.vcf) and spreadsheets (.csv).
// Handles Android/iPhone/Google Contacts vCard 2.1, 3.0 and 4.0 files.

export interface ImportedContact {
  name: string;
  phone: string; // 10-digit Indian mobile
  area?: string;
}

/** Normalises a phone number to a 10-digit Indian mobile, or '' if it isn't one. */
export function toIndianMobile(raw: string): string {
  let digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('091')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}

/** Reads a file as text, detecting UTF-16 exports (some phones save contacts that way). */
export async function readTextFile(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
  return new TextDecoder('utf-8').decode(buf).replace(/^﻿/, '');
}

function decodeQuotedPrintable(value: string, charset: string): string {
  const bytes: number[] = [];
  const clean = value.replace(/=\r?\n/g, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '=' && /^[0-9A-F]{2}$/i.test(clean.slice(i + 1, i + 3))) {
      bytes.push(parseInt(clean.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(ch.charCodeAt(0) & 0xff);
    }
  }
  try {
    return new TextDecoder(charset || 'utf-8').decode(new Uint8Array(bytes));
  } catch {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  }
}

const unescapeVcard = (v: string) =>
  v.replace(/\\n/gi, ' ').replace(/\\([,;:\\])/g, '$1').replace(/\s+/g, ' ').trim();

interface VcfLine {
  key: string; // property name without group prefix, upper-case (FN, N, TEL…)
  params: string; // raw parameter text, upper-case
  value: string;
}

function unfold(text: string): string[] {
  const raw = text.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  for (const line of raw) {
    const prev = out.length - 1;
    // vCard folding: continuation lines start with a space or tab.
    if (prev >= 0 && /^[ \t]/.test(line)) {
      out[prev] += line.slice(1);
    } else if (prev >= 0 && /ENCODING=QUOTED-PRINTABLE/i.test(out[prev]) && out[prev].endsWith('=')) {
      // vCard 2.1 quoted-printable soft line break.
      out[prev] = out[prev].slice(0, -1) + line;
    } else {
      out.push(line);
    }
  }
  return out;
}

function parseLine(line: string): VcfLine | null {
  const colon = line.indexOf(':');
  if (colon < 1) return null;
  const head = line.slice(0, colon);
  const [nameWithGroup, ...paramParts] = head.split(';');
  const key = nameWithGroup.split('.').pop()!.toUpperCase();
  const params = paramParts.join(';').toUpperCase();
  let value = line.slice(colon + 1);
  if (params.includes('QUOTED-PRINTABLE')) {
    const charset = /CHARSET=([^;]+)/.exec(params)?.[1] || 'utf-8';
    value = decodeQuotedPrintable(value, charset.toLowerCase());
  } else if (/ENCODING=(B|BASE64)/.test(params) && key !== 'PHOTO') {
    try {
      value = new TextDecoder('utf-8').decode(Uint8Array.from(atob(value), (c) => c.charCodeAt(0)));
    } catch {}
  }
  return { key, params, value };
}

export function parseVcf(text: string): ImportedContact[] {
  const contacts: ImportedContact[] = [];
  let card: VcfLine[] | null = null;

  for (const raw of unfold(text)) {
    const line = raw.trim();
    if (/^BEGIN:VCARD$/i.test(line)) {
      card = [];
      continue;
    }
    if (/^END:VCARD$/i.test(line)) {
      if (card) {
        const fn = card.find((l) => l.key === 'FN')?.value;
        const n = card.find((l) => l.key === 'N')?.value;
        const nName = n
          ? n.split(';').slice(0, 3).reverse().filter(Boolean).join(' ') // Given Middle Family
          : '';
        const org = card.find((l) => l.key === 'ORG')?.value?.split(';')[0];
        const name = unescapeVcard(fn || nName || org || '');

        // Prefer a number marked as mobile/cell, then any valid Indian mobile.
        const tels = card.filter((l) => l.key === 'TEL');
        const ordered = [
          ...tels.filter((t) => /CELL|MOBILE|PREF/.test(t.params)),
          ...tels.filter((t) => !/CELL|MOBILE|PREF/.test(t.params)),
        ];
        const seen = new Set<string>();
        for (const tel of ordered) {
          const phone = toIndianMobile(tel.value.replace(/^tel:/i, ''));
          if (phone && !seen.has(phone)) {
            seen.add(phone);
            contacts.push({ name, phone });
            break; // one lead per contact card
          }
        }
      }
      card = null;
      continue;
    }
    if (card) {
      const parsed = parseLine(raw);
      if (parsed) card.push(parsed);
    }
  }
  return contacts;
}

/** Splits one CSV row, respecting quoted fields that contain commas. */
function splitCsvRow(row: string, sep: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (quoted) {
      if (ch === '"' && row[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      cells.push(cell.trim());
      cell = '';
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

export function parseCsv(text: string): ImportedContact[] {
  const rows = text.replace(/\r\n?/g, '\n').split('\n').filter((r) => r.trim());
  if (!rows.length) return [];
  const sep = (rows[0].match(/;/g)?.length || 0) > (rows[0].match(/,/g)?.length || 0) ? ';' : ',';
  const header = splitCsvRow(rows[0], sep).map((h) => h.toLowerCase());
  const hasHeader = header.some((h) => /name|phone|mobile|number|contact|area|society/.test(h));
  const col = (re: RegExp) => (hasHeader ? header.findIndex((h) => re.test(h)) : -1);
  const nameCol = col(/name/);
  const phoneCol = col(/phone|mobile|number|contact/);
  const areaCol = col(/area|society|address|locality|village/);

  const contacts: ImportedContact[] = [];
  for (const row of rows.slice(hasHeader ? 1 : 0)) {
    const cells = splitCsvRow(row, sep);
    let phone = phoneCol >= 0 ? toIndianMobile(cells[phoneCol] || '') : '';
    if (!phone) {
      for (const cell of cells) {
        phone = toIndianMobile(cell);
        if (phone) break;
      }
    }
    if (!phone) continue;
    const textCells = cells.filter((c) => c && !toIndianMobile(c) && /[^\d\s+()-]/.test(c));
    const name = (nameCol >= 0 ? cells[nameCol] : textCells[0]) || '';
    const area = (areaCol >= 0 ? cells[areaCol] : textCells[1]) || '';
    contacts.push({ name: name.trim(), phone, area: area.trim() });
  }
  return contacts;
}

/** Removes duplicates inside the file and numbers that are already leads. */
export function dedupeContacts(list: ImportedContact[], existingPhones: Iterable<string>) {
  const taken = new Set(Array.from(existingPhones, (p) => toIndianMobile(p) || p));
  const fresh: ImportedContact[] = [];
  let skipped = 0;
  for (const c of list) {
    if (taken.has(c.phone)) {
      skipped++;
      continue;
    }
    taken.add(c.phone);
    fresh.push(c);
  }
  return { fresh, skipped };
}
