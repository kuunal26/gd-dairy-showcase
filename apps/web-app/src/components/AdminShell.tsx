'use client';

import MilkPlansAdminView from './admin/MilkPlansAdminView';
import CatalogAdminView from './admin/CatalogAdminView';
import InvoicesAdminView from './admin/InvoicesAdminView';
import WhatsAppAdminView from './admin/WhatsAppAdminView';
import AdminOverview from './admin/AdminOverview';
import AdminProfile from './admin/AdminProfile';
import RiderCashPanel from './RiderCashPanel';
import { planCounts, usePlanAlerts } from './admin/planNews';
import './admin/admin.css';
import { Banknote, Bike, CircleUser, Gift, Landmark, LayoutGrid, LifeBuoy, LogOut, Megaphone, Menu, MessageSquare, Milk, Package, ShoppingBag, Sprout, Tag, Users } from 'lucide-react';
import SetStaffPasswordButton from '@/components/admin/SetStaffPassword';
import React, { useState, useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  COL_ORDERS,
  COL_WAREHOUSE_BATCHES,
  COL_DAILY_ROUTES,
  StaffAccount,
  WarehouseBatch,
  DailyRoute,
  AppUser,
  UserRole,
} from '../lib/models';
import {
  subscribeStaffAccounts,
  subscribeStaffRoles,
  staffAccessState,
  saveStaffAccount,
  repairStaffAccess,
  toggleStaffStatus,
  deleteStaffAccount,
  StaffRoleRecord,
} from '../lib/staff';
import FpcFarmersAdminView from './admin/FpcFarmersAdminView';
import CustomerSupportAdminView from './admin/CustomerSupportAdminView';
import InvestorDeskAdminView from './admin/InvestorDeskAdminView';
import CustomerReferralsAdminView from './admin/CustomerReferralsAdminView';
import MarketingAffiliatesAdminView from './admin/MarketingAffiliatesAdminView';
import { PHONE_BOX_MAX, tenDigits } from '@/lib/phone';

interface AdminShellProps {
  user: AppUser;
  onSwitchRole?: (role: UserRole) => void;
  onLogout?: () => void;
}

function generateStrongTempPass(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 8 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
}

export default function AdminShell({ user, onSwitchRole, onLogout }: AdminShellProps) {
  const [activeNav, setActiveNav] = useState<
    'DASHBOARD' | 'ORDERS' | 'SHIPMENTS' | 'MAP' | 'SUPPORT' | 'MESSAGES' | 'FPC_FARMERS' | 'INVESTORS' | 'REFERRALS' | 'MARKETING' | 'SETTINGS' | 'MILK_PLANS' | 'CATALOG' | 'INVOICES' | 'WHATSAPP' | 'RIDER_CASH' | 'PROFILE'
  >('DASHBOARD');

  const [profileName, setProfileName] = useState('');
  const [staffList, setStaffList] = useState<StaffAccount[]>([]);
  const [batches, setBatches] = useState<WarehouseBatch[]>([]);
  const [routes, setRoutes] = useState<DailyRoute[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'WAREHOUSE' | 'RIDER' | 'TRANSPORTER' | 'SUPPLIER'>('ALL');
  const [actionToast, setActionToast] = useState('');

  const [adminMapMode, setAdminMapMode] = useState<'vector' | 'google'>('google');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastTarget, setBroadcastTarget] = useState<'ALL' | 'RIDERS' | 'MANAGERS' | 'FARMERS'>('ALL');
  const [broadcastMessage, setBroadcastMessage] = useState('');

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [formData, setFormData] = useState<Partial<StaffAccount>>({
    role: 'RIDER',
    name: '',
    phone: '',
    username: '',
    password: generateStrongTempPass(),
    facilityOrRoute: '',
    salaryOrRate: '₹5/L + ₹20/order',
    status: 'ACTIVE',
  });

  const [auditLogs, setAuditLogs] = useState<{ id: string; action: string; user: string; timestamp: string }[]>([]);

  // Staff access: the access records the database checks (undefined = still loading, null = could not be read), the
  // reasons the last check could not fix someone, and what is running now ('ALL' or one staff id).
  const [roles, setRoles] = useState<Map<string, StaffRoleRecord> | null | undefined>(undefined);
  const [accessProblems, setAccessProblems] = useState<Record<string, string>>({});
  const [repairBusy, setRepairBusy] = useState<string | null>(null);
  const [checkNote, setCheckNote] = useState('');
  const autoChecked = useRef(false);

  useEffect(() => {
    const unsub = subscribeStaffAccounts((accounts) => setStaffList(accounts));
    return () => unsub();
  }, []);

  // The access records are read only while Staff & access is open.
  useEffect(() => {
    if (activeNav !== 'SETTINGS') return;
    const unsub = subscribeStaffRoles(setRoles);
    return () => {
      unsub();
      setRoles(undefined);
    };
  }, [activeNav]);

  // Opening Staff & access repairs whatever is out of order, once per page load (the staff apps' "Access not set up"
  // screen promises this). Anything the server cannot fix is listed on that person's card.
  useEffect(() => {
    if (activeNav !== 'SETTINGS' || autoChecked.current || !roles || !staffList.length) return;
    if (!staffList.some((s) => staffAccessState(s, roles) !== 'ok')) return;
    autoChecked.current = true;
    runAccessCheck().then((report) => {
      if (report && report.fixed) triggerToast(`Fixed app access for ${report.fixed} staff login${report.fixed === 1 ? '' : 's'}.`);
    });
  }, [activeNav, roles, staffList]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, COL_WAREHOUSE_BATCHES), (snap) => {
      setBatches(snap.docs.map((d) => d.data() as WarehouseBatch));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, COL_ORDERS), (snap) => {
      const list: any[] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setOrders(list as any);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, COL_DAILY_ROUTES), (snap) => {
      setRoutes(snap.docs.map((d) => d.data() as DailyRoute));
    });
    return () => unsub();
  }, []);

  const triggerToast = (msg: string, ms = 4000) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(''), ms);
  };

  // Milk plans are watched on every screen, so a new or changed one is counted and announced (null = not loaded yet).
  const [plans, setPlans] = useState<any[] | null>(null);
  useEffect(
    () =>
      onSnapshot(
        collection(db, 'milk_plans'),
        (snap) => setPlans(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => console.warn('Milk plans unavailable:', err.code)
      ),
    []
  );
  const planNews = planCounts(plans || []);
  usePlanAlerts(plans, (message) => triggerToast(message, 10000));

  /** Asks the server to check (and fix) staff logins: everyone, or just one person. */
  const runAccessCheck = async (staffId?: string) => {
    setRepairBusy(staffId || 'ALL');
    const out = await repairStaffAccess(staffId ? { staffId } : {});
    setRepairBusy(null);
    if (!out.ok) {
      triggerToast(out.error, 8000);
      return undefined;
    }
    const { report } = out;
    setAccessProblems((prev) => {
      const next: Record<string, string> = staffId ? { ...prev } : {};
      if (staffId) delete next[staffId];
      report.problems.forEach((p) => {
        next[p.id] = p.problem;
      });
      return next;
    });
    if (staffId) {
      const problem = report.problems[0];
      triggerToast(
        problem ? problem.problem : report.fixed ? `Fixed app access for ${report.fixedNames[0] || 'this person'}.` : 'Access is already in order.',
        problem ? 9000 : 4000
      );
    } else {
      const left = report.problems.length;
      setCheckNote(
        `Checked ${report.checked}${report.fixed ? ` · fixed ${report.fixed} (${report.fixedNames.join(', ')})` : ' · nothing needed fixing'}${
          left ? ` · ${left} still need${left === 1 ? 's' : ''} you (see the red notes below)` : ''
        }`
      );
    }
    return report;
  };

  const accessOf = (s: StaffAccount) => staffAccessState(s, roles ?? null);
  const needsAccessFix = (s: StaffAccount) => ['no-login', 'missing', 'mismatch'].includes(accessOf(s));

  const accessBadge = (s: StaffAccount) => {
    const state = accessOf(s);
    const label =
      state === 'ok'
        ? s.status === 'SUSPENDED'
          ? { text: 'App switched off', cls: 'bg-slate-100 text-slate-600' }
          : { text: 'App access OK', cls: 'bg-emerald-50 text-emerald-700' }
        : state === 'no-login'
        ? { text: 'Login not linked', cls: 'bg-red-50 text-red-700' }
        : state === 'missing'
        ? { text: 'Access not set up', cls: 'bg-red-50 text-red-700' }
        : state === 'mismatch'
        ? { text: 'Access out of date', cls: 'bg-amber-50 text-amber-800' }
        : null;
    return label ? <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded ${label.cls}`}>{label.text}</span> : null;
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    triggerToast(`${label} copied to clipboard`);
  };

  const handleToggleStatus = async (staff: StaffAccount) => {
    const newStatus = staff.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const ok = await toggleStaffStatus(staff.id, newStatus);
    triggerToast(
      ok
        ? `Account status set to ${newStatus}`
        : `Could not change ${staff.name}'s status, so nothing was changed. Check your internet and try again.`,
      ok ? 4000 : 8000
    );
  };

  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = String(formData.phone || '').replace(/\D/g, '').slice(-10);
    if (!formData.name || !formData.username || !/^[6-9]\d{9}$/.test(cleanPhone) || !formData.password || formData.password.length < 6) {
      triggerToast('Enter valid Name, Username, 10-digit Mobile, and Password (min 6 chars).');
      return;
    }

    const cleanUsername = formData.username.toLowerCase().trim();
    const issuedPassword = formData.password.trim();
    const newStaff: StaffAccount = {
      id: `staff_${formData.role?.toLowerCase() || 'rider'}_${Date.now()}`,
      role: formData.role as any,
      name: formData.name,
      phone: cleanPhone,
      email: `${cleanPhone}@staff.gddairy.in`,
      username: cleanUsername,
      password: issuedPassword,
      facilityOrRoute: formData.facilityOrRoute || 'Satara City',
      salaryOrRate: formData.salaryOrRate || '₹5/L + ₹20/order',
      status: 'ACTIVE',
      assignedAt: new Date().toISOString(),
    };

    const result = await saveStaffAccount(newStaff);
    if (!result.saved) {
      triggerToast('Failed to save staff account');
      return;
    }
    setShowAddModal(false);
    setFormData({
      role: 'RIDER',
      name: '',
      phone: '',
      username: '',
      password: generateStrongTempPass(),
      facilityOrRoute: '',
      salaryOrRate: '₹5/L + ₹20/order',
      status: 'ACTIVE',
    });
    if (result.accessOk) {
      triggerToast(`Created ${newStaff.name}. Password: ${issuedPassword}`);
    } else {
      triggerToast(
        `Saved ${newStaff.name}, but they cannot sign in yet: ${result.problem || 'the login could not be set up.'} Open Staff & access and press Check & repair access.`,
        10000
      );
    }
  };

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;

    setAuditLogs([
      {
        id: `log_${Date.now()}`,
        action: `Mass Broadcast (${broadcastTarget}): "${broadcastMessage}"`,
        user: user.name,
        timestamp: 'Just now',
      },
      ...auditLogs,
    ]);

    setShowBroadcastModal(false);
    setBroadcastMessage('');
    triggerToast('Broadcast sent successfully');
  };

  const filteredStaff = staffList.filter((s) => {
    const matchesRole = roleFilter === 'ALL' || s.role === roleFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.username || '').toLowerCase().includes(q) ||
      (s.phone || '').includes(q) ||
      (s.facilityOrRoute || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const roleLabels: Record<string, string> = {
    WAREHOUSE: 'Warehouse Manager',
    RIDER: 'Delivery Partner',
    TRANSPORTER: 'Transporter & Logistics',
    SUPPLIER: 'Procurement Center',
  };

  const NAV: [typeof activeNav, string, React.ComponentType<{ className?: string }>][] = [
    ['DASHBOARD', 'Dashboard', LayoutGrid],
    ['ORDERS', 'Orders', ShoppingBag],
    ['CATALOG', 'Products & prices', Tag],
    ['INVOICES', 'Invoices (Zoho)', Landmark],
    ['MILK_PLANS', 'Milk plans & wallet', Milk],
    ['SUPPORT', 'Helpdesk', LifeBuoy],
    ['SETTINGS', 'Staff & access', Users],
    ['SHIPMENTS', 'Stock', Package],
    ['MAP', 'Riders', Bike],
    ['RIDER_CASH', 'Rider cash', Banknote],
    ['MARKETING', 'Marketing', Megaphone],
    ['REFERRALS', 'Referrals', Gift],
    ['MESSAGES', 'Broadcasts', MessageSquare],
    ['WHATSAPP', 'WhatsApp alerts & campaigns', Megaphone],
    ['FPC_FARMERS', 'FPC farmers', Sprout],
    ['INVESTORS', 'Investor desk', Landmark],
    ['PROFILE', 'Profile', CircleUser],
  ];
  const title = NAV.find(([id]) => id === activeNav)?.[1] || 'Dashboard';
  const shownName = profileName || user.name;

  return (
    <div className="gd-admin min-h-screen lg:flex font-sans antialiased">
      {actionToast && (
        <div role="status" className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#0C2B1C] text-white px-4 py-2.5 rounded-xl text-sm max-w-[92vw]">
          {actionToast}
        </div>
      )}

      <aside className="lg:w-60 lg:h-screen lg:sticky lg:top-0 bg-white border-b lg:border-b-0 lg:border-r border-[#e6e9e4] flex flex-col shrink-0">
        <div className="flex items-center justify-between px-4 h-16 shrink-0">
          <span className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#137A3B] text-white text-xs font-bold flex items-center justify-center">GD</span>
            <b className="text-sm font-semibold">GD Dairy Admin</b>
          </span>
          <button type="button" className="lg:hidden p-2 relative" aria-label="Menu" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            <Menu className="w-5 h-5" />
            {planNews.attention > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                {planNews.attention}
              </span>
            )}
          </button>
        </div>
        <nav aria-label="Admin" className={`${isMobileMenuOpen ? 'block' : 'hidden'} lg:block flex-1 overflow-y-auto px-2 pb-3`}>
          {NAV.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveNav(id);
                setIsMobileMenuOpen(false);
              }}
              aria-current={activeNav === id ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 h-10 rounded-lg text-sm text-left ${
                activeNav === id ? 'bg-[#e8f3ec] text-[#0f6230] font-semibold' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
              {id === 'MILK_PLANS' && planNews.attention > 0 && (
                <span
                  className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center"
                  title={`${planNews.news} new or changed, ${planNews.waiting} waiting for a rider`}
                >
                  {planNews.attention}
                </span>
              )}
            </button>
          ))}
          <button type="button" onClick={() => onLogout?.()} className="w-full flex items-center gap-3 px-3 h-10 mt-2 rounded-lg text-sm text-red-700 hover:bg-red-50">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </nav>
      </aside>

      <main className="flex-1 min-w-0 p-4 lg:p-8 space-y-4">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">{title}</h1>
            <p className="text-xs text-slate-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="gd-btn-a" onClick={() => setShowAddModal(true)}>+ Add staff</button>
            <button type="button" onClick={() => setActiveNav('PROFILE')} aria-label="Your profile" className="w-10 h-10 rounded-full bg-[#0C2B1C] text-white text-sm font-semibold">
              {(shownName || 'A').charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        {(activeNav === 'DASHBOARD' || activeNav === 'ORDERS' || activeNav === 'SHIPMENTS' || activeNav === 'MAP') && (
          <AdminOverview view={activeNav} orders={orders} batches={batches} staff={staffList} planNews={planNews} onGo={setActiveNav} />
        )}
        {activeNav === 'PROFILE' && <AdminProfile staff={staffList} onName={setProfileName} />}

          {/* ══════════════════════════════════════════════════════════
              VIEW 5: BROADCASTS & MESSAGES (MESSAGES TAB)
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'MESSAGES' && (
            <div className="bg-white rounded-[28px] p-6 shadow-xs border border-slate-100 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-black text-slate-900">Field Broadcasts & SMS Dispatches</h3>
                  <p className="text-xs text-slate-400">Instant notification to field partners, managers, and farmers</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(true)}
                  className="bg-[#7C5CE6] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  + New Broadcast
                </button>
              </div>

              <div className="space-y-2.5">
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4 text-center">No admin activity recorded in this session yet.</p>
                ) : (
                  auditLogs.map((log) => (
                  <div key={log.id} className="p-3.5 bg-[#F8F8FC] rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900 block">{log.action}</span>
                      <span className="text-[11px] text-slate-400">By: {log.user}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">{log.timestamp}</span>
                  </div>
                ))
                )}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              VIEW: CUSTOMER SUPPORT & ORDER ISSUE HELPDESK
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'SUPPORT' && <CustomerSupportAdminView />}
          {activeNav === 'RIDER_CASH' && (
            <div className="max-w-2xl">
              <RiderCashPanel admin />
            </div>
          )}
          {activeNav === 'MILK_PLANS' && <MilkPlansAdminView staff={staffList} plans={plans || []} />}
          {activeNav === 'CATALOG' && <CatalogAdminView />}
          {activeNav === 'INVOICES' && <InvoicesAdminView />}
          {activeNav === 'WHATSAPP' && <WhatsAppAdminView />}

          {/* ══════════════════════════════════════════════════════════
              VIEW: GD GRAMSHAKTI FPC FARMER MANAGEMENT
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'FPC_FARMERS' && <FpcFarmersAdminView />}

          {/* ══════════════════════════════════════════════════════════
              VIEW: INVESTOR DESK & 50-ACRE LAND COLLATERAL LEDGER
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'INVESTORS' && <InvestorDeskAdminView />}

          {/* ══════════════════════════════════════════════════════════
              VIEW: CUSTOMER REFERRALS & GROWTH LEADS
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'REFERRALS' && <CustomerReferralsAdminView />}

          {/* ══════════════════════════════════════════════════════════
              VIEW: MARKETING AFFILIATES & INCENTIVE TRACKER
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'MARKETING' && <MarketingAffiliatesAdminView />}

          {/* ══════════════════════════════════════════════════════════
              VIEW 6: STAFF PROVISIONING & ACCESS (SETTINGS TAB)
              ══════════════════════════════════════════════════════════ */}
          {activeNav === 'SETTINGS' && (
            <div className="space-y-4">
              {/* Header with Search and Role Filter Pills */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <input
                    type="text"
                    placeholder="Search staff by name, phone, or route..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white rounded-2xl border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7C5CE6]"
                  />
                  <span className="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
                </div>

                <div className="flex gap-1.5 overflow-x-auto no-scrollbar text-xs">
                  {[
                    { id: 'ALL', label: `All (${staffList.length})` },
                    { id: 'RIDER', label: 'Delivery Partners' },
                    { id: 'WAREHOUSE', label: 'Warehouse' },
                    { id: 'TRANSPORTER', label: 'Logistics' },
                    { id: 'SUPPLIER', label: 'Farmers' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setRoleFilter(p.id as any)}
                      className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-colors cursor-pointer text-xs font-bold ${
                        roleFilter === p.id
                          ? 'bg-[#7C5CE6] text-white shadow-xs'
                          : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Who can open their app. A staff login needs an access record, or its app says "Access not set up". */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 px-4 py-3">
                <div className="text-xs min-w-0">
                  {roles === undefined ? (
                    <span className="text-slate-500">Checking who can open their app…</span>
                  ) : roles === null ? (
                    <span className="text-amber-700 font-semibold">Could not read the access records here. Press Check &amp; repair access.</span>
                  ) : staffList.filter(needsAccessFix).length === 0 ? (
                    <span className="text-emerald-700 font-semibold">Everyone&apos;s app access is in order.</span>
                  ) : (
                    <span className="text-red-700 font-semibold">
                      {staffList.filter(needsAccessFix).length} staff can&apos;t open their app yet. See the red notes below, or press Check &amp; repair access.
                    </span>
                  )}
                  {checkNote && <span className="block text-slate-500 mt-0.5">{checkNote}</span>}
                </div>
                <button type="button" className="gd-btn-a shrink-0" disabled={repairBusy !== null} onClick={() => runAccessCheck()}>
                  {repairBusy === 'ALL' ? 'Checking…' : 'Check & repair access'}
                </button>
              </div>

              {/* Staff Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Subordinate Staff Cards */}
                {filteredStaff.map((staff) => (
                    <div
                      key={staff.id}
                      className="bg-white rounded-[24px] p-4 shadow-xs border border-slate-100 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-sm font-bold text-slate-900">{staff.name}</h4>
                              <span
                                className={`text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase ${
                                  staff.status === 'ACTIVE'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {staff.status}
                              </span>
                              {accessBadge(staff)}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">{roleLabels[staff.role] || staff.role}</p>
                          </div>
                        </div>

                        <p className="text-xs text-slate-500">📍 {staff.facilityOrRoute}</p>

                        <div className="bg-[#F8F8FC] rounded-xl p-2.5 space-y-1.5 text-xs border border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">User ID:</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-slate-900 text-[11px] font-bold">{staff.username}</span>
                              <button
                                onClick={() => handleCopy(staff.username, 'User ID')}
                                className="text-slate-400 hover:text-slate-700 text-[10px] cursor-pointer"
                              >
                                Copy
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">Auth:</span>
                            <span className="font-mono text-emerald-700 text-[10px] font-bold">Firebase Auth Protected</span>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 text-[10px] text-slate-400">
                            <span>Phone: {staff.phone || 'N/A'}</span>
                            <span className="font-medium text-slate-700">{staff.salaryOrRate}</span>
                          </div>
                        </div>
                      </div>

                      {needsAccessFix(staff) && (
                        <div className="rounded-xl bg-red-50 text-red-800 text-[11px] p-2.5 space-y-1.5">
                          <p>{accessProblems[staff.id] || "This person can't open their app yet."}</p>
                          <button
                            type="button"
                            disabled={repairBusy !== null}
                            onClick={() => runAccessCheck(staff.id)}
                            className="font-semibold underline cursor-pointer disabled:opacity-60"
                          >
                            {repairBusy === staff.id ? 'Fixing…' : 'Fix access'}
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(staff)}
                          className={`text-[11px] font-medium cursor-pointer ${
                            staff.status === 'ACTIVE'
                              ? 'text-amber-600 hover:text-amber-700'
                              : 'text-emerald-600 hover:text-emerald-700'
                          }`}
                        >
                          {staff.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>

                        <SetStaffPasswordButton staff={staff} />

                        <button
                          type="button"
                          onClick={async () => {
                            if (confirm(`Delete account for ${staff.name}?`)) {
                              const ok = await deleteStaffAccount(staff.id);
                              triggerToast(
                                ok ? `Deleted ${staff.name}` : `Could not delete ${staff.name}, so nothing was deleted. Check your internet and try again.`,
                                ok ? 4000 : 8000
                              );
                            }
                          }}
                          className="text-[11px] text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                ))}
              </div>
            </div>
          )}
      </main>


      {/* ─── MODAL: BROADCAST ALERT ─── */}
      {showBroadcastModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Broadcast Field Alert</h3>
            <p className="text-xs text-slate-400 mt-0.5">Instant notification via SMS & WhatsApp</p>

            <form onSubmit={handleSendBroadcast} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Group</label>
                <select
                  value={broadcastTarget}
                  onChange={(e) => setBroadcastTarget(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6]"
                >
                  <option value="ALL">All Staff (Delivery, Managers, Farmers)</option>
                  <option value="RIDERS">Delivery Partners Only</option>
                  <option value="MANAGERS">Warehouse Managers Only</option>
                  <option value="FARMERS">Dairy Farmers Only</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Message Content</label>
                <textarea
                  rows={3}
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Enter message..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6] resize-none"
                  required
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#7C5CE6] hover:bg-[#6A47DD] text-white font-bold py-2.5 rounded-xl shadow-md cursor-pointer"
                >
                  Send
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD STAFF ─── */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Provision Staff Credentials</h3>
            <p className="text-xs text-slate-400 mt-0.5">Assign administrative role, User ID, and password</p>

            <form onSubmit={handleAddStaffSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6]"
                >
                  <option value="RIDER">Delivery Partner</option>
                  <option value="WAREHOUSE">Warehouse Manager</option>
                  <option value="TRANSPORTER">Transporter & Logistics</option>
                  <option value="SUPPLIER">Procurement Center (Farmer)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kadam"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6]"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Registered Mobile (+91) *</label>
                <input
                  type="tel"
                  maxLength={PHONE_BOX_MAX}
                  placeholder="98XXXXXXXX"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: tenDigits(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Username</label>
                  <input
                    type="text"
                    placeholder="ramesh.kadam"
                    value={formData.username || ''}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6]"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Initial Password (min 6)</label>
                  <input
                    type="text"
                    minLength={6}
                    placeholder="8-char PIN"
                    value={formData.password || ''}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-mono outline-none focus:border-[#7C5CE6]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Assigned Route / Facility</label>
                <input
                  type="text"
                  placeholder="Satara City"
                  value={formData.facilityOrRoute || ''}
                  onChange={(e) => setFormData({ ...formData, facilityOrRoute: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs outline-none focus:border-[#7C5CE6]"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#7C5CE6] hover:bg-[#6A47DD] text-white font-bold py-2.5 rounded-xl shadow-md cursor-pointer"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
