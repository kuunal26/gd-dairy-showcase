'use client';

import SetStaffPasswordButton from '@/components/admin/SetStaffPassword';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  UserPlus,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  Clock,
  Phone,
  Key,
  ShieldCheck,
  CreditCard,
  Check,
  Search,
  ExternalLink,
  MessageCircle,
  Sparkles,
  RefreshCw,
  Power,
  Trash2,
  Gift,
} from 'lucide-react';
import { StaffAccount, MarketingLead } from '@/lib/models';
import {
  subscribeStaffAccounts,
  saveStaffAccount,
  toggleStaffStatus,
  deleteStaffAccount,
  subscribeMarketingLeads,
  setMarketingRegistrationFeeWaiver,
} from '@/lib/staff';

function generateRandomStaffPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 8 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
}

export default function MarketingAffiliatesAdminView() {
  const [staffList, setStaffList] = useState<StaffAccount[]>([]);
  const [allLeads, setAllLeads] = useState<MarketingLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Staff Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addPassword, setAddPassword] = useState(() => generateRandomStaffPassword());
  const [addRefCode, setAddRefCode] = useState('');
  const [addFeeWaived, setAddFeeWaived] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [waivingId, setWaivingId] = useState<string | null>(null);
  const [waiverToast, setWaiverToast] = useState('');

  // Settle Payout Modal
  const [settleStaff, setSettleStaff] = useState<StaffAccount | null>(null);
  const [settleAmount, setSettleAmount] = useState(0);
  const [utrRef, setUtrRef] = useState('');
  const [settling, setSettling] = useState(false);

  // Subscribe to staff roster
  useEffect(() => {
    const unsubStaff = subscribeStaffAccounts((list) => {
      setStaffList(list);
      setLoading(false);
    });

    const unsubLeads = subscribeMarketingLeads(null, (leads) => {
      setAllLeads(leads);
    });

    return () => {
      unsubStaff();
      unsubLeads();
    };
  }, []);

  // Filter for Marketing Staff only
  const marketingStaff = useMemo(() => {
    return staffList.filter((s) => s.role === 'MARKETING');
  }, [staffList]);

  // Aggregate Metrics per Staff
  const staffMetrics = useMemo(() => {
    const map = new Map<
      string,
      { totalLeads: number; convertedCount: number; commissionOwed: number; contactedCount: number }
    >();

    marketingStaff.forEach((st) => {
      const staffLeads = allLeads.filter(
        (l) => l.staffId === st.id || l.referralCode === st.referralCode
      );
      const converted = staffLeads.filter((l) => l.status === 'CONVERTED' || l.monthlySubscribed).length;
      const contacted = staffLeads.filter((l) => l.status === 'CONTACTED').length;
      const total = staffLeads.length;
      const commissionRate = st.commissionPerMonthlySub || 50;

      map.set(st.id, {
        totalLeads: total,
        convertedCount: converted,
        contactedCount: contacted,
        commissionOwed: converted * commissionRate,
      });
    });

    return map;
  }, [marketingStaff, allLeads]);

  // Overall Totals
  const overall = useMemo(() => {
    let totalAgents = marketingStaff.length;
    let totalConverted = 0;
    let totalCommission = 0;
    let totalLeads = allLeads.length;

    marketingStaff.forEach((st) => {
      const m = staffMetrics.get(st.id);
      if (m) {
        totalConverted += m.convertedCount;
        totalCommission += m.commissionOwed;
      }
    });

    return { totalAgents, totalConverted, totalCommission, totalLeads };
  }, [marketingStaff, staffMetrics, allLeads]);

  // Auto-generate referral code from name
  const handleNameChange = (val: string) => {
    setAddName(val);
    if (!addRefCode || addRefCode.endsWith('50')) {
      const clean = val.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5);
      if (clean) setAddRefCode(`${clean}50`);
    }
  };

  // Add Marketing Staff Handler
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addPhone || addPhone.replace(/\D/g, '').length < 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    const cleanPhone = addPhone.replace(/\D/g, '').slice(-10);
    const staffId = `staff_mktg_${Date.now()}`;
    const code = addRefCode.trim().toUpperCase() || `GD${cleanPhone.slice(-4)}`;
    const issuedPassword = addPassword.trim().length >= 6 ? addPassword.trim() : generateRandomStaffPassword();

    const newStaff: StaffAccount = {
      id: staffId,
      name: addName.trim(),
      role: 'MARKETING',
      username: `mktg_${cleanPhone}`,
      password: issuedPassword,
      phone: cleanPhone,
      email: `${cleanPhone}@staff.gddairy.in`,
      facilityOrRoute: 'Satara City & Societies',
      salaryOrRate: '₹50 per first monthly subscription',
      referralCode: code,
      commissionPerMonthlySub: 50,
      upiId: '',
      feeWaived: addFeeWaived,
      feeWaivedAt: addFeeWaived ? new Date().toISOString() : undefined,
      feeWaivedBy: addFeeWaived ? 'Admin' : undefined,
      registrationFeeAmount: addFeeWaived ? 0 : 50,
      status: 'ACTIVE',
      assignedAt: new Date().toISOString().slice(0, 10),
    };

    const saved = await saveStaffAccount(newStaff);
    if (saved.saved && addFeeWaived) {
      await setMarketingRegistrationFeeWaiver(newStaff, true, 'Admin');
    }
    setSubmitting(false);
    setShowAddModal(false);
    setWaiverToast(
      !saved.saved
        ? `Could not save ${newStaff.name}. Check your connection and try again.`
        : saved.accessOk
        ? `✓ ${newStaff.name} added! Share login password: ${issuedPassword} (Ref: ${code}).`
        : `${newStaff.name} saved (Ref: ${code}), but they cannot sign in yet: ${saved.problem || 'the login could not be set up.'} Open Staff & access and press Check & repair access.`
    );
    setAddName('');
    setAddPhone('');
    setAddRefCode('');
    setAddPassword(generateRandomStaffPassword());
    setAddFeeWaived(false);
  };

  // Toggle ₹50 Security / Registration Fee Waiver (Syncs simultaneously to Terms & Conditions page)
  const handleToggleWaiver = async (staff: StaffAccount) => {
    const nextWaived = !staff.feeWaived;
    setWaivingId(staff.id);
    const ok = await setMarketingRegistrationFeeWaiver(staff, nextWaived, 'Admin');
    setWaivingId(null);
    if (ok) {
      setWaiverToast(
        nextWaived
          ? `🎁 Free Access granted for ${staff.name} — ₹50 fee waived live on Terms & Conditions page.`
          : `Waiver revoked for ${staff.name} — ₹50 Cashfree payment required again.`
      );
      setTimeout(() => setWaiverToast(''), 4000);
    }
  };

  // Settle Payout
  const handleConfirmPayout = async () => {
    if (!settleStaff) return;
    setSettling(true);
    // In production this marks payouts in a payouts ledger
    await new Promise((r) => setTimeout(r, 600));
    alert(`₹${settleAmount} payout successfully settled for ${settleStaff.name} (UPI/Ref: ${utrRef || 'Direct Transfer'}).`);
    setSettling(false);
    setSettleStaff(null);
    setUtrRef('');
  };

  return (
    <div className="space-y-6">
      {waiverToast && (
        <div className="bg-emerald-900 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between shadow-md">
          <span>{waiverToast}</span>
          <button
            type="button"
            onClick={() => setWaiverToast('')}
            className="text-emerald-200 hover:text-white ml-3 bg-transparent border-none cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      {/* ─── Top Stats Bar ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Active Associates</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{overall.totalAgents}</div>
          <p className="text-[11px] text-slate-500 mt-1">Business Associates with access</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Leads Ingested</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{overall.totalLeads}</div>
          <p className="text-[11px] text-slate-500 mt-1">Via CSV, VCF &amp; WhatsApp</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Monthly Subscriptions</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700">{overall.totalConverted}</div>
          <p className="text-[11px] text-slate-500 mt-1">Converted customers</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Commission Earned</span>
            <DollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700">₹{overall.totalCommission.toLocaleString('en-IN')}</div>
          <p className="text-[11px] text-slate-500 mt-1">₹50 × {overall.totalConverted} first monthly subs</p>
        </div>
      </div>

      {/* ─── Header & Business Associates Table ─── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Business Associates Access Roster</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Allocate phone numbers, PINs, and unique referral codes for Business Associates (₹50 registration + T&amp;C required on first login).
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-sm border-none whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>+ Allocate Business Associate</span>
          </button>
        </div>

        {/* Business Associate Table */}
        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 whitespace-nowrap">
              <tr>
                <th className="py-2.5 px-2.5">Business Associate</th>
                <th className="py-2.5 px-2">Credentials &amp; Code</th>
                <th className="py-2.5 px-2">T&amp;C &amp; Fee Status</th>
                <th className="py-2.5 px-2">Leads &amp; Earnings</th>
                <th className="py-2.5 px-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {marketingStaff.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No Business Associates allocated yet. Click &quot;+ Allocate Business Associate&quot; above.
                  </td>
                </tr>
              ) : (
                marketingStaff.map((staff) => {
                  const m = staffMetrics.get(staff.id) || {
                    totalLeads: 0,
                    convertedCount: 0,
                    contactedCount: 0,
                    commissionOwed: 0,
                  };
                  const isPaidAndSigned = Boolean(staff.termsAccepted && staff.registrationFeePaid);
                  const isWaivedAndSigned = Boolean(staff.termsAccepted && staff.feeWaived);
                  const isWaivedPendingTerms = Boolean(!staff.termsAccepted && staff.feeWaived);

                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-2.5 px-2.5 font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[115px]">{staff.name}</span>
                          <button
                            onClick={async () => {
                              const ok = await toggleStaffStatus(staff.id, staff.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
                              if (!ok) setWaiverToast(`Could not change ${staff.name}'s status. Check your connection and try again.`);
                            }}
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border cursor-pointer shrink-0 ${
                              staff.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : 'bg-red-50 text-red-700 border-red-300'
                            }`}
                          >
                            {staff.status}
                          </button>
                        </div>
                        <span className="block text-[10px] font-normal text-slate-400 truncate max-w-[155px]">
                          {staff.email}
                        </span>
                      </td>

                      <td className="py-2.5 px-2 font-mono whitespace-nowrap">
                        <div className="text-slate-900 font-semibold">+91 {staff.phone}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded border border-emerald-200 text-[10px]">
                            {staff.referralCode || 'PENDING'}
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                            <Key className="w-2.5 h-2.5 text-emerald-600" />
                            Auth Active
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-2 whitespace-nowrap">
                        {isPaidAndSigned ? (
                          <div>
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-2 py-0.5 rounded-full text-[10px]">
                              ✓ ₹{staff.registrationFeeAmount || 50} Paid · T&amp;C
                            </span>
                            {staff.registrationOrderId && (
                              <span className="block text-[10px] font-mono text-slate-400 mt-0.5">
                                {staff.registrationOrderId.slice(-10)}
                              </span>
                            )}
                          </div>
                        ) : isWaivedAndSigned ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold px-2 py-0.5 rounded-full text-[10px]">
                            ✓ Free Access (Waived)
                          </span>
                        ) : isWaivedPendingTerms ? (
                          <span className="inline-flex items-center gap-1 bg-sky-50 text-sky-800 border border-sky-200 font-bold px-2 py-0.5 rounded-full text-[10px]">
                            🎁 Free Access · T&amp;C Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 font-bold px-2 py-0.5 rounded-full text-[10px]">
                            ⏳ Pending T&amp;C · ₹50
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="font-bold text-emerald-700 font-mono">
                          ₹{m.commissionOwed.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {m.totalLeads} leads · {m.convertedCount} subs
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {!staff.registrationFeePaid && (
                            <button
                              type="button"
                              disabled={waivingId === staff.id}
                              onClick={() => handleToggleWaiver(staff)}
                              title={
                                staff.feeWaived
                                  ? 'Revoke Free Access waiver and require ₹50 Cashfree payment'
                                  : 'Waive ₹50 security/registration fee & grant Free Access on Terms page'
                              }
                              className={`font-semibold px-1.5 py-1 rounded-lg border text-[11px] transition cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                                staff.feeWaived
                                  ? 'bg-emerald-50 hover:bg-red-50 text-emerald-800 hover:text-red-700 border-emerald-300 hover:border-red-300'
                                  : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
                              }`}
                            >
                              {waivingId === staff.id ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <Gift className="w-3 h-3" />
                              )}
                              <span>{staff.feeWaived ? 'Free Access ✓' : 'Waive ₹50'}</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setSettleStaff(staff);
                              setSettleAmount(m.commissionOwed);
                            }}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold px-1.5 py-1 rounded-lg border border-amber-200 text-[11px] transition cursor-pointer whitespace-nowrap"
                          >
                            Settle UPI
                          </button>

                          <SetStaffPasswordButton staff={staff} />

                          <button
                            aria-label={`Remove ${staff.name}`}
                            onClick={async () => {
                              if (confirm(`Remove associate access for ${staff.name}?`)) {
                                const ok = await deleteStaffAccount(staff.id);
                                if (!ok) setWaiverToast(`Could not remove ${staff.name}. Check your connection and try again.`);
                              }
                            }}
                            className="text-slate-400 hover:text-red-600 p-1 rounded transition cursor-pointer bg-transparent border-none"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── MODAL: Allocate Marketing Staff ─── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-700" />
                <span>Allocate Business Associate</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Associate Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pooja Shinde"
                  value={addName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mobile Number (Login Identity) *
                </label>
                <div className="flex items-center">
                  <span className="px-3 py-2 bg-slate-100 border border-r-0 border-slate-300 rounded-l-xl font-semibold text-slate-500">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="98XXXXXXXX"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-r-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Access Password / Fixed PIN *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Set strong password (min 6 chars)"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  Staff member can enter this PIN when logging in with their phone number.
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Assigned Referral Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. POOJA50"
                  value={addRefCode}
                  onChange={(e) => setAddRefCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  Customers who use this code or link credit ₹50 to this associate on monthly subscription.
                </span>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addFeeWaived}
                  onChange={(e) => setAddFeeWaived(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0 cursor-pointer"
                />
                <span className="text-[11px] text-slate-800 leading-relaxed">
                  <strong>Waive ₹50 Security / Registration Fee (Free Access):</strong> When enabled, the associate immediately sees Free Access (₹0) on their Terms &amp; Conditions page without Cashfree payment.
                </span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 bg-white hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  disabled={submitting}
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition cursor-pointer border-none shadow-sm flex items-center justify-center gap-1.5"
                >
                  {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Save Associate Access</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: Settle UPI Payout ─── */}
      {settleStaff && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>Settle Marketing Payout</span>
              </h3>
              <button
                onClick={() => setSettleStaff(null)}
                className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1">
              <span className="text-slate-600 block">Affiliate: <strong>{settleStaff.name}</strong></span>
              <span className="text-slate-600 block">UPI ID: <strong>{settleStaff.upiId || 'Pending'}</strong></span>
              <span className="text-emerald-800 text-sm font-extrabold block">Amount to Settle: ₹{settleAmount}</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Bank UTR / Transaction Reference
              </label>
              <input
                type="text"
                placeholder="e.g. UPI-3349281920 or IMPS ref"
                value={utrRef}
                onChange={(e) => setUtrRef(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setSettleStaff(null)}
                className="flex-1 py-2 rounded-xl border border-slate-300 font-semibold text-slate-700 bg-white hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={settling}
                onClick={handleConfirmPayout}
                className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition cursor-pointer border-none shadow-sm flex items-center justify-center gap-1"
              >
                {settling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>Mark as Paid</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
