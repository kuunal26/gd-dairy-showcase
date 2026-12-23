'use client';

import ChangePasswordButton from '@/components/auth/ChangePassword';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Users,
  UserPlus,
  FileSpreadsheet,
  Contact,
  MessageCircle,
  Copy,
  Check,
  Search,
  Filter,
  DollarSign,
  TrendingUp,
  Phone,
  Tag,
  CheckCircle2,
  XCircle,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Trash2,
  QrCode,
  CreditCard,
  RefreshCw,
  AlertCircle,
  Send,
  LogOut,
  X,
  BookOpen,
} from 'lucide-react';
import { MarketingLead, MarketingRegistrationRecord, LeadStatus } from '@/lib/models';
import {
  subscribeMarketingLeads,
  saveMarketingLead,
  updateMarketingLeadStatus,
  bulkImportMarketingLeads,
  deleteMarketingLead,
  subscribeMarketingRegistrationStatus,
  updateMarketingAssociateUpi,
} from '@/lib/staff';
import MarketingOnboardingGate from './MarketingOnboardingGate';
import { ImportedContact, dedupeContacts, parseCsv, parseVcf, readTextFile, toIndianMobile } from '@/lib/contactImport';
import { whatsappLink } from '@/lib/whatsapp';
import SendQueue, { SavedQueue, loadQueue, saveQueue } from './SendQueue';
import {
  MessageSender,
  SavedMessages,
  TemplateKey,
  buildMessage,
  loadSavedMessages,
  messageTemplate,
  productMessage,
  rememberMessage,
  standardMessage,
  toSavedTemplate,
} from './messages';
import {
  INCOME_STREAMS,
  shelfProducts,
  STUDY_MODULES,
  ShareTemplate,
  ShelfProduct,
} from './marketingContent';
import { useCatalogSync } from '@/lib/liveCatalog';

interface MarketingPortalProps {
  currentStaff?: {
    id: string;
    name: string;
    phone: string;
    referralCode?: string;
    upiId?: string;
  };
  onLogout?: () => void;
  onSwitchToCustomer?: () => void;
}

export default function MarketingPortal({
  currentStaff,
  onLogout,
  onSwitchToCustomer,
}: MarketingPortalProps) {
  // The prices shown on the product shelf are the live ones (published from the admin panel).
  useCatalogSync();
  // Staff Identity
  const staff = currentStaff || {
    id: '',
    name: 'Business Associate',
    phone: '',
    referralCode: '',
    upiId: '',
  };

  const referralCode = staff.referralCode || 'GD50';
  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/app?ref=${referralCode}`
      : `https://gddairy.in/app?ref=${referralCode}`;

  // Active View Tab: pipeline, plan, study
  const [activeMainTab, setActiveMainTab] = useState<'pipeline' | 'plan' | 'study'>('pipeline');

  // State: Clean leads (no fake/dummy data)
  const [leads, setLeads] = useState<MarketingLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | LeadStatus>('ALL');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [showVcfModal, setShowVcfModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareTargetLead, setShareTargetLead] = useState<MarketingLead | null>(null);

  // Editable WhatsApp Message State
  const sender: MessageSender = { link: referralLink, code: referralCode, name: staff.name, phone: staff.phone };

  const [customMsg, setCustomMsg] = useState(() => buildMessage('milk', sender));
  const [activeTemplateTab, setActiveTemplateTab] = useState<TemplateKey>('milk');
  // The associate's own wording, kept on this device and used the next time they share.
  const [savedMsgs, setSavedMsgs] = useState<SavedMessages>({});
  // False while the window shows a product message: that one is about one product and is not kept.
  const [keepsEdits, setKeepsEdits] = useState(true);
  useEffect(() => {
    setSavedMsgs(loadSavedMessages(staff.id));
  }, [staff.id]);

  // Sending to many contacts, one chat at a time
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [sendList, setSendList] = useState<{ ids: string[]; resume: SavedQueue | null } | null>(null);
  const [unfinished, setUnfinished] = useState<SavedQueue | null>(null);

  // Form State for One-by-One Lead
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formSociety, setFormSociety] = useState('Market Road');
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<LeadStatus>('NEW');

  // Preview state for file import
  const [previewLeads, setPreviewLeads] = useState<Partial<MarketingLead>[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const csvFileRef = useRef<HTMLInputElement>(null);
  const vcfFileRef = useRef<HTMLInputElement>(null);

  // UPI State
  const [upiId, setUpiId] = useState(staff.upiId || '');
  const [savedUpiMsg, setSavedUpiMsg] = useState(false);

  // First-time Business Associate Terms & ₹50 Cashfree Registration Gate
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [registrationRecord, setRegistrationRecord] = useState<MarketingRegistrationRecord | null>(null);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (typeof window !== 'undefined') {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const cfOrder = urlParams.get('cf_order_id');
        const cfType = urlParams.get('cf_type');
        if (cfOrder && (cfType === 'ba_registration' || cfOrder.startsWith('gd_ba_reg_'))) {
          setVerifyingOrderId(cfOrder);
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch (e) {}
    }

    const unsubOnboarding = subscribeMarketingRegistrationStatus(staff.id, staff.phone, (record) => {
      if (!active) return;
      setRegistrationRecord(record);
      if (record?.upiId) {
        setUpiId(record.upiId);
      }
      setCheckingOnboarding(false);
    });

    return () => {
      active = false;
      unsubOnboarding();
    };
  }, [staff.id, staff.phone]);

  // Real-time Firestore subscription (CLEAN: No dummy data seeded!)
  useEffect(() => {
    // Clear legacy dummy cache if present
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(`gddairy_leads_${staff.id}`);
        if (cached && cached.includes('mktg_lead_01')) {
          localStorage.removeItem(`gddairy_leads_${staff.id}`);
        }
      } catch (e) {}
    }

    const unsub = subscribeMarketingLeads(staff.id, (loadedLeads) => {
      // Filter out any legacy demo records if they existed in firestore
      const clean = (loadedLeads || []).filter(
        (l) => !l.id.startsWith('mktg_lead_01') && !l.id.startsWith('mktg_lead_02') && !l.id.startsWith('mktg_lead_03') && !l.id.startsWith('mktg_lead_04')
      );
      setLeads(clean);
      setLoading(false);
    });

    return () => unsub();
  }, [staff.id]);

  // Key Metrics
  const stats = useMemo(() => {
    const total = leads.length;
    const contacted = leads.filter((l) => l.status === 'CONTACTED').length;
    const converted = leads.filter((l) => l.status === 'CONVERTED' || l.monthlySubscribed).length;
    const notInterested = leads.filter((l) => l.status === 'NOT_INTERESTED').length;
    const newLeads = leads.filter((l) => l.status === 'NEW').length;
    // Exactly ₹50 per first monthly subscription
    const totalEarned = converted * 50;

    return { total, contacted, converted, notInterested, newLeads, totalEarned };
  }, [leads]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchSearch =
        lead.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.customerPhone.includes(searchQuery) ||
        (lead.societyOrArea || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchFilter = activeFilter === 'ALL' || lead.status === activeFilter;
      return matchSearch && matchFilter;
    });
  }, [leads, searchQuery, activeFilter]);

  // Numbers by status. One number can be saved twice, so rules go by number, not by card.
  const { declinedNumbers, handledNumbers } = useMemo(() => {
    const numbersWhere = (test: (l: MarketingLead) => boolean) =>
      new Set(leads.filter(test).map((l) => toIndianMobile(l.customerPhone)));
    return {
      declinedNumbers: numbersWhere((l) => l.status === 'NOT_INTERESTED'),
      handledNumbers: numbersWhere((l) => l.status !== 'NEW'),
    };
  }, [leads]);

  // Contacts that may be picked: a mobile number that has not been marked "Declined".
  const canMessage = (lead: MarketingLead) => {
    const number = toIndianMobile(lead.customerPhone);
    return !!number && !declinedNumbers.has(number);
  };

  // Picked contacts that can still be messaged, one per number.
  const pickedLeads = useMemo(() => {
    const numbers = new Set<string>();
    return leads.filter((lead) => {
      const number = toIndianMobile(lead.customerPhone);
      if (!picked.has(lead.id) || !canMessage(lead) || numbers.has(number)) return false;
      numbers.add(number);
      return true;
    });
  }, [leads, picked, declinedNumbers]);

  const shownPickable = filteredLeads.filter(canMessage);
  const allShownPicked = shownPickable.length > 0 && shownPickable.every((l) => picked.has(l.id));
  // Numbers in view never contacted before, one each, so "Select 50 new" really gives 50.
  const newNumbers = new Set<string>();
  const shownNew = shownPickable.filter((l) => {
    const number = toIndianMobile(l.customerPhone);
    if (handledNumbers.has(number) || newNumbers.has(number)) return false;
    newNumbers.add(number);
    return true;
  });

  const setPickedFor = (ids: string[], on: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  useEffect(() => {
    setUnfinished(loadQueue(staff.id));
  }, [staff.id, sendList]);

  // Copy Link
  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Open Message Editor Modal for General Share
  const handleOpenGeneralShare = () => {
    setShareTargetLead(null);
    setKeepsEdits(true);
    setCustomMsg(buildMessage(activeTemplateTab, sender, undefined, savedMsgs[activeTemplateTab]));
    setShowShareModal(true);
  };

  // Open Message Editor Modal for Specific Contact
  const handleOpenContactShare = (lead: MarketingLead) => {
    setShareTargetLead(lead);
    setActiveTemplateTab('milk');
    setKeepsEdits(true);
    setCustomMsg(buildMessage('milk', sender, lead.customerName, savedMsgs.milk));
    setShowShareModal(true);
  };

  // Switch Template in Editor
  const handleSelectTemplate = (key: TemplateKey) => {
    setActiveTemplateTab(key);
    setKeepsEdits(true);
    setCustomMsg(buildMessage(key, sender, shareTargetLead?.customerName, savedMsgs[key]));
  };

  // The associate typed in the message. Keep it for the next share, as a template that suits any contact.
  const handleEditMessage = (text: string) => {
    setCustomMsg(text);
    if (!keepsEdits) return;
    const name = shareTargetLead?.customerName;
    // Back to the standard wording: forget the saved one.
    if (text === standardMessage(activeTemplateTab, sender, name)) {
      setSavedMsgs(rememberMessage(staff.id, activeTemplateTab, null));
      return;
    }
    const current = messageTemplate(activeTemplateTab, sender, savedMsgs[activeTemplateTab]);
    setSavedMsgs(rememberMessage(staff.id, activeTemplateTab, toSavedTemplate(text, sender, current, name)));
  };

  // "Use the standard message": forget the saved wording for this message type.
  const handleResetMessage = () => {
    setSavedMsgs(rememberMessage(staff.id, activeTemplateTab, null));
    setCustomMsg(standardMessage(activeTemplateTab, sender, shareTargetLead?.customerName));
  };

  // Share a template from a card. Clears any lead picked earlier so the
  // message is not addressed to the previous contact.
  const openTemplateShare = (key: ShareTemplate) => {
    setShareTargetLead(null);
    setActiveTemplateTab(key);
    setKeepsEdits(true);
    setCustomMsg(buildMessage(key, sender, undefined, savedMsgs[key]));
    setShowShareModal(true);
  };

  const openProductShare = (product: ShelfProduct) => {
    setShareTargetLead(null);
    setActiveTemplateTab('milk');
    setKeepsEdits(false);
    setCustomMsg(productMessage(product, sender));
    setShowShareModal(true);
  };

  const markContacted = (lead: MarketingLead) => {
    if (lead.status === 'NEW') updateMarketingLeadStatus(lead.id, staff.id, 'CONTACTED');
  };

  // Execute WhatsApp Launch from Modal
  const handleSendViaWhatsApp = () => {
    // Open before saving: a browser may block a window that opens after a wait.
    window.open(whatsappLink(customMsg, shareTargetLead?.customerPhone), '_blank');
    setShowShareModal(false);
    if (shareTargetLead) markContacted(shareTargetLead);
  };

  // Copy text inside share modal
  const handleCopyModalText = () => {
    navigator.clipboard.writeText(customMsg);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2000);
  };

  // Status Change Handler (with ₹50 commission toggle)
  const handleStatusChange = async (lead: MarketingLead, newStatus: LeadStatus) => {
    const isMonthly = newStatus === 'CONVERTED';
    await updateMarketingLeadStatus(lead.id, staff.id, newStatus, isMonthly);
  };

  // Manual Add Lead
  const handleAddSingleLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPhone || formPhone.trim().replace(/\D/g, '').length < 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }

    const cleanPhone = formPhone.trim().replace(/\D/g, '').slice(-10);
    const isMonthly = formStatus === 'CONVERTED';
    const newLead: MarketingLead = {
      id: `mktg_lead_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      staffId: staff.id,
      staffName: staff.name,
      staffPhone: staff.phone,
      referralCode,
      customerName: formName.trim() || `Customer ${cleanPhone.slice(-4)}`,
      customerPhone: cleanPhone,
      societyOrArea: formSociety.trim(),
      source: 'MANUAL',
      status: formStatus,
      monthlySubscribed: isMonthly,
      commissionCredited: isMonthly,
      commissionAmount: isMonthly ? 50 : 0,
      notes: formNotes.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveMarketingLead(newLead);
    setFormName('');
    setFormPhone('');
    setFormNotes('');
    setFormStatus('NEW');
    setShowAddModal(false);
  };

  // CSV / VCF import: parse, drop duplicates, then preview before saving.
  const handleContactFile = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'csv' | 'vcf') => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = ''; // lets the same file be picked again
    if (!file) return;
    setImportFileName(file.name);
    setImportNotice('');

    let contacts: ImportedContact[] = [];
    try {
      const text = await readTextFile(file);
      const looksVcf = /BEGIN:VCARD/i.test(text);
      contacts = looksVcf ? parseVcf(text) : parseCsv(text);
      if (!contacts.length) {
        setImportNotice(
          looksVcf || kind === 'vcf'
            ? 'No Indian mobile numbers were found in this contacts file.'
            : 'No 10-digit mobile numbers were found. Put names and numbers in columns, e.g. Name, Phone, Area.'
        );
      }
    } catch (err) {
      console.warn('Contact file read error:', err);
      setImportNotice('This file could not be read. Export your contacts again as .vcf or .csv and retry.');
    }

    const { fresh, skipped } = dedupeContacts(contacts, leads.map((l) => l.customerPhone));
    if (contacts.length && skipped) {
      setImportNotice(
        fresh.length
          ? `${skipped} number${skipped === 1 ? ' is' : 's are'} already in your leads or repeated, so ${skipped === 1 ? 'it was' : 'they were'} skipped.`
          : 'All numbers in this file are already in your leads.'
      );
    }

    const source = kind === 'vcf' || file.name.toLowerCase().endsWith('.vcf') ? 'VCF_IMPORT' : 'CSV_IMPORT';
    setPreviewLeads(
      fresh.map((c) => ({
        customerName: (c.name || `Contact ${c.phone.slice(-4)}`).slice(0, 120),
        customerPhone: c.phone,
        societyOrArea: (c.area || (source === 'VCF_IMPORT' ? 'Phone Contacts' : 'Satara')).slice(0, 200),
        status: 'NEW',
        source,
      }))
    );
    if (source === 'VCF_IMPORT') setShowVcfModal(true);
    else setShowCsvModal(true);
  };

  // Confirm Bulk Import
  const handleConfirmImport = async () => {
    if (previewLeads.length === 0) return;
    setImporting(true);

    const now = new Date().toISOString();
    const stamp = Date.now();
    const newBatch: MarketingLead[] = previewLeads.map((item, idx) => ({
      id: `mktg_lead_${stamp}_${idx}`,
      staffId: staff.id,
      staffName: staff.name,
      staffPhone: staff.phone,
      referralCode,
      customerName: item.customerName || `Customer ${item.customerPhone?.slice(-4)}`,
      customerPhone: item.customerPhone || '',
      societyOrArea: item.societyOrArea || 'Satara',
      source: (item.source as any) || 'CSV_IMPORT',
      status: 'NEW',
      monthlySubscribed: false,
      commissionCredited: false,
      commissionAmount: 0,
      createdAt: now,
      updatedAt: now,
    }));

    const { saved, failed } = await bulkImportMarketingLeads(newBatch);
    setImporting(false);
    if (failed) {
      setImportNotice(
        saved
          ? `${saved} contacts saved. ${failed} could not be saved — check your internet connection and import the file again (saved numbers will be skipped).`
          : 'Contacts could not be saved. Check your internet connection and try again.'
      );
      return;
    }
    setShowCsvModal(false);
    setShowVcfModal(false);
    setPreviewLeads([]);
    setImportNotice('');
  };

  // Delete Lead
  const handleDeleteLead = async (leadId: string) => {
    if (confirm('Delete this customer lead?')) {
      await deleteMarketingLead(leadId, staff.id);
    }
  };

  if (checkingOnboarding) {
    return (
      <div className="min-h-screen bg-[#FBF9EE] flex items-center justify-center p-4 text-[#0C2B1C]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#0B5E2C] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-[#5E6D62]">
            Verifying Business Associate registration status...
          </p>
        </div>
      </div>
    );
  }

  const isOnboardingActivated = Boolean(
    registrationRecord?.termsAccepted &&
      (registrationRecord?.registrationFeePaid || registrationRecord?.feeWaived)
  );

  if (!isOnboardingActivated) {
    return (
      <MarketingOnboardingGate
        staff={staff}
        initialRecord={registrationRecord}
        verifyingOrderId={verifyingOrderId}
        onCompleted={(completed) => {
          setRegistrationRecord(completed);
          setVerifyingOrderId(null);
          if (completed.upiId) setUpiId(completed.upiId);
        }}
        onLogout={onLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9EE] text-[#0C2B1C] font-sans pb-16">
      {/* ─── Top Header ─── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E7E2CE] px-4 py-2.5 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.png" alt="GD Dairy" className="w-9 h-9 sm:w-11 sm:h-11 object-contain shrink-0" />
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base tracking-tight truncate">GD GRAMSHAKTI SHG</p>
              <p className="text-[11px] sm:text-xs text-[#5E6D62] truncate">
                {staff.name} · +91 {staff.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setShowPayoutModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] hover:bg-[#FDE68A] transition cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>UPI: {upiId ? 'Saved' : 'Add'}</span>
            </button>

            {onSwitchToCustomer && (
              <button
                onClick={onSwitchToCustomer}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-full text-xs font-semibold text-[#0B5E2C] bg-[#EAF5E9] border border-[#CDE8CC] hover:bg-[#DDF0DA] transition cursor-pointer"
              >
                App
              </button>
            )}

            {onLogout && (
              <button
                onClick={onLogout}
                title="Logout"
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-5 sm:space-y-7">
        {unfinished && !sendList && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#FDE68A] bg-[#FEF3C7] px-3.5 py-2.5 text-xs text-[#92400E]">
            <span className="font-bold mr-auto">
              Sending stopped part way: {unfinished.ids.length - unfinished.index} of {unfinished.ids.length} left.
            </span>
            <button
              type="button"
              onClick={() => setSendList({ ids: unfinished.ids, resume: unfinished })}
              className="font-bold px-3 py-1.5 rounded-lg bg-[#0B5E2C] text-white border-none cursor-pointer"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => {
                saveQueue(staff.id, null);
                setUnfinished(null);
              }}
              className="font-bold px-3 py-1.5 rounded-lg bg-white border border-[#DDD7C0] text-[#0C2B1C] cursor-pointer"
            >
              Discard
            </button>
          </div>
        )}

        {/* ─── Photo Hero ─── */}
        <section className="relative overflow-hidden rounded-3xl text-white shadow-xl bg-[#06321A]">
          <img
            src="/portal/collection.webp"
            alt="Farmers delivering milk at a GD Dairy collection centre"
            className="w-full h-52 sm:h-72 object-cover lg:absolute lg:inset-0 lg:h-full"
          />
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#042713] via-[#06361B]/80 to-[#06361B]/10" />

          <div className="relative p-5 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:min-h-[400px]">
            <div className="space-y-3 max-w-xl">
              <span className="inline-block bg-amber-300 text-[#3B2A00] px-3 py-1 rounded-full text-[11px] font-bold">
                Business Associate · एकल वैयक्तिक योजना
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                गावापासून घरापर्यंत,
                <br />
                तुमच्या हातून वाढणारा व्यवसाय
              </h1>
              <p className="text-sm text-emerald-50/90 leading-relaxed">
                GD Dairy · GD Gramshakti FPC · GDBIOGAS. संभाव्य मासिक उत्पन्न{' '}
                <strong className="text-amber-300">₹1,68,000*</strong>{' '}
                <span className="text-emerald-100/75">(सर्व उद्दिष्टे पूर्ण केल्यास)</span>
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => setActiveMainTab('plan')}
                  className="px-4 py-2.5 rounded-full bg-white text-[#0B5E2C] text-xs font-bold hover:bg-emerald-50 transition cursor-pointer"
                >
                  कमिशन योजना पहा →
                </button>
                <button
                  onClick={() => setActiveMainTab('study')}
                  className="px-4 py-2.5 rounded-full border border-white/50 text-white text-xs font-bold hover:bg-white/10 transition cursor-pointer"
                >
                  प्रकल्प अभ्यास ↗
                </button>
              </div>
            </div>

            {/* Referral card */}
            <div className="bg-white text-[#0C2B1C] rounded-2xl p-4 space-y-3 w-full lg:w-80 shrink-0 shadow-2xl">
              <p className="text-[11px] font-bold text-[#5E6D62] uppercase tracking-wider">तुमचा रेफरल कोड</p>
              <div className="flex items-center justify-between gap-2 bg-[#F5F2E4] px-3 py-2 rounded-xl border border-dashed border-[#BFB89A]">
                <span className="font-mono text-xl font-bold tracking-widest">{referralCode}</span>
                <button
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 text-xs font-bold text-[#0B5E2C] cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenGeneralShare}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20BD5A] text-white py-2.5 rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Share on WhatsApp</span>
                </button>
                <button
                  onClick={() => setShowQrModal(true)}
                  title="Show QR Code"
                  className="p-2.5 rounded-xl bg-[#F5F2E4] hover:bg-[#EAE4D0] text-[#0C2B1C] transition cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── View Switcher ─── */}
        <nav className="grid grid-cols-3 gap-1.5 p-1.5 bg-[#F1EEDB] rounded-2xl border border-[#E2DCBD]">
          {(
            [
              ['pipeline', `Leads (${leads.length})`, 'ग्राहक यादी', Users],
              ['plan', 'Income Plan', 'कमिशन योजना', TrendingUp],
              ['study', 'Study Hub', 'प्रकल्प अभ्यास', BookOpen],
            ] as const
          ).map(([key, label, labelMr, Icon]) => (
            <button
              key={key}
              onClick={() => setActiveMainTab(key)}
              aria-pressed={activeMainTab === key}
              className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeMainTab === key ? 'bg-[#0B5E2C] text-white shadow-md' : 'text-[#5E6D62] hover:bg-white/70'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
              <span className="hidden md:inline font-normal opacity-80">· {labelMr}</span>
            </button>
          ))}
        </nav>

        {/* ─── TAB 1: Leads Pipeline View ─── */}
        {activeMainTab === 'pipeline' && (
          <div className="space-y-5 sm:space-y-7">
            {/* Metrics */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {(
                [
                  ['Total Earned', `₹${stats.totalEarned.toLocaleString('en-IN')}`, `₹50 × ${stats.converted} monthly subs`, DollarSign, 'bg-[#0B5E2C] text-white border-[#0B5E2C]'],
                  ['Converted (Monthly)', stats.converted, 'Active monthly subscribers', CheckCircle2, 'bg-white border-[#E7E2CE]'],
                  ['Total Leads', stats.total, `${stats.contacted} contacted · ${stats.newLeads} new`, Users, 'bg-white border-[#E7E2CE]'],
                  ['Not Interested', stats.notInterested, 'Declined or moved area', XCircle, 'bg-white border-[#E7E2CE]'],
                ] as const
              ).map(([label, value, hint, Icon, tone]) => (
                <div key={label} className={`rounded-2xl p-4 sm:p-5 border ${tone}`}>
                  <div className="flex items-center justify-between gap-2 opacity-80">
                    <span className="text-[11px] sm:text-xs font-bold truncate">{label}</span>
                    <Icon className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-black tracking-tight mt-1">{value}</p>
                  <p className="text-[11px] opacity-70 truncate">{hint}</p>
                </div>
              ))}
            </section>

            {/* Product shelf */}
            <section className="space-y-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold">ताजी उत्पादने · Share a product</h2>
                <p className="text-xs text-[#5E6D62]">
                  उत्पादनावर टॅप करा आणि तुमच्या रेफरल लिंकसह WhatsApp वर पाठवा.
                </p>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x scrollbar-none">
                {shelfProducts().map((product) => (
                  <button
                    key={product.name}
                    onClick={() => openProductShare(product)}
                    className="group w-36 sm:w-44 shrink-0 snap-start text-left bg-white rounded-2xl overflow-hidden border border-[#E7E2CE] hover:shadow-lg hover:-translate-y-0.5 transition cursor-pointer"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="w-full aspect-square object-cover bg-[#F5F8FB]"
                    />
                    <div className="p-2.5 space-y-1">
                      <p className="text-xs font-bold truncate">{product.mr}</p>
                      <p className="text-[11px] text-[#5E6D62] truncate">
                        <strong className="text-[#0B5E2C]">₹{product.price}</strong> / {product.unit}
                      </p>
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#128C4B]">
                        <MessageCircle className="w-3.5 h-3.5" />
                        पाठवा
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

        {/* ─── Contact Ingestion Bar (CSV, VCF, One-by-One) ─── */}
        <section className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-[#E7E2CE] shadow-xs space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0C2B1C] flex items-center gap-2">
                <span>Leads &amp; Contacts</span>
                <span className="text-[10px] sm:text-xs font-bold text-[#5E6D62] bg-[#F5F2E4] px-2 py-0.5 rounded-full">
                  {filteredLeads.length} leads
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-[#5E6D62] mt-0.5">
                Add numbers manually, or import from CSV or Phonebook (.vcf).
              </p>
            </div>

            {/* Ingestion Buttons: Clean wrapping grid on mobile */}
            <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2">
              <input
                ref={csvFileRef}
                type="file"
                accept=".csv,text/csv,text/comma-separated-values,application/vnd.ms-excel,text/plain"
                className="hidden"
                onChange={(e) => handleContactFile(e, 'csv')}
              />
              <input
                ref={vcfFileRef}
                type="file"
                accept=".vcf,.vcard,text/vcard,text/x-vcard,text/directory"
                className="hidden"
                onChange={(e) => handleContactFile(e, 'vcf')}
              />

              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center justify-center gap-1 bg-[#0B5E2C] hover:bg-[#084A22] text-white text-[11px] sm:text-xs font-bold py-2 px-2.5 rounded-xl transition cursor-pointer border-none shadow-xs text-center"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">+ Add</span>
              </button>

              <button
                onClick={() => csvFileRef.current?.click()}
                className="flex items-center justify-center gap-1 bg-[#F5F2E4] hover:bg-[#EAE4D0] text-[#0C2B1C] text-[11px] sm:text-xs font-semibold py-2 px-2.5 rounded-xl transition cursor-pointer border border-[#DDD7C0] text-center"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#0B5E2C] shrink-0" />
                <span className="truncate">CSV</span>
              </button>

              <button
                onClick={() => vcfFileRef.current?.click()}
                className="flex items-center justify-center gap-1 bg-[#F5F2E4] hover:bg-[#EAE4D0] text-[#0C2B1C] text-[11px] sm:text-xs font-semibold py-2 px-2.5 rounded-xl transition cursor-pointer border border-[#DDD7C0] text-center"
              >
                <Contact className="w-3.5 h-3.5 text-[#0B5E2C] shrink-0" />
                <span className="truncate">VCF</span>
              </button>
            </div>
          </div>

          {/* Search & Tag Filter Pills */}
          <div className="flex flex-col gap-2.5 pt-2 border-t border-[#F0EBD8]">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-[#8A988E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, phone, or area..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 sm:py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs text-[#0C2B1C] placeholder-[#8A988E] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]/30 focus:border-[#0B5E2C]"
              />
            </div>

            {/* Filter Pills with smooth mobile scroll */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              <button
                onClick={() => setActiveFilter('ALL')}
                className={`px-2.5 py-1 rounded-full font-bold transition cursor-pointer shrink-0 border text-[11px] ${
                  activeFilter === 'ALL'
                    ? 'bg-[#0B5E2C] text-white border-[#0B5E2C]'
                    : 'bg-[#F5F2E4] text-[#5E6D62] border-[#DDD7C0]'
                }`}
              >
                All ({leads.length})
              </button>
              <button
                onClick={() => setActiveFilter('NEW')}
                className={`px-2.5 py-1 rounded-full font-bold transition cursor-pointer shrink-0 border text-[11px] ${
                  activeFilter === 'NEW'
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                }`}
              >
                🆕 New ({stats.newLeads})
              </button>
              <button
                onClick={() => setActiveFilter('CONTACTED')}
                className={`px-2.5 py-1 rounded-full font-bold transition cursor-pointer shrink-0 border text-[11px] ${
                  activeFilter === 'CONTACTED'
                    ? 'bg-[#D97706] text-white border-[#D97706]'
                    : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                }`}
              >
                📞 Contacted ({stats.contacted})
              </button>
              <button
                onClick={() => setActiveFilter('CONVERTED')}
                className={`px-2.5 py-1 rounded-full font-bold transition cursor-pointer shrink-0 border text-[11px] ${
                  activeFilter === 'CONVERTED'
                    ? 'bg-[#0B5E2C] text-white border-[#0B5E2C]'
                    : 'bg-[#EAF5E9] text-[#0B5E2C] border-[#CDE8CC]'
                }`}
              >
                🥛 Converted (+₹50) ({stats.converted})
              </button>
              <button
                onClick={() => setActiveFilter('NOT_INTERESTED')}
                className={`px-2.5 py-1 rounded-full font-bold transition cursor-pointer shrink-0 border text-[11px] ${
                  activeFilter === 'NOT_INTERESTED'
                    ? 'bg-[#6B7280] text-white border-[#6B7280]'
                    : 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]'
                }`}
              >
                ❌ Declined ({stats.notInterested})
              </button>
            </div>
          </div>
        </section>

        {shownPickable.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-[#0C2B1C]">
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={allShownPicked}
                onChange={() => setPickedFor(shownPickable.map((l) => l.id), !allShownPicked)}
                className="w-5 h-5 accent-[#0B5E2C] cursor-pointer"
              />
              Select all shown ({shownPickable.length})
            </label>
            {shownNew.length > 0 && (
              <button
                type="button"
                onClick={() => setPicked(new Set(shownNew.slice(0, 50).map((l) => l.id)))}
                className="font-bold text-[#0B5E2C] underline bg-transparent border-none cursor-pointer p-1"
              >
                Select {Math.min(50, shownNew.length)} new
              </button>
            )}
          </div>
        )}

        {/* ─── Leads Pipeline Table / Card List ─── */}
        <section className="space-y-2.5">
          {loading ? (
            <div className="bg-white rounded-2xl p-8 text-center text-[#5E6D62] border border-[#E7E2CE]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#0B5E2C] mb-2" />
              <span className="text-xs">Loading leads...</span>
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-[#5E6D62] border border-[#E7E2CE] space-y-2.5">
              <Users className="w-8 h-8 mx-auto text-[#8A988E] opacity-60" />
              <p className="font-bold text-sm text-[#0C2B1C]">No leads in pipeline</p>
              <p className="text-xs max-w-xs mx-auto">
                {searchQuery
                  ? `No leads match "${searchQuery}".`
                  : 'Import a CSV/VCF file or add customer contacts one by one.'}
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 bg-[#0B5E2C] text-white text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer border-none shadow-xs"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add First Contact</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
              {filteredLeads.map((lead) => {
                const isConverted = lead.status === 'CONVERTED' || lead.monthlySubscribed;

                return (
                  <div
                    key={lead.id}
                    className={`rounded-2xl p-3.5 sm:p-4 bg-white border transition-all duration-200 shadow-xs flex flex-col justify-between gap-2.5 ${
                      picked.has(lead.id) && canMessage(lead) ? 'ring-2 ring-[#25D366]' : ''
                    } ${
                      isConverted
                        ? 'border-[#0B5E2C]/50 bg-gradient-to-br from-[#FFFFFF] to-[#F3FAE9]'
                        : lead.status === 'NOT_INTERESTED'
                        ? 'border-gray-200 opacity-60 bg-gray-50/50'
                        : 'border-[#E7E2CE]'
                    }`}
                  >
                    <div>
                      {/* Top Row: Name, Phone, and Source Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <input
                          type="checkbox"
                          checked={picked.has(lead.id) && canMessage(lead)}
                          disabled={!canMessage(lead)}
                          onChange={(e) => setPickedFor([lead.id], e.target.checked)}
                          aria-label={`Select ${lead.customerName}`}
                          title={canMessage(lead) ? 'Select to send' : 'Declined, or not a mobile number'}
                          className="mt-0.5 w-5 h-5 shrink-0 accent-[#0B5E2C] cursor-pointer disabled:cursor-not-allowed"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-sm text-[#0C2B1C] break-words min-w-0">
                              {lead.customerName}
                            </h3>
                            {lead.source && (
                              <span className="text-[9px] bg-[#F5F2E4] text-[#5E6D62] px-1.5 py-0.2 rounded font-mono">
                                {lead.source.replace('_', ' ')}
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-[#5E6D62] flex items-center gap-1 mt-0.5 font-mono truncate">
                            <Phone className="w-3 h-3 text-[#0B5E2C] shrink-0" />
                            <span>+91 {lead.customerPhone}</span>
                            {lead.societyOrArea && (
                              <>
                                <span>·</span>
                                <span className="font-sans text-[#5E6D62] truncate">
                                  {lead.societyOrArea}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Status Tag Pill with Dropdown */}
                        <div className="relative shrink-0">
                          <select
                            value={lead.status}
                            onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}
                            className={`max-w-[8.75rem] sm:max-w-none text-[11px] font-bold px-2 py-1 rounded-full border cursor-pointer focus:outline-none appearance-none pr-5 ${
                              lead.status === 'CONVERTED'
                                ? 'bg-[#EAF5E9] text-[#0B5E2C] border-[#0B5E2C]/40'
                                : lead.status === 'CONTACTED'
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                                : lead.status === 'NOT_INTERESTED'
                                ? 'bg-gray-100 text-gray-700 border-gray-300'
                                : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                            }`}
                          >
                            <option value="NEW">🆕 New</option>
                            <option value="CONTACTED">📞 Contacted</option>
                            <option value="CONVERTED">🥛 Converted (+₹50)</option>
                            <option value="NOT_INTERESTED">❌ Declined</option>
                          </select>
                          <ChevronDown className="w-3 h-3 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-70" />
                        </div>
                      </div>

                      {/* Incentive Badge if Converted */}
                      {isConverted && (
                        <div className="mt-2 flex items-center gap-1.5 bg-[#EAF5E9] text-[#0B5E2C] text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[#CDE8CC]">
                          <Sparkles className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                          <span>₹50 Credited · First Monthly Subscription</span>
                        </div>
                      )}

                      {/* Notes / Last Contacted */}
                      {lead.notes && (
                        <p className="text-[11px] text-[#5E6D62] mt-1.5 italic bg-[#FBF9EE] p-1.5 rounded-lg border border-[#EDE7D3] truncate">
                          "{lead.notes}"
                        </p>
                      )}
                    </div>

                    {/* Action Footer: 1-Tap WhatsApp Button with Editor Modal */}
                    <div className="pt-2 border-t border-[#F0EBD8] flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#8A988E]">
                        {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('en-IN') : 'Recently'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenContactShare(lead)}
                          className="flex items-center gap-1 bg-[#25D366] hover:bg-[#20BD5A] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition cursor-pointer shadow-xs border-none"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>WhatsApp</span>
                        </button>

                        <button
                          onClick={() => handleDeleteLead(lead.id)}
                          title="Delete contact"
                          className="text-[#9CA3AF] hover:text-[#EF4444] p-1 rounded transition cursor-pointer bg-transparent border-none"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
          </div>
        )}

        {/* ─── TAB 2: 8-Income Commission Plan ─── */}
        {activeMainTab === 'plan' && (
          <section className="space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  GD GRAMSHAKTI SHG — ८-मार्गी उत्पन्न योजना
                </h2>
                <p className="text-xs sm:text-sm text-[#5E6D62] max-w-2xl leading-relaxed">
                  ही योजना प्रत्येक बिझनेस असोसिएटसाठी <strong>स्वतंत्र व वैयक्तिक (Single Individual)</strong> आहे, कोणताही गट किंवा ग्रुप बंधनकारक नाही. GD Dairy, GD Gramshakti FPC आणि GDBIOGAS या तिन्ही उपक्रमांतून खालीलप्रमाणे मासिक उत्पन्न मिळवता येते.
                </p>
              </div>
              <div className="bg-[#0B5E2C] text-white rounded-2xl px-5 py-3 shrink-0">
                <span className="text-[11px] text-emerald-200 font-bold">संभाव्य मासिक उत्पन्न</span>
                <div className="text-2xl font-black text-amber-300">₹1,68,000*</div>
                <span className="text-[10px] text-emerald-200/80">सर्व उद्दिष्टे पूर्ण केल्यास</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {INCOME_STREAMS.map((stream) => {
                const { action } = stream;
                const buttonClass =
                  'w-full py-2.5 px-3 rounded-xl text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 text-center';
                return (
                  <article
                    key={stream.title}
                    className="bg-white rounded-3xl overflow-hidden border border-[#E7E2CE] flex flex-col hover:shadow-xl transition"
                  >
                    <div className="relative h-40">
                      <img src={stream.image} alt={stream.alt} loading="lazy" className="w-full h-full object-cover" />
                      <span className="absolute left-3 top-3 bg-white/95 text-[#0B5E2C] text-[11px] font-bold px-2.5 py-1 rounded-full">
                        {stream.tag}
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <h3 className="font-bold text-sm">{stream.title}</h3>
                      <dl className="text-xs divide-y divide-[#F0EBD8]">
                        {stream.rows.map(([label, value], i) => {
                          const last = i === stream.rows.length - 1;
                          return (
                            <div key={label} className="flex justify-between gap-3 py-1.5">
                              <dt className={last ? 'font-bold' : 'text-[#5E6D62]'}>{label}</dt>
                              <dd className={`text-right font-bold ${last ? 'text-[#0B5E2C]' : ''}`}>{value}</dd>
                            </div>
                          );
                        })}
                      </dl>
                      <p className="text-[11px] text-[#5E6D62] leading-relaxed flex-1">{stream.description}</p>
                      {action.kind === 'share' ? (
                        <button
                          onClick={() => openTemplateShare(action.template)}
                          className={`${buttonClass} bg-[#128C4B] hover:bg-[#0F7A41]`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{action.label}</span>
                        </button>
                      ) : (
                        <a
                          href={action.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${buttonClass} bg-[#0C2B1C] hover:bg-[#16432D]`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{action.label}</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Comprehensive Plan Table Breakdown */}
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#E7E2CE] shadow-xs space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0C2B1C]">
                    मासिक उत्पन्न व कमिशन सारांश (Monthly Earnings Summary)
                  </h3>
                  <p className="text-xs text-[#5E6D62]">
                    एकल व्यावसायिक योजना — सर्व ८ मार्गांमधून साध्य होणारे संभाव्य उत्पन्न
                  </p>
                </div>
                <span className="bg-[#EAF5E9] text-[#0B5E2C] text-xs font-bold px-3 py-1 rounded-full border border-[#CDE8CC]">
                  एकूण संभाव्य: ₹1,68,000*
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7E2CE] bg-[#F9F8F2] text-[#0C2B1C]">
                      <th className="py-2.5 px-3 font-bold">क्र.</th>
                      <th className="py-2.5 px-3 font-bold">उत्पन्न स्रोत / काम</th>
                      <th className="py-2.5 px-3 font-bold">कमिशन दर / अटी</th>
                      <th className="py-2.5 px-3 font-bold text-center">मासिक उद्दिष्ट</th>
                      <th className="py-2.5 px-3 font-bold text-right">संभाव्य उत्पन्न</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EBD8] text-[#374151]">
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">१</td>
                      <td className="py-2.5 px-3 font-semibold">GD Dairy दूध ग्राहक जोडणे</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹५० एकदाच (मासिक वर्गणी)</td>
                      <td className="py-2.5 px-3 text-center font-bold">३००</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹१५,०००</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">२</td>
                      <td className="py-2.5 px-3 font-semibold">FPC शेतकरी सभासद जोडणे</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹५० (ठेव शुल्क ₹१०० Deposit Fee)</td>
                      <td className="py-2.5 px-3 text-center font-bold">१०</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹५००</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">३</td>
                      <td className="py-2.5 px-3 font-semibold">GDBIOGAS Business Associate नियुक्ती</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹३,५००* (Security Deposit Variable ₹५L+)</td>
                      <td className="py-2.5 px-3 text-center font-bold">२</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹७,०००*</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">४</td>
                      <td className="py-2.5 px-3 font-semibold">कृषी जमीन व प्रकल्प गुंतवणूक</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">२% थेट कमिशन (कर सवलत लागू)</td>
                      <td className="py-2.5 px-3 text-center font-bold">₹२० लाख भांडवल</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹४०,०००</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">५</td>
                      <td className="py-2.5 px-3 font-semibold">Village HTC Project संचालक निवड</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹५,००० प्रति संचालक निवड</td>
                      <td className="py-2.5 px-3 text-center font-bold">१०</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹५०,०००</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">६</td>
                      <td className="py-2.5 px-3 font-semibold">Food Processing Products विक्री</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹५० प्रति विक्री (₹५०० खरेदीवर)</td>
                      <td className="py-2.5 px-3 text-center font-bold">१००</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹५,०००</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">७</td>
                      <td className="py-2.5 px-3 font-semibold">Dealer, Distributor, Supplier नियुक्ती</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹५,००० प्रति नियुक्ती</td>
                      <td className="py-2.5 px-3 text-center font-bold">१०</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹५०,०००</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0C2B1C]">८</td>
                      <td className="py-2.5 px-3 font-semibold">कृषी पर्यटन, होमस्टे व ओपन किचन बुकिंग</td>
                      <td className="py-2.5 px-3 text-[#5E6D62]">₹१०० प्रति बुकिंग</td>
                      <td className="py-2.5 px-3 text-center font-bold">५</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B5E2C]">₹५००</td>
                    </tr>
                    <tr className="bg-[#EAF5E9] font-black text-[#0B5E2C]">
                      <td colSpan={4} className="py-3 px-3 text-right text-xs uppercase tracking-wider">
                        एकूण संभाव्य मासिक उत्पन्न (Total Monthly Income):
                      </td>
                      <td className="py-3 px-3 text-right text-sm sm:text-base">
                        ₹१,६८,०००*
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Legal & Operational Notice */}
              <div className="bg-[#FEF3C7] p-3.5 rounded-2xl border border-[#FDE68A] text-[#92400E] space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
                  <span>महत्त्वाच्या अटी व सूचना (Single Individual Terms):</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed">
                  <li><strong>एकल वैयक्तिक योजना:</strong> ही योजना स्वतंत्र बिझनेस असोसिएटसाठी आहे (कोणताही बचत गट किंवा समूह असणे बंधनकारक नाही).</li>
                  <li><strong>कृषी जमीन व प्रकल्प गुंतवणूक:</strong> गुंतवणूकदारांसाठी कायदेशीर 7/12 मालकी हक्क व <strong>कर सवलत लागू (Tax Concession Applies)</strong>.</li>
                  <li><strong>GDBIOGAS BA नियुक्ती:</strong> Security Deposit Variable ₹५ लाख आणि अधिक, नियमांनुसार रिफंडेबल व कराराधीन.</li>
                  <li><strong>शेतकरी FPC सभासद:</strong> शेतकरी नोंदणीसाठी केवळ ₹१०० ठेव शुल्क (Deposit Fee), ज्यावर बिझनेस असोसिएटला ₹५० कमिशन दिले जाईल.</li>
                  <li><strong>कृषी पर्यटन, होमस्टे व ओपन किचन:</strong> प्रत्येक यशस्वी बुकिंगवर बिझनेस असोसिएटला थेट ₹१०० कमिशन, संभाव्य ५ बुकिंगवर ₹५०० उत्पन्न.</li>
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* ─── TAB 3: Study & Market Hub ─── */}
        {activeMainTab === 'study' && (
          <section className="space-y-4 sm:space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">प्रकल्प अभ्यास व इन्व्हेस्टर मार्केट हब</h2>
              <p className="text-xs sm:text-sm text-[#5E6D62] max-w-2xl leading-relaxed">
                GD Gramshakti FPC, GD Dairy आणि GDBIOGAS च्या प्रकल्पांचा सखोल अभ्यास करा, कायदेशीर कागदपत्रे तपासा आणि थेट संभाव्य गुंतवणूकदार व ग्राहकांना WhatsApp वर शेअर करा.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {STUDY_MODULES.map((module) => (
                <article
                  key={module.title}
                  className="bg-white rounded-3xl overflow-hidden border border-[#E7E2CE] flex flex-col hover:shadow-xl transition"
                >
                  <div className="relative h-48 sm:h-56">
                    <img src={module.image} alt={module.alt} loading="lazy" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white space-y-1">
                      <span className="inline-block bg-amber-300 text-[#3B2A00] text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {module.tag}
                      </span>
                      <h3 className="font-bold text-base leading-snug">{module.title}</h3>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <p className="text-xs text-[#5E6D62] leading-relaxed">{module.description}</p>
                    <div className="flex flex-wrap gap-1.5 text-[10px] flex-1 content-start">
                      {module.chips.map((chip) => (
                        <span key={chip} className="bg-[#F5F2E4] px-2 py-0.5 rounded-md font-semibold">
                          {chip}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={module.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#F5F2E4] hover:bg-[#EAE4D0] text-xs font-bold border border-[#DDD7C0] text-center"
                      >
                        {module.linkLabel}
                      </a>
                      <button
                        onClick={() => openTemplateShare(module.template)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#128C4B] hover:bg-[#0F7A41] text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{module.shareLabel}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="bg-white rounded-2xl border border-[#E7E2CE] p-4 space-y-2 max-w-sm">
          <h2 className="text-sm font-bold text-[#0C2B1C]">Account</h2>
          <ChangePasswordButton />
        </section>
      </main>

      {activeMainTab === 'pipeline' && pickedLeads.length > 0 && !sendList && (
        <>
          <div className="h-24" aria-hidden="true" />
          <div
            className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-[#E7E2CE] shadow-[0_-6px_18px_rgba(0,0,0,0.08)] px-4 pt-3"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          >
            <div className="max-w-6xl mx-auto flex items-center gap-3">
              <span className="text-sm font-extrabold text-[#0C2B1C]">{pickedLeads.length} selected</span>
              <button
                type="button"
                onClick={() => setPicked(new Set())}
                className="text-xs font-bold text-[#5E6D62] underline bg-transparent border-none cursor-pointer p-2"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  // Only one list is kept, so a new one replaces a stopped one.
                  const left = unfinished ? unfinished.ids.length - unfinished.index : 0;
                  if (left && !window.confirm(`Your stopped list still has ${left} to go. Drop it and start this one?`)) return;
                  setSendList({ ids: pickedLeads.map((l) => l.id), resume: null });
                }}
                className="ml-auto flex items-center gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white text-sm font-bold px-4 py-3 rounded-xl border-none cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send on WhatsApp</span>
              </button>
            </div>
          </div>
        </>
      )}

      {sendList && (
        <SendQueue
          staffId={staff.id}
          sender={sender}
          leads={leads}
          ids={sendList.ids}
          resume={sendList.resume}
          onOpened={markContacted}
          onClose={(started) => {
            setSendList(null);
            if (started) setPicked(new Set());
          }}
        />
      )}

      {/* ─── MODAL: Customize & Send WhatsApp Message (NEW!) ─── */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-[#E7E2CE] space-y-4 max-h-[92vh] overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#F0EBD8]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#25D366]/20 text-[#25D366] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5 text-[#25D366]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0C2B1C]">
                    Customize WhatsApp Message
                  </h3>
                  <p className="text-xs text-[#5E6D62]">
                    {shareTargetLead
                      ? `To: ${shareTargetLead.customerName} (+91 ${shareTargetLead.customerPhone})`
                      : 'General Referral Share'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Template Selector Pills (Larger, Multi-row, Zero Horizontal Clipping) */}
            <div className="space-y-3">
              <label className="block text-sm sm:text-base font-extrabold text-[#0C2B1C]">
                Choose Message Vertical / Template:
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['milk', '🥛 दूध ग्राहक (₹50)'],
                    ['fpc', '🌾 FPC सभासद (₹100)'],
                    ['investor', '📈 प्रकल्प गुंतवणूक (2%)'],
                    ['gdbiogas', '⚡ GDBIOGAS BA (₹5L+)'],
                    ['tourism', '🌿 कृषी पर्यटन (₹100)'],
                    ['short', '⚡ थोडक्यात'],
                    ['english', '🇬🇧 English'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectTemplate(key)}
                    className={`px-4 py-4 rounded-2xl font-bold text-sm sm:text-base transition cursor-pointer border text-center flex items-center justify-center gap-2 shadow-sm ${
                      key === 'english' ? 'col-span-2' : ''
                    } ${
                      activeTemplateTab === key
                        ? 'bg-[#0B5E2C] text-white border-[#0B5E2C] shadow-md scale-[1.02]'
                        : 'bg-[#F5F2E4] hover:bg-[#ECE6CC] text-[#0C2B1C] border-[#DDD7C0]'
                    }`}
                  >
                    <span className="leading-snug">
                      {label}
                      {savedMsgs[key] ? ' ✎' : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Textarea */}
            <div className="space-y-1.5 flex-1 flex flex-col">
              <div className="flex justify-between items-center text-xs text-[#5E6D62]">
                <span>Edit message text before sending:</span>
                <span>{customMsg.length} characters</span>
              </div>
              <textarea
                rows={12}
                value={customMsg}
                onChange={(e) => handleEditMessage(e.target.value)}
                className="w-full p-3.5 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs sm:text-sm text-[#0C2B1C] font-sans focus:outline-none focus:ring-2 focus:ring-[#0B5E2C] leading-relaxed resize-y min-h-[140px]"
              />
              {keepsEdits && (
                <div className="flex items-center justify-between gap-3 text-[11px] text-[#5E6D62]">
                  <span aria-live="polite">
                    {savedMsgs[activeTemplateTab]
                      ? '✎ तुमचा मजकूर या फोनवर सेव्ह आहे, पुढच्या वेळी हाच दिसेल. Your edit is saved on this phone.'
                      : 'बदल केल्यास तो या फोनवर सेव्ह होईल. Edits are saved for next time.'}
                  </span>
                  {savedMsgs[activeTemplateTab] && (
                    <button
                      type="button"
                      onClick={handleResetMessage}
                      className="shrink-0 font-bold text-[#0B5E2C] underline bg-transparent border-none cursor-pointer p-0"
                    >
                      मूळ मजकूर / Reset
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex gap-2.5 pt-2 border-t border-[#F0EBD8]">
              <button
                type="button"
                onClick={handleCopyModalText}
                className="flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-[#DDD7C0] text-xs sm:text-sm font-bold text-[#0C2B1C] bg-[#F5F2E4] hover:bg-[#EAE4D0] transition cursor-pointer"
              >
                {copiedMsg ? <Check className="w-4 h-4 text-[#0B5E2C]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedMsg ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={handleSendViaWhatsApp}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs sm:text-sm font-bold transition cursor-pointer border-none shadow-md"
              >
                <Send className="w-4 h-4" />
                <span>Open in WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: Add One Contact ─── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-[#E7E2CE] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0C2B1C] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#0B5E2C]" />
                <span>Add Customer Lead</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSingleLead} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5E6D62] mb-1">
                  Customer Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Shinde"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5E6D62] mb-1">
                  WhatsApp Number (10 Digits) *
                </label>
                <div className="flex items-center">
                  <span className="px-3 py-2 bg-[#EFEBD8] border border-r-0 border-[#DDD7C0] rounded-l-xl text-xs font-bold text-[#5E6D62]">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="98XXXXXXXX"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-r-xl text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5E6D62] mb-1">
                  Society / Area in Satara
                </label>
                <input
                  type="text"
                  placeholder="e.g. Market Road / Powai Naka / Godoli"
                  value={formSociety}
                  onChange={(e) => setFormSociety(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5E6D62] mb-1">
                  Current Status Tag
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as LeadStatus)}
                  className="w-full px-3 py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                >
                  <option value="NEW">🆕 New / Uncontacted</option>
                  <option value="CONTACTED">📞 Contacted via WhatsApp</option>
                  <option value="CONVERTED">🥛 Converted (Monthly Subscribed — ₹50 Earned)</option>
                  <option value="NOT_INTERESTED">❌ Declined / Not Interested</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5E6D62] mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Interested in 1L cow milk morning slot"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-[#0B5E2C] hover:bg-[#084A22] text-white text-xs font-bold transition cursor-pointer border-none shadow-xs"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: CSV / VCF Import Preview ─── */}
      {(showCsvModal || showVcfModal) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-[#E7E2CE] space-y-3.5 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0C2B1C] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#0B5E2C]" />
                <span>Import {previewLeads.length} Contacts</span>
              </h3>
              <button
                onClick={() => {
                  setShowCsvModal(false);
                  setShowVcfModal(false);
                  setPreviewLeads([]);
                  setImportNotice('');
                }}
                className="text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#5E6D62]">
              File: <strong className="text-[#0C2B1C]">{importFileName}</strong> · {previewLeads.length} new contacts ready to import.
            </p>
            {importNotice && (
              <p role="status" className="text-xs font-semibold text-[#8A5300] bg-[#FFF6E0] border border-[#F4E3A2] rounded-xl px-3 py-2">
                {importNotice}
              </p>
            )}

            {/* Scrollable Preview Table */}
            <div className="flex-1 overflow-y-auto border border-[#E7E2CE] rounded-xl max-h-56 p-2 space-y-1.5 bg-[#FBF9EE]">
              {previewLeads.map((p, idx) => (
                <div
                  key={idx}
                  className="bg-white p-2 rounded-lg border border-[#EDE7D3] flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <span className="font-bold text-[#0C2B1C] block truncate">{p.customerName}</span>
                    <span className="text-[#5E6D62] text-[10px] block font-mono">
                      +91 {p.customerPhone} {p.societyOrArea ? `· ${p.societyOrArea}` : ''}
                    </span>
                  </div>
                  <span className="bg-[#EFF6FF] text-[#1D4ED8] text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0">
                    Ready
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  setShowCsvModal(false);
                  setShowVcfModal(false);
                  setPreviewLeads([]);
                  setImportNotice('');
                }}
                className="flex-1 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={importing || previewLeads.length === 0}
                onClick={handleConfirmImport}
                className="flex-1 py-2 rounded-xl bg-[#0B5E2C] hover:bg-[#084A22] text-white text-xs font-bold transition cursor-pointer border-none shadow-xs flex items-center justify-center gap-1.5"
              >
                {importing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>Import All ({previewLeads.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: QR Code ─── */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-[#E7E2CE] text-center space-y-3.5">
            <div className="flex justify-between items-center">
              <span className="font-bold text-sm text-[#0C2B1C]">In-Person Referral QR</span>
              <button
                onClick={() => setShowQrModal(false)}
                className="text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-[#FBF9EE] rounded-2xl border border-[#E7E2CE] inline-block">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(referralLink)}`}
                alt="Referral QR Code"
                className="w-44 h-44 mx-auto rounded-lg shadow-xs"
              />
            </div>

            <div>
              <p className="text-xs font-bold text-[#0B5E2C] font-mono">{referralCode}</p>
              <p className="text-[11px] text-[#5E6D62] mt-1">
                Scan with phone camera to signup directly with your referral credit.
              </p>
            </div>

            <button
              onClick={() => setShowQrModal(false)}
              className="w-full py-2 rounded-xl bg-[#0B5E2C] text-white text-xs font-bold cursor-pointer border-none"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ─── MODAL: UPI Payout Settings ─── */}
      {showPayoutModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-[#E7E2CE] space-y-3.5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#0C2B1C] flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#0B5E2C]" />
                <span>Payout &amp; Settlement</span>
              </h3>
              <button
                onClick={() => setShowPayoutModal(false)}
                className="text-gray-400 hover:text-gray-600 bg-transparent border-none cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-[#5E6D62]">
              Incentives (₹50 per first monthly subscription) are transferred directly via UPI.
            </p>

            <div>
              <label className="block text-[11px] font-bold text-[#5E6D62] mb-1">
                UPI ID (VPA) *
              </label>
              <input
                type="text"
                placeholder="e.g. rohit@oksbi or 9822114455@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F9F8F2] border border-[#DDD7C0] rounded-xl text-xs text-[#0C2B1C] focus:outline-none focus:ring-2 focus:ring-[#0B5E2C]"
              />
            </div>

            <div className="p-2.5 bg-[#EAF5E9] rounded-xl border border-[#CDE8CC] text-xs space-y-0.5">
              <span className="font-bold text-[#0B5E2C] block">Current Earnings: ₹{stats.totalEarned}</span>
              <span className="text-[#5E6D62] text-[10px] block">
                Settled every week or upon admin approval.
              </span>
            </div>

            <button
              onClick={async () => {
                await updateMarketingAssociateUpi(staff.id, staff.phone, upiId);
                setSavedUpiMsg(true);
                setTimeout(() => {
                  setSavedUpiMsg(false);
                  setShowPayoutModal(false);
                }, 1200);
              }}
              className="w-full py-2.5 rounded-xl bg-[#0B5E2C] hover:bg-[#084A22] text-white text-xs font-bold transition cursor-pointer border-none shadow-xs flex items-center justify-center gap-1.5"
            >
              {savedUpiMsg ? <Check className="w-3.5 h-3.5" /> : null}
              <span>{savedUpiMsg ? 'Saved Successfully!' : 'Save UPI Address'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
