'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  setDoc,
} from 'firebase/firestore';
import { COL_INVESTOR_APPLICATIONS, InvestorApplication } from '@/lib/models';
import { FPC_BANK_ACCOUNT } from '@/components/invest/investData';

export default function InvestorDeskAdminView() {
  const [applications, setApplications] = useState<InvestorApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedApp, setSelectedApp] = useState<InvestorApplication | null>(null);
  const [editStatus, setEditStatus] = useState<InvestorApplication['applicationStatus']>('SUBMITTED');
  const [editSurveyNo, setEditSurveyNo] = useState('');
  const [editDeedNo, setEditDeedNo] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Live Firestore sync from investorApplications
  useEffect(() => {
    try {
      const q = query(collection(db, COL_INVESTOR_APPLICATIONS), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list: InvestorApplication[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as any),
          }));
          setApplications(list);
          setLoading(false);
        },
        (err) => {
          console.warn('Investor applications sync notice:', err);
          setLoading(false);
        }
      );
      return () => unsub();
    } catch (e) {
      setLoading(false);
    }
  }, []);

  const handleOpenDetail = (app: InvestorApplication) => {
    setSelectedApp(app);
    setEditStatus(app.applicationStatus);
    setEditSurveyNo(app.allocatedSurveyNo || 'Survey No. 42/1, Khed, Satara');
    setEditDeedNo(app.mortgageDeedNumber || '');
    setAdminNote(app.adminNotes || '');
  };

  const handleSaveUpdate = async () => {
    if (!selectedApp) return;
    setSaving(true);
    try {
      const appId = selectedApp.applicationId || selectedApp.id;
      if (appId) {
        await updateDoc(doc(db, COL_INVESTOR_APPLICATIONS, appId), {
          applicationStatus: editStatus,
          allocatedSurveyNo: editSurveyNo,
          mortgageDeedNumber: editDeedNo,
          adminNotes: adminNote,
          updatedAt: new Date().toISOString(),
        });
        const certNo = `CERT-${appId.replace('GD-INV-', '')}`;
        await setDoc(doc(db, 'collateral_certificates', certNo), {
          certificateNo: certNo,
          applicationId: appId,
          investorNameMasked: selectedApp.applicantName ? `${selectedApp.applicantName[0]}*****` : 'Verified Partner',
          tier: selectedApp.tier || '',
          amount: selectedApp.proposedAmount || 0,
          allocatedAcreage: selectedApp.proposedAmount ? selectedApp.proposedAmount / 1000000 : 0,
          surveyNumber: editSurveyNo || 'Pending Allotment',
          mortgageDeedNumber: editDeedNo || 'Pending Execution',
          subRegistrarOffice: 'Sub-Registrar Office Satara',
          mutationOrderNo: editStatus === 'ACTIVE' ? 'REGISTERED' : 'PENDING',
          mutationStatus: editStatus === 'ACTIVE' ? 'CERTIFIED_712_BOZA_ENTERED' : 'APPLICATION_VERIFIED_MORTGAGE_IN_PROGRESS',
          status: editStatus,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }

      setToastMsg(`Application ${appId} updated to ${editStatus}`);
      setTimeout(() => setToastMsg(''), 4000);
      setSelectedApp(null);
      setSaving(false);
    } catch (err: any) {
      console.error('Update investor error:', err);
      alert('Failed to update application: ' + err.message);
      setSaving(false);
    }
  };

  // KPIs
  const totalApps = applications.length;
  const totalPledged = applications.reduce((acc, a) => acc + (a.proposedAmount || 0), 0);
  const activeCount = applications.filter((a) => a.applicationStatus === 'ACTIVE').length;
  const pendingMortgage = applications.filter((a) => a.applicationStatus === 'MORTGAGE_PENDING').length;
  const underReview = applications.filter((a) => a.applicationStatus === 'SUBMITTED' || a.applicationStatus === 'UNDER_REVIEW').length;

  // Filtered
  const filteredApps = applications.filter((a) => {
    const qLower = search.toLowerCase();
    const matchesSearch =
      !search ||
      a.applicantName?.toLowerCase().includes(qLower) ||
      a.phone?.includes(search) ||
      a.applicationId?.toLowerCase().includes(qLower) ||
      a.panNumber?.toLowerCase().includes(qLower) ||
      a.tier?.toLowerCase().includes(qLower);

    const matchesStatus =
      statusFilter === 'ALL' ||
      a.applicationStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-5 w-full animate-fadeIn pb-12">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-[#0E3813] text-white shadow-xl border border-emerald-500/40 text-xs font-bold animate-fadeIn">
          {toastMsg}
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0E3813] via-[#144718] to-[#0E3813] text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border border-emerald-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">💼</span>
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              GD Gramshakti FPC Limited
            </span>
          </div>
          <h2 className="text-2xl font-black mt-1">Investor Desk &amp; Land Collateral Ledger</h2>
          <p className="text-xs text-emerald-100/90 mt-1 max-w-xl">
            Manage institutional capital allocations, verify investor KYC, execute Sub-Registrar mortgage deeds,
            and monitor 7/12 Village Form boza mutations across the 50-acre farmland.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/invest"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 hover:text-white border border-emerald-700/60 font-bold text-xs transition-colors flex items-center gap-1.5"
          >
            <span>🌐 View Public Investor Portal</span>
            <span>↗</span>
          </Link>
          <Link
            href="/verify"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-xs transition-all flex items-center gap-1.5"
          >
            <span>🔍 QR Cert Validator</span>
          </Link>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Applications</span>
          <div className="text-2xl font-black text-slate-900 mt-1 font-mono">{totalApps}</div>
          <span className="text-[10px] text-slate-500 block mt-0.5">Pledged investors</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Capital Pledged</span>
          <div className="text-2xl font-black text-[#1B5E20] mt-1 font-mono">
            ₹{(totalPledged / 100000).toFixed(0)}L
          </div>
          <span className="text-[10px] text-slate-500 block mt-0.5">Across all tiers</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-amber-200 bg-amber-50/40 shadow-2xs">
          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Under Review</span>
          <div className="text-2xl font-black text-amber-900 mt-1 font-mono">{underReview}</div>
          <span className="text-[10px] text-amber-700 block mt-0.5">Pending KYC check</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-blue-200 bg-blue-50/40 shadow-2xs">
          <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Mortgage Pending</span>
          <div className="text-2xl font-black text-blue-900 mt-1 font-mono">{pendingMortgage}</div>
          <span className="text-[10px] text-blue-700 block mt-0.5">At Sub-Registrar Satara</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-emerald-200 bg-emerald-50/40 shadow-2xs col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Active Secured 7/12</span>
          <div className="text-2xl font-black text-emerald-900 mt-1 font-mono">{activeCount}</div>
          <span className="text-[10px] text-emerald-700 block mt-0.5">Boza entered on 7/12</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: 'ALL', label: 'All Applications' },
            { id: 'SUBMITTED', label: 'New Submitted' },
            { id: 'UNDER_REVIEW', label: 'Under Review' },
            { id: 'KYC_VERIFIED', label: 'KYC Verified' },
            { id: 'MORTGAGE_PENDING', label: 'Mortgage Pending' },
            { id: 'ACTIVE', label: 'Active Secured' },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setStatusFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === pill.id
                  ? 'bg-[#1B5E20] text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="w-full md:w-72">
          <input
            type="text"
            placeholder="Search by name, phone, PAN, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 outline-none focus:border-[#1B5E20]"
          />
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="py-3 px-4 font-bold">App ID &amp; Date</th>
                <th className="py-3 px-4 font-bold">Investor Name &amp; Contact</th>
                <th className="py-3 px-4 font-bold">PAN / KYC</th>
                <th className="py-3 px-4 font-bold">Tier &amp; Amount</th>
                <th className="py-3 px-4 font-bold">7/12 Land Parcel</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApps.length ? (
                filteredApps.map((app) => (
                  <tr key={app.id || app.applicationId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-slate-900 block">{app.applicationId}</span>
                      <span className="text-[10px] text-slate-400">
                        {app.createdAt ? app.createdAt.split('T')[0] : 'Today'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{app.applicantName}</span>
                      <a href={`tel:${app.phone}`} className="text-[#0079BF] hover:underline text-[11px] font-medium">
                        📞 {app.phone}
                      </a>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className="font-bold text-slate-800 block">{app.panNumber}</span>
                      <span className="text-[10px] text-slate-400">{app.maskedAadhaar || 'Aadhaar Verified'}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-black text-[#1B5E20] block text-sm">
                        ₹{(app.proposedAmount / 100000).toFixed(0)} Lakhs
                      </span>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                        {app.tier}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-[11px]">
                      <span className="font-medium text-slate-800 block">
                        {app.allocatedSurveyNo || 'Survey 42/1, Khed'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Deed: {app.mortgageDeedNumber || 'Pending Execution'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          app.applicationStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : app.applicationStatus === 'MORTGAGE_PENDING'
                            ? 'bg-blue-50 text-blue-800 border-blue-300'
                            : app.applicationStatus === 'KYC_VERIFIED'
                            ? 'bg-purple-50 text-purple-800 border-purple-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        {app.applicationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(app)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#1B5E20] font-bold text-xs transition-colors cursor-pointer"
                      >
                        Review / Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                    {loading ? 'Loading investor applications...' : 'No applications matching the current filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review & Edit Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative my-8">
            <button
              type="button"
              onClick={() => setSelectedApp(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm cursor-pointer"
            >
              ✕
            </button>

            <div className="border-b border-slate-100 pb-4">
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                Investor Application Review
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">{selectedApp.applicantName}</h3>
              <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                <span>App ID: <strong className="text-slate-800 font-mono">{selectedApp.applicationId}</strong></span>
                <span>•</span>
                <span>Phone: <strong className="text-slate-800">{selectedApp.phone}</strong></span>
                <span>•</span>
                <span>PAN: <strong className="text-slate-800 font-mono">{selectedApp.panNumber}</strong></span>
              </div>
            </div>

            {/* Investor Details Grid */}
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Nominee Details</span>
                <span className="font-bold text-slate-900 block mt-0.5">
                  {selectedApp.nominee?.name || 'Not provided'} ({selectedApp.nominee?.relationship || 'Spouse'})
                </span>
                <span className="text-[11px] text-slate-500">{selectedApp.nominee?.phone || 'No phone'}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Pledged Amount &amp; Tier</span>
                <span className="font-black text-[#1B5E20] text-sm block mt-0.5">
                  ₹{(selectedApp.proposedAmount / 100000).toFixed(0)} Lakhs ({selectedApp.tier})
                </span>
                <span className="text-[11px] text-slate-500">
                  Bank: {selectedApp.bankDetails?.bankName} ({selectedApp.bankDetails?.accountNumberMasked})
                </span>
              </div>
            </div>

            {/* Editable Collateral & Status Fields */}
            <div className="mt-5 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Application Lifecycle Status:</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-xs text-slate-900 outline-none focus:border-[#1B5E20]"
                >
                  <option value="SUBMITTED">SUBMITTED (Initial Review)</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW (Title &amp; Background Verification)</option>
                  <option value="KYC_VERIFIED">KYC_VERIFIED (Payment Confirmed via RTGS)</option>
                  <option value="MORTGAGE_PENDING">MORTGAGE_PENDING (Sub-Registrar Satara Appointment)</option>
                  <option value="ACTIVE">ACTIVE (7/12 Boza Officially Mutated)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Allocated 7/12 Survey No:</label>
                  <input
                    type="text"
                    value={editSurveyNo}
                    onChange={(e) => setEditSurveyNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 outline-none focus:border-[#1B5E20]"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Sub-Registrar Deed No:</label>
                  <input
                    type="text"
                    placeholder="e.g. SAT-MORT-2026/0412"
                    value={editDeedNo}
                    onChange={(e) => setEditDeedNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 font-mono outline-none focus:border-[#1B5E20]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Admin Internal Notes:</label>
                <textarea
                  rows={2}
                  placeholder="Record RTGS UTR number, appointment dates, or lawyer comments..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 outline-none focus:border-[#1B5E20]"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
              <Link
                href={`/verify?cert=${selectedApp.applicationId}`}
                target="_blank"
                className="text-xs text-[#0079BF] hover:underline font-bold"
              >
                Test in Public QR Validator ↗
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveUpdate}
                  className="px-5 py-2 rounded-xl bg-[#1B5E20] hover:bg-[#144718] text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
