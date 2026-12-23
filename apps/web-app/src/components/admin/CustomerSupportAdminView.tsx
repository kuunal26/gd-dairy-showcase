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
} from 'firebase/firestore';
import { COL_SUPPORT_TICKETS, SupportTicket } from '@/lib/models';

export default function CustomerSupportAdminView() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [resolutionText, setResolutionText] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Live Firestore sync from supportTickets
  useEffect(() => {
    try {
      const q = query(collection(db, COL_SUPPORT_TICKETS), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list: SupportTicket[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as any),
          }));
          setTickets(list);
          setLoading(false);
        },
        (err) => {
          console.warn('Admin support tickets sync notice:', err);
          setLoading(false);
        }
      );
      return () => unsub();
    } catch (e) {
      setLoading(false);
    }
  }, []);

  const handleUpdateStatus = async (ticketId: string, newStatus: SupportTicket['status'], note?: string) => {
    try {
      await updateDoc(doc(db, COL_SUPPORT_TICKETS, ticketId), {
        status: newStatus,
        adminNotes: note ?? (selectedTicket?.adminNotes || ''),
        updatedAt: new Date().toISOString(),
      });
      setToastMsg(`Ticket ${ticketId} marked as ${newStatus}`);
      setTimeout(() => setToastMsg(''), 4000);
      if (selectedTicket && selectedTicket.id === ticketId) {
        setSelectedTicket((prev) => (prev ? { ...prev, status: newStatus, adminNotes: note ?? prev.adminNotes } : null));
      }
    } catch (err: any) {
      console.error('Update ticket error:', err);
      alert('Failed to update ticket: ' + err.message);
    }
  };

  // KPIs
  const totalTickets = tickets.length;
  const openTickets = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressTickets = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedTickets = tickets.filter((t) => t.status === 'RESOLVED').length;
  const orderIssues = tickets.filter((t) => t.orderId || t.category?.includes('Order') || t.category?.includes('Replace') || t.category?.includes('Refund')).length;

  // Filtered
  const filteredTickets = tickets.filter((t) => {
    const qLower = search.toLowerCase();
    const matchesSearch =
      !search ||
      t.customerName?.toLowerCase().includes(qLower) ||
      t.customerPhone?.includes(search) ||
      t.ticketNumber?.toLowerCase().includes(qLower) ||
      t.orderId?.toLowerCase().includes(qLower) ||
      t.message?.toLowerCase().includes(qLower);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'OPEN' && t.status === 'OPEN') ||
      (statusFilter === 'IN_PROGRESS' && t.status === 'IN_PROGRESS') ||
      (statusFilter === 'RESOLVED' && t.status === 'RESOLVED') ||
      (statusFilter === 'ORDER_ISSUES' && Boolean(t.orderId || t.category?.includes('Order'))) ||
      (statusFilter === 'FEEDBACK' && t.category?.includes('Feedback'));

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-5 w-full animate-fadeIn pb-12">
      {/* Toast */}
      {toastMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-800 flex items-center justify-between shadow-sm">
          <span>✓ {toastMsg}</span>
          <button onClick={() => setToastMsg('')} className="text-emerald-600 hover:text-emerald-900 font-bold ml-2">
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-5 rounded-3xl bg-gradient-to-r from-[#0068A6] via-[#0079BF] to-[#008ADB] text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-2xl border border-white/20 shrink-0">
            🎧
          </div>
          <div>
            <h2 className="text-lg font-black tracking-wide flex items-center gap-2">
              <span>Customer Support &amp; Order Issue Desk</span>
              <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                Satara Operations
              </span>
            </h2>
            <p className="text-xs text-white/80 mt-0.5">
              Review customer complaints, inspect product defect photos, verify orders, and issue refunds or replacements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 text-white">
            Satara Helpline: 0000000000
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Tickets</span>
          <span className="text-2xl font-black text-slate-900 font-mono">{totalTickets}</span>
          <span className="text-[10px] text-slate-500">All Time</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Open Attention</span>
          <span className="text-2xl font-black text-amber-600 font-mono">{openTickets}</span>
          <span className="text-[10px] text-amber-700">Awaiting Action</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider">Order Issues</span>
          <span className="text-2xl font-black text-sky-700 font-mono">{orderIssues}</span>
          <span className="text-[10px] text-sky-800">Defects &amp; Drops</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">In Progress</span>
          <span className="text-2xl font-black text-blue-700 font-mono">{inProgressTickets}</span>
          <span className="text-[10px] text-blue-800">Being Handled</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-1">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Resolved</span>
          <span className="text-2xl font-black text-emerald-700 font-mono">{resolvedTickets}</span>
          <span className="text-[10px] text-emerald-800">Closed Successfully</span>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, phone, order #, message..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-[#0079BF] focus:bg-white transition-all"
          />
          <span className="absolute left-3 top-2.5 text-xs text-slate-400">🔍</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'OPEN', label: `Open (${openTickets})` },
            { id: 'ORDER_ISSUES', label: 'Order Complaints' },
            { id: 'FEEDBACK', label: 'Feedback' },
            { id: 'IN_PROGRESS', label: 'In Progress' },
            { id: 'RESOLVED', label: 'Resolved' },
          ].map((flt) => (
            <button
              key={flt.id}
              onClick={() => setStatusFilter(flt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                statusFilter === flt.id
                  ? 'bg-[#0079BF] text-white border-[#0079BF] shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {flt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Category &amp; Order</th>
                <th className="py-3 px-4">Photo Evidence</th>
                <th className="py-3 px-4">Message / Rating</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <div className="w-6 h-6 border-2 border-[#0079BF] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading customer support tickets...</span>
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <span className="text-2xl block mb-1">✓</span>
                    <span>No customer tickets match this filter. Customer requests submitted from the store will appear here in real-time.</span>
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      <div>{t.ticketNumber || t.id.slice(-6)}</div>
                      <div className="text-[10px] text-slate-400 font-sans">
                        {new Date(t.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{t.customerName}</div>
                      <a
                        href={`tel:${t.customerPhone}`}
                        className="text-[11px] text-[#0079BF] font-mono hover:underline inline-flex items-center gap-1"
                      >
                        📞 {t.customerPhone}
                      </a>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] border border-slate-200">
                        {t.category}
                      </span>
                      {t.orderDetails && (
                        <div className="text-[11px] text-[#0079BF] font-medium mt-1">
                          📦 {t.orderDetails}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {t.photoUrl ? (
                        <div className="relative group/img cursor-pointer" onClick={() => setPreviewPhoto(t.photoUrl!)}>
                          <img
                            src={t.photoUrl}
                            alt="Defect proof"
                            className="w-12 h-12 object-cover rounded-xl border border-slate-200 shadow-2xs group-hover/img:scale-105 transition-transform"
                          />
                          <span className="absolute inset-0 bg-black/30 rounded-xl flex items-center justify-center text-white text-[10px] opacity-0 group-hover/img:opacity-100 transition-opacity font-bold">
                            View
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No photo</span>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">{t.message}</p>
                      {t.rating && (
                        <span className="text-[10px] text-amber-600 font-bold block mt-0.5">
                          ★ Rated {t.rating} / 5
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          t.status === 'RESOLVED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : t.status === 'IN_PROGRESS'
                            ? 'bg-blue-50 text-blue-800 border-blue-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTicket(t);
                          setResolutionText(t.adminNotes || '');
                        }}
                        className="py-1 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer border border-slate-300"
                      >
                        Action →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-w-lg w-full bg-white rounded-3xl p-4 overflow-hidden shadow-2xl flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Attached Product / Defect Photo</span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-600 border-none cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="w-full max-h-[70vh] overflow-hidden rounded-2xl border border-slate-200 flex items-center justify-center bg-slate-900">
              <img src={previewPhoto} alt="Product evidence full" className="max-w-full max-h-[70vh] object-contain" />
            </div>
            <div className="flex justify-end">
              <a
                href={previewPhoto}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-[#0079BF] hover:underline"
              >
                Open Original in New Tab ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Ticket Action Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Support Ticket Action
                </span>
                <h3 className="text-base font-black text-slate-900">
                  {selectedTicket.ticketNumber || selectedTicket.id} · {selectedTicket.customerName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-600 border-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Category: {selectedTicket.category}</span>
                <a href={`tel:${selectedTicket.customerPhone}`} className="text-[#0079BF] font-bold">
                  📞 Call {selectedTicket.customerPhone}
                </a>
              </div>
              {selectedTicket.orderDetails && (
                <p className="text-slate-600 font-medium">📦 Order: {selectedTicket.orderDetails}</p>
              )}
              <p className="text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200 mt-1">
                &ldquo;{selectedTicket.message}&rdquo;
              </p>
              {selectedTicket.rating && (
                <span className="text-amber-600 font-bold">★ Rating: {selectedTicket.rating}/5</span>
              )}
            </div>

            {selectedTicket.photoUrl && (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <img
                  src={selectedTicket.photoUrl}
                  alt="Defect proof"
                  className="w-16 h-16 object-cover rounded-xl border border-slate-300 shadow-2xs cursor-pointer"
                  onClick={() => setPreviewPhoto(selectedTicket.photoUrl!)}
                />
                <div>
                  <span className="font-bold text-slate-900 block">Product Defect Attached</span>
                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(selectedTicket.photoUrl!)}
                    className="text-xs text-[#0079BF] font-bold hover:underline bg-transparent border-none cursor-pointer p-0 mt-0.5"
                  >
                    Click to enlarge photo 🔍
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Resolution Note / Dispatch Action:
              </label>
              <textarea
                rows={2}
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                placeholder="e.g. Dispatched replacement cow milk pouch via morning route / Refund credited to wallet..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-[#0079BF]"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedTicket.id, 'RESOLVED', resolutionText)}
                  className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer border-none"
                >
                  ✓ Mark Resolved
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedTicket.id, 'IN_PROGRESS', resolutionText)}
                  className="py-2 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer border-none"
                >
                  ⏳ In Progress
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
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
