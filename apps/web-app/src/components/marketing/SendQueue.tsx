'use client';

// Sends one message to a list of contacts, one chat at a time. Each tap opens the next chat with
// the message typed in; the associate presses Send in WhatsApp. Nothing is clicked or sent for them.

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, SkipForward, X } from 'lucide-react';
import { toIndianMobile } from '@/lib/contactImport';
import { MarketingLead } from '@/lib/models';
import { WhatsAppTarget, whatsappLink } from '@/lib/whatsapp';
import {
  BULK_TEMPLATES,
  MessageSender,
  SavedMessages,
  TemplateKey,
  greetingName,
  loadSavedMessages,
  messageTemplate,
  personalise,
  rememberMessage,
  toSavedTemplate,
} from './messages';

export interface SavedQueue {
  /** Contact ids in sending order. */
  ids: string[];
  /** Position of the next contact. */
  index: number;
  /** Message with {name} in it. */
  text: string;
  result: Record<string, 'opened' | 'skipped'>;
}

const queueKey = (staffId: string) => `gddairy_sendqueue_${staffId}`;
const TARGET_KEY = 'gddairy_wa_target';

/** The unfinished list kept on this device, if there is one. */
export function loadQueue(staffId: string): SavedQueue | null {
  try {
    const q = JSON.parse(localStorage.getItem(queueKey(staffId)) || 'null') as SavedQueue | null;
    return q && Array.isArray(q.ids) && q.index < q.ids.length ? q : null;
  } catch {
    return null;
  }
}

export function saveQueue(staffId: string, q: SavedQueue | null) {
  try {
    if (q && q.index < q.ids.length) localStorage.setItem(queueKey(staffId), JSON.stringify(q));
    else localStorage.removeItem(queueKey(staffId));
  } catch {
    // Storage is full or blocked: sending still works, only resuming after a reload is lost.
  }
}

const isPhone = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** The message roughly as WhatsApp shows it, with *bold* applied. */
function Bubble({ text }: { text: string }) {
  return (
    <div className="rounded-2xl rounded-tl-sm bg-[#E7F8DB] border border-[#CBE8B8] p-3 text-[13px] leading-relaxed text-[#111B21] whitespace-pre-wrap break-words">
      {text.split(/(\*[^*\n]+\*)/g).map((part, i) =>
        /^\*[^*\n]+\*$/.test(part) ? <strong key={i}>{part.slice(1, -1)}</strong> : part
      )}
    </div>
  );
}

interface SendQueueProps {
  staffId: string;
  sender: MessageSender;
  /** Every contact currently loaded, used to look up the queue's ids. */
  leads: MarketingLead[];
  /** Contacts picked for a new list. */
  ids: string[];
  /** Set when continuing an unfinished list. */
  resume: SavedQueue | null;
  onOpened: (lead: MarketingLead) => void;
  onClose: (started: boolean) => void;
}

export default function SendQueue({ staffId, sender, leads, ids, resume, onOpened, onClose }: SendQueueProps) {
  const [queue, setQueue] = useState<SavedQueue | null>(resume);
  const [templateKey, setTemplateKey] = useState<TemplateKey>('milk');
  // The associate's own wording from earlier, kept on this device.
  const [saved, setSaved] = useState<SavedMessages>(() => loadSavedMessages(staffId));
  const [draft, setDraft] = useState(() => messageTemplate('milk', sender, loadSavedMessages(staffId).milk));
  const [onAPhone] = useState(isPhone);
  const [target, setTarget] = useState<WhatsAppTarget>(() => {
    if (isPhone()) return 'app';
    try {
      return localStorage.getItem(TARGET_KEY) === 'desktop' ? 'desktop' : 'web';
    } catch {
      return 'web';
    }
  });
  // A second tap lands on whatever replaced the button just tapped, so taps are ignored for a moment
  // after this window opens, after Start or Continue, and after each chat is opened.
  const openedAt = useRef(Date.now());
  const lastTap = useRef(resume ? Date.now() : 0);

  useEffect(() => {
    if (queue) saveQueue(staffId, queue);
  }, [queue, staffId]);

  const byId = new Map(leads.map((l) => [l.id, l]));
  const total = queue ? queue.ids.length : ids.length;
  const done = !!queue && queue.index >= total;
  const current = queue && !done ? byId.get(queue.ids[queue.index]) : undefined;
  // Deleted, or the number marked "Declined" since the list was made: never open their chat.
  const declined = new Set(
    leads.filter((l) => l.status === 'NOT_INTERESTED').map((l) => toIndianMobile(l.customerPhone))
  );
  const unreachable = (lead?: MarketingLead) => !lead || declined.has(toIndianMobile(lead.customerPhone));
  const gone = !!queue && !done && unreachable(current);
  // Where Back goes: the nearest earlier contact who can still be messaged.
  let previous = queue ? queue.index - 1 : -1;
  while (queue && previous >= 0 && unreachable(byId.get(queue.ids[previous]))) previous--;

  const advance = (id: string, how: 'opened' | 'skipped') =>
    setQueue((q) =>
      q && q.ids[q.index] === id
        ? // A chat that was opened stays "opened", even if it is skipped past after going Back.
          { ...q, index: q.index + 1, result: { ...q.result, [id]: q.result[id] === 'opened' ? 'opened' : how } }
        : q
    );

  useEffect(() => {
    if (gone && leads.length && queue) advance(queue.ids[queue.index], 'skipped');
  });

  const chooseTemplate = (key: TemplateKey) => {
    setTemplateKey(key);
    setDraft(messageTemplate(key, sender, saved[key]));
  };

  // Keep what the associate types for next time. {name} stays in the text, so it suits every contact.
  const editDraft = (text: string) => {
    setDraft(text);
    if (text === messageTemplate(templateKey, sender)) setSaved(rememberMessage(staffId, templateKey, null));
    else setSaved(rememberMessage(staffId, templateKey, toSavedTemplate(text, sender, '', undefined, true)));
  };

  const resetDraft = () => {
    setSaved(rememberMessage(staffId, templateKey, null));
    setDraft(messageTemplate(templateKey, sender));
  };

  const chooseTarget = (value: WhatsAppTarget) => {
    setTarget(value);
    try {
      localStorage.setItem(TARGET_KEY, value);
    } catch {}
  };

  /** False for the second tap of a double tap; otherwise notes the tap. */
  const accept = (gap = 400) => {
    if (Date.now() - lastTap.current < gap) return false;
    lastTap.current = Date.now();
    return true;
  };

  const handleOpen = (e: React.MouseEvent, lead: MarketingLead) => {
    // A double click must not open two chats.
    if (!accept(700)) {
      e.preventDefault();
      return;
    }
    // Move on only after the browser has followed this link.
    setTimeout(() => {
      onOpened(lead);
      advance(lead.id, 'opened');
    }, 0);
  };

  const count = (how: 'opened' | 'skipped') =>
    queue ? Object.values(queue.result).filter((r) => r === how).length : 0;

  const first = byId.get(ids[0]);
  const shortName = (lead: MarketingLead) => greetingName(lead.customerName).split(' ')[0] || lead.customerPhone;

  // Computers only. Shown before and during sending, in case one choice does not open anything.
  const targetChooser = !onAPhone && (
    <fieldset className="border border-[#E7E2CE] rounded-xl p-3 space-y-1.5 text-xs text-[#0C2B1C]">
      <legend className="px-1 font-bold">Open chats in</legend>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="radio" name="wa-target" checked={target === 'web'} onChange={() => chooseTarget('web')} />
        <span>WhatsApp Web (a new tab for each contact)</span>
      </label>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="radio" name="wa-target" checked={target === 'desktop'} onChange={() => chooseTarget('desktop')} />
        <span>WhatsApp app on this computer (no extra tabs)</span>
      </label>
    </fieldset>
  );

  const sending = !!queue && !done && !!current && !gone;
  const href = sending
    ? whatsappLink(personalise(queue.text, current.customerName), current.customerPhone, target)
    : '';
  const plainButton =
    'flex items-center justify-center gap-1 py-2.5 rounded-xl border border-[#DDD7C0] text-xs font-bold text-[#0C2B1C] cursor-pointer disabled:opacity-40';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Send on WhatsApp"
        className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl border border-[#E7E2CE] max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-[#F0EBD8]">
          <h3 className="text-base sm:text-lg font-extrabold text-[#0C2B1C]" aria-live="polite">
            {done
              ? 'Finished'
              : queue
              ? `Contact ${queue.index + 1} of ${total}`
              : `Send to ${total} contact${total === 1 ? '' : 's'}`}
          </h3>
          <button
            type="button"
            onClick={() => onClose(!!queue)}
            aria-label="Close"
            className="text-gray-500 hover:text-gray-700 bg-transparent border-none cursor-pointer p-1.5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-3.5">
          {!queue && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {BULK_TEMPLATES.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => chooseTemplate(key)}
                    aria-pressed={templateKey === key}
                    className={`px-2 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      templateKey === key
                        ? 'bg-[#0B5E2C] text-white border-[#0B5E2C]'
                        : 'bg-[#F5F2E4] text-[#0C2B1C] border-[#DDD7C0]'
                    }`}
                  >
                    {label}
                    {saved[key] ? ' ✎' : ''}
                  </button>
                ))}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs text-[#5E6D62]">
                  Message. <strong>{'{name}'}</strong> becomes each contact&apos;s name.
                </span>
                <textarea
                  rows={7}
                  value={draft}
                  onChange={(e) => editDraft(e.target.value)}
                  className="w-full p-3 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-[13px] text-[#0C2B1C] leading-relaxed resize-y"
                />
              </label>
              <div className="flex items-center justify-between gap-3 text-[11px] text-[#5E6D62]">
                <span aria-live="polite">
                  {saved[templateKey]
                    ? '✎ तुमचा मजकूर या फोनवर सेव्ह आहे. Your edit is saved on this phone.'
                    : 'बदल केल्यास तो या फोनवर सेव्ह होईल. Edits are saved for next time.'}
                </span>
                {saved[templateKey] && (
                  <button
                    type="button"
                    onClick={resetDraft}
                    className="shrink-0 font-bold text-[#0B5E2C] underline bg-transparent border-none cursor-pointer p-0"
                  >
                    मूळ मजकूर / Reset
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-[#5E6D62]">How the first contact will see it:</span>
                <Bubble text={personalise(draft, first?.customerName)} />
              </div>

              {targetChooser}

              <p className="text-[11px] text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] rounded-xl p-2.5">
                You press Send for each chat yourself. Message only people who agreed to hear from you: many
                identical messages can get your number restricted by WhatsApp.
              </p>
            </>
          )}

          {sending && (
            <>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={queue.index}
                className="h-2 rounded-full bg-[#F0EBD8] overflow-hidden"
              >
                <div className="h-full bg-[#25D366]" style={{ width: `${(queue.index / total) * 100}%` }} />
              </div>

              <div>
                <p className="text-sm font-extrabold text-[#0C2B1C] break-words">{current.customerName}</p>
                <p className="text-xs text-[#5E6D62] font-mono">+91 {current.customerPhone}</p>
                {queue.result[current.id] === 'opened' && (
                  <p className="text-[11px] text-[#92400E] mt-0.5">This chat was already opened once.</p>
                )}
              </div>

              <Bubble text={personalise(queue.text, current.customerName)} />

              {targetChooser}
            </>
          )}

          {queue && !done && !sending && <p className="text-xs text-[#5E6D62]">Loading contacts…</p>}

          {done && (
            <>
              <p className="text-sm text-[#0C2B1C]">
                Chats opened: <strong>{count('opened')}</strong>. Skipped: <strong>{count('skipped')}</strong>.
              </p>
              <p className="text-xs text-[#5E6D62]">
                A chat that was opened is not always a message sent. Check WhatsApp for anything still unsent.
              </p>
            </>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#F0EBD8] space-y-2">
          {!queue && (
            <button
              type="button"
              disabled={!draft.trim()}
              onClick={() => {
                if (Date.now() - openedAt.current < 600) return;
                lastTap.current = Date.now();
                setQueue({ ids, index: 0, text: draft, result: {} });
              }}
              className="w-full py-3 rounded-xl bg-[#0B5E2C] text-white text-sm font-bold border-none cursor-pointer disabled:opacity-50"
            >
              Start
            </button>
          )}

          {sending && (
            <>
              <a
                key={current.id}
                href={href}
                target={target === 'desktop' ? undefined : '_blank'}
                rel="noopener noreferrer"
                onClick={(e) => handleOpen(e, current)}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white text-base font-extrabold no-underline shadow-md"
              >
                <MessageCircle className="w-5 h-5" />
                <span className="truncate">Open chat with {shortName(current)}</span>
              </a>

              <p className="text-[11px] text-[#5E6D62] text-center">
                {target === 'web'
                  ? 'Press Send in WhatsApp, close that tab, then open the next one here.'
                  : target === 'desktop' && href.length > 1900
                  ? 'Long message: if nothing opens, go Back and choose WhatsApp Web.'
                  : 'Press Send in WhatsApp, come back here, then open the next one.'}
              </p>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={previous < 0}
                  onClick={() => accept() && setQueue({ ...queue, index: previous })}
                  className={`${plainButton} bg-[#F5F2E4]`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button type="button" onClick={() => accept() && advance(current.id, 'skipped')} className={`${plainButton} bg-[#F5F2E4]`}>
                  Skip <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => onClose(true)} className={`${plainButton} bg-white`}>
                  Stop for now
                </button>
              </div>
            </>
          )}

          {queue && !sending && (
            <button
              type="button"
              onClick={() => onClose(true)}
              className="w-full py-3 rounded-xl bg-[#0B5E2C] text-white text-sm font-bold border-none cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
