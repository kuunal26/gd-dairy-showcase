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
import { COL_REFERRALS, ConsumerReferral } from '@/lib/models';
import { whatsappLink } from '@/lib/whatsapp';

export default function CustomerReferralsAdminView() {
  const [referrals, setReferrals] = useState<ConsumerReferral[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'NEW' | 'CONTACTED' | 'CONVERTED'>('ALL');
  const [toastMsg, setToastMsg] = useState('');

  // Live Firestore listener
  useEffect(() => {
    try {
      const q = query(collection(db, COL_REFERRALS), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list: ConsumerReferral[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as any),
          }));
          setReferrals(list);
          setLoading(false);
        },
        (err) => {
          console.warn('Admin referrals sync notice:', err);
          setLoading(false);
        }
      );
      return () => unsub();
    } catch (e) {
      setLoading(false);
    }
  }, []);

  const handleUpdateStatus = async (refId: string, newStatus: ConsumerReferral['status']) => {
    try {
      await updateDoc(doc(db, COL_REFERRALS, refId), {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      setReferrals((prev) =>
        prev.map((r) => (r.id === refId ? { ...r, status: newStatus } : r))
      );
      setToastMsg(`Referral marked as ${newStatus}`);
      setTimeout(() => setToastMsg(''), 3000);
    } catch (e) {
      console.warn('Update referral status error:', e);
    }
  };

  const filtered = referrals.filter((r) => {
    const matchesSearch =
      r.consumerName.toLowerCase().includes(search.toLowerCase()) ||
      r.consumerPhone.includes(search) ||
      r.referrerName.toLowerCase().includes(search.toLowerCase()) ||
      r.referrerPhone.includes(search);
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPoints = referrals.reduce((sum, r) => sum + (r.pointsEarned || 10), 0);
  const totalConverted = referrals.filter((r) => r.status === 'CONVERTED').length;

  const exportCsv = () => {
    const headers = ['ID,Referred Consumer Name,Consumer Mobile,Referrer Name,Referrer Mobile,Points Earned,Status,Date\n'];
    const rows = referrals.map(
      (r) =>
        `"${r.id}","${r.consumerName}","${r.consumerPhone}","${r.referrerName}","${r.referrerPhone}",${r.pointsEarned || 10},"${r.status}","${r.date || r.createdAt}"\n`
    );
    const blob = new Blob([...headers, ...rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `gddairy_referrals_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#1E1B2E] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2.5 border border-white/10 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header and KPI cards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>👥</span>
            <span>Customer Referrals &amp; Growth Leads</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time feed of consumers referred by existing customers (10 points awarded / 100 points = ₹1)
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs flex items-center gap-2 transition-all cursor-pointer shrink-0"
        >
          <span>📥</span>
          <span>Export Referrals CSV</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Referrals</span>
            <span className="text-lg">📈</span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{referrals.length}</div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Verified Satara contacts</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Points Distributed</span>
            <span className="text-lg">🪙</span>
          </div>
          <div className="text-2xl font-black text-[#0079BF] mt-1">{totalPoints} pts</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Equivalent to ₹{(totalPoints / 100).toFixed(2)} wallet credits</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Converted Customers</span>
            <span className="text-lg">🎯</span>
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{totalConverted}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Active milk subscribers</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search consumer or referrer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
          />
          <span className="absolute left-3 top-2.5 text-xs text-slate-400">🔍</span>
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'NEW', 'CONTACTED', 'CONVERTED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200/70 text-slate-600'
              }`}
            >
              {st === 'ALL' ? 'All Referrals' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Referrals Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Referred Consumer</th>
                <th className="py-3 px-4">Mobile Number</th>
                <th className="py-3 px-4">Referrer (Customer)</th>
                <th className="py-3 px-4">Reward Points</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Direct Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                    No referrals match your search or filters.
                  </td>
                </tr>
              ) : (
                filtered.map((ref) => {
                  const cleanPhone = ref.consumerPhone.replace(/\D/g, '');
                  const waUrl = whatsappLink(
                    [
                      `*नमस्कार ${ref.consumerName}!* 🙏`,
                      `मला ${ref.referrerName} यांच्याकडून समजले की आपण शुद्ध व ताज्या दुधाच्या शोधात आहात.`,
                      '*GD Dairy* चे १००% शुद्ध दूध व सात्विक तूप १ डिसेंबरपासून थेट आपल्या दारावर पोहोचत आहे! 🥛',
                      '*अधिक माहिती व सबस्क्रिप्शनसाठी:*\nhttps://gddairy.in',
                    ].join('\n\n'),
                    cleanPhone
                  );

                  return (
                    <tr key={ref.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                            {ref.consumerName.charAt(0).toUpperCase()}
                          </div>
                          <span>{ref.consumerName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                        +91 {cleanPhone}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900">{ref.referrerName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">+91 {ref.referrerPhone}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-black text-[#0079BF]">
                        +{ref.pointsEarned || 10} pts
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={ref.status || 'NEW'}
                          onChange={(e) => handleUpdateStatus(ref.id, e.target.value as any)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black border cursor-pointer outline-none transition-colors ${
                            ref.status === 'CONVERTED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : ref.status === 'CONTACTED'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="CONVERTED">CONVERTED</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] border border-emerald-200 flex items-center gap-1 transition-all"
                            title="Send WhatsApp Welcome message"
                          >
                            <span>💬</span>
                            <span>WhatsApp</span>
                          </a>
                          <a
                            href={`tel:+91${cleanPhone}`}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1 transition-all"
                            title="Call Consumer"
                          >
                            <span>📞</span>
                            <span>Call</span>
                          </a>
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
    </div>
  );
}
