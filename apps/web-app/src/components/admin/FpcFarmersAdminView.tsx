'use client';

import React, { useState, useEffect } from 'react';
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

interface FarmerApplication {
  id: string;
  applicationId: string;
  fullName: string;
  mobile: string;
  altMobile?: string;
  email?: string;
  dob?: string;
  address: {
    village: string;
    taluka: string;
    district: string;
    pincode: string;
    residentialAddress?: string;
  };
  agriculturalDetails: {
    occupation: string;
    experienceYears: number;
    farmingType: string;
    landAcres: number;
    landOwnership: string;
    majorCrops?: string;
    existingCoop?: string;
  };
  livestockDetails: {
    cows: number;
    buffaloes: number;
    lactatingCows: number;
    lactatingBuffaloes: number;
    breeds?: string;
    totalLivestock: number;
  };
  milkProduction: {
    cowMilkLPD: number;
    buffaloMilkLPD: number;
    totalDailyMilk: number;
    morningLPD: number;
    eveningLPD: number;
    supplyToGDLPD: number;
    currentBuyer?: string;
    currentRate?: number;
    milkingMethod?: string;
    chillingFacility?: string;
  };
  serviceInterests: string[];
  membershipDetails: {
    proposedAmount: number;
    paymentStatus: string;
    preferredShift: string;
    expectedJoiningDate?: string;
    referralCode?: string;
  };
  applicationStatus: string;
  verificationStatus: string;
  createdAt: string;
  updatedAt?: string;
}

export default function FpcFarmersAdminView() {
  const [applications, setApplications] = useState<FarmerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedApp, setSelectedApp] = useState<FarmerApplication | null>(null);
  const [actionNotice, setActionNotice] = useState('');

  // Real-time Firestore sync from farmerApplications
  useEffect(() => {
    try {
      const q = query(collection(db, 'farmerApplications'), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list: FarmerApplication[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as any),
          }));
          setApplications(list);
          setLoading(false);
        },
        (err) => {
          console.warn('Firestore FPC admin notice:', err);
          setLoading(false);
        }
      );
      return () => unsub();
    } catch (e) {
      setLoading(false);
    }
  }, []);

  const handleUpdateStatus = async (appId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'farmerApplications', appId), {
        applicationStatus: newStatus,
        verificationStatus: newStatus === 'APPROVED' ? 'VERIFIED' : 'UNDER_REVIEW',
        updatedAt: new Date().toISOString(),
      });
      await setDoc(doc(db, 'farmer_application_status', appId), {
        applicationId: appId,
        applicationStatus: newStatus,
        verificationStatus: newStatus === 'APPROVED' ? 'VERIFIED' : 'UNDER_REVIEW',
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setActionNotice(`Status updated to ${newStatus} for Application #${appId}`);
      setTimeout(() => setActionNotice(''), 4000);
      if (selectedApp && selectedApp.id === appId) {
        setSelectedApp((prev) => (prev ? { ...prev, applicationStatus: newStatus } : null));
      }
    } catch (err: any) {
      console.error('Update status error:', err);
      alert('Failed to update status: ' + err.message);
    }
  };

  // KPI Calculations
  const totalApps = applications.length;
  const pendingApps = applications.filter((a) => a.applicationStatus === 'SUBMITTED' || a.applicationStatus === 'UNDER_REVIEW').length;
  const approvedApps = applications.filter((a) => a.applicationStatus === 'APPROVED').length;
  const totalCows = applications.reduce((sum, a) => sum + (a.livestockDetails?.cows || 0), 0);
  const totalBuffaloes = applications.reduce((sum, a) => sum + (a.livestockDetails?.buffaloes || 0), 0);
  const totalPotentialMilkLPD = applications.reduce((sum, a) => sum + (a.milkProduction?.supplyToGDLPD || 0), 0);
  const uniqueVillages = new Set(applications.map((a) => a.address?.village?.trim()).filter(Boolean)).size;

  // Filtered List
  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      !search ||
      app.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      app.mobile?.includes(search) ||
      app.applicationId?.toLowerCase().includes(search.toLowerCase()) ||
      app.address?.village?.toLowerCase().includes(search.toLowerCase()) ||
      app.address?.taluka?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || app.applicationStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-5 w-full animate-fadeIn pb-12">
      {/* ─── ACTION NOTICE TOAST ─── */}
      {actionNotice && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-800 flex items-center justify-between shadow-sm">
          <span>✓ {actionNotice}</span>
          <button onClick={() => setActionNotice('')} className="text-emerald-600 hover:text-emerald-900 font-bold ml-2">
            ✕
          </button>
        </div>
      )}

      {/* ─── MODULE TOP BANNER ─── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-5 rounded-3xl bg-gradient-to-r from-[#10243A] via-[#1A3654] to-[#2B6337] text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-2xl border border-white/20 shrink-0">
            🌾
          </div>
          <div>
            <h2 className="text-lg font-black tracking-wide flex items-center gap-2">
              <span>GD GRAMSHAKTI FPC</span>
              <span className="text-[10px] bg-[#367B45] text-white px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                Farmer Onboarding
              </span>
            </h2>
            <p className="text-xs text-white/75 mt-0.5">
              Digital farmer membership pipeline, livestock verification & milk procurement onboarding
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-emerald-300">
            ₹1,000 / Annual Membership
          </span>
        </div>
      </div>

      {/* ─── KPI METRICS TILES ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Applications</span>
          <span className="text-2xl font-black text-[#10243A] font-mono">{totalApps}</span>
          <span className="text-[10px] text-slate-500">Registered Leads</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Pending Review</span>
          <span className="text-2xl font-black text-amber-600 font-mono">{pendingApps}</span>
          <span className="text-[10px] text-amber-700">Verification Queue</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Approved Members</span>
          <span className="text-2xl font-black text-emerald-600 font-mono">{approvedApps}</span>
          <span className="text-[10px] text-emerald-700">Board Confirmed</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider">Potential Supply</span>
          <span className="text-2xl font-black text-sky-700 font-mono">{totalPotentialMilkLPD} <span className="text-xs font-sans">LPD</span></span>
          <span className="text-[10px] text-slate-500">Declared Daily Milk</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Total Livestock</span>
          <span className="text-2xl font-black text-indigo-700 font-mono">{totalCows + totalBuffaloes}</span>
          <span className="text-[10px] text-slate-500">{totalCows} Cows · {totalBuffaloes} Buf</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">Villages Covered</span>
          <span className="text-2xl font-black text-teal-700 font-mono">{uniqueVillages}</span>
          <span className="text-[10px] text-slate-500">Across Satara</span>
        </div>
      </div>

      {/* ─── SEARCH & FILTER CONTROLS ─── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, village, ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-[#367B45] focus:bg-white transition-all"
          />
          <span className="absolute left-3 top-2.5 text-xs text-slate-400">🔍</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Statuses' },
            { id: 'SUBMITTED', label: 'Submitted' },
            { id: 'UNDER_REVIEW', label: 'Under Review' },
            { id: 'FARM_VISIT', label: 'Farm Visit' },
            { id: 'APPROVED', label: 'Approved' },
            { id: 'REJECTED', label: 'Rejected' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                statusFilter === st.id
                  ? 'bg-[#10243A] text-white border-[#10243A] shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── FARMER APPLICATIONS TABLE ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Application ID</th>
                <th className="py-3 px-4">Farmer Details</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Livestock / Herd</th>
                <th className="py-3 px-4">Daily Supply</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <div className="w-6 h-6 border-2 border-[#367B45] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading farmer applications...</span>
                  </td>
                </tr>
              ) : filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <span className="text-2xl block mb-1">🌾</span>
                    <span>No farmer applications found. Leads will appear here automatically upon public registration.</span>
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#10243A]">
                      {app.applicationId}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{app.fullName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">+91 {app.mobile}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{app.address?.village || 'Satara'}</div>
                      <div className="text-[10px] text-slate-500">{app.address?.taluka?.split('(')[0]}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {app.livestockDetails?.totalLivestock || 0} Heads
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {app.livestockDetails?.cows || 0} Cow · {app.livestockDetails?.buffaloes || 0} Buf
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-[#367B45] font-mono">
                        {app.milkProduction?.supplyToGDLPD || 0} LPD
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {app.membershipDetails?.preferredShift || 'Both'} Shift
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          app.applicationStatus === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : app.applicationStatus === 'REJECTED'
                            ? 'bg-red-50 text-red-800 border-red-300'
                            : app.applicationStatus === 'FARM_VISIT'
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        {app.applicationStatus}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="py-1 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer transition-all border border-slate-300"
                      >
                        Inspect →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── APPLICATION INSPECTION MODAL ─── */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs font-bold text-[#367B45] uppercase tracking-wider block">
                  Farmer Membership Dossier
                </span>
                <h3 className="text-lg font-black text-[#10243A]">
                  {selectedApp.fullName} · {selectedApp.applicationId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-600 border-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Sections */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-[#10243A] block mb-1">📍 Personal & Address</span>
                <p>Phone: <strong>+91 {selectedApp.mobile}</strong></p>
                {selectedApp.altMobile && <p>Alt Phone: +91 {selectedApp.altMobile}</p>}
                <p>DOB: {selectedApp.dob || 'Not provided'}</p>
                <p>Village: <strong>{selectedApp.address?.village}</strong>, {selectedApp.address?.taluka}</p>
                <p>District: {selectedApp.address?.district} - {selectedApp.address?.pincode}</p>
                {selectedApp.address?.residentialAddress && <p>Address: {selectedApp.address.residentialAddress}</p>}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-[#10243A] block mb-1">🚜 Farming & Land</span>
                <p>Occupation: <strong>{selectedApp.agriculturalDetails?.occupation}</strong></p>
                <p>Experience: {selectedApp.agriculturalDetails?.experienceYears} Years</p>
                <p>Land: {selectedApp.agriculturalDetails?.landAcres} Acres ({selectedApp.agriculturalDetails?.landOwnership})</p>
                <p>Crops: {selectedApp.agriculturalDetails?.majorCrops || 'None'}</p>
                <p>Current Coop: {selectedApp.agriculturalDetails?.existingCoop || 'None'}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-[#10243A] block mb-1">🐄 Livestock & Breeds</span>
                <p>Cows: <strong>{selectedApp.livestockDetails?.cows}</strong> ({selectedApp.livestockDetails?.lactatingCows} milking)</p>
                <p>Buffaloes: <strong>{selectedApp.livestockDetails?.buffaloes}</strong> ({selectedApp.livestockDetails?.lactatingBuffaloes} milking)</p>
                <p>Breeds: {selectedApp.livestockDetails?.breeds || 'HF / Local'}</p>
                <p>Milking Method: {selectedApp.milkProduction?.milkingMethod || 'Manual'}</p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                <span className="font-bold text-[#367B45] block mb-1">🥛 Milk Procurement Pipeline</span>
                <p>Total Production: <strong>{selectedApp.milkProduction?.totalDailyMilk} LPD</strong></p>
                <p className="text-emerald-800 font-bold">Offer to GD: {selectedApp.milkProduction?.supplyToGDLPD} LPD</p>
                <p>Shift: {selectedApp.membershipDetails?.preferredShift || 'Both'}</p>
                <p>Current Rate: ₹{selectedApp.milkProduction?.currentRate || 38}/L</p>
                <p>Current Buyer: {selectedApp.milkProduction?.currentBuyer || 'Local'}</p>
              </div>
            </div>

            {/* Services required */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="font-bold text-[#10243A] block mb-1">🌾 Requested Services & Products:</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {selectedApp.serviceInterests?.map((s) => (
                  <span key={s} className="px-2.5 py-0.5 rounded-full bg-white border border-slate-300 text-slate-800 text-[11px] font-semibold">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {/* Workflow Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedApp.id, 'APPROVED')}
                  className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer border-none"
                >
                  ✓ Approve Membership
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedApp.id, 'FARM_VISIT')}
                  className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer border-none"
                >
                  🚜 Schedule Farm Visit
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedApp.id, 'REJECTED')}
                  className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs cursor-pointer border-none"
                >
                  ✕ Reject
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
