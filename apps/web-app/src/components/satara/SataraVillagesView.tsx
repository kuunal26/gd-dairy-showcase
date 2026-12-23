'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import SataraNav from './SataraNav';
import { SATARA_VILLAGE_DIRECTORY, SataraVillageRecord } from '@/lib/aifData';

export default function SataraVillagesView() {
  const [phaseFilter, setPhaseFilter] = useState<'ALL' | 'Phase 1' | 'Phase 2' | 'Phase 3'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SELECTED' | 'SURVEY_UNDERWAY' | 'PENDING_REVIEW'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredVillages = SATARA_VILLAGE_DIRECTORY.filter((vil) => {
    if (phaseFilter !== 'ALL' && vil.phase !== phaseFilter) return false;
    if (statusFilter !== 'ALL' && vil.status !== statusFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        vil.name.toLowerCase().includes(term) ||
        vil.nameMarathi.includes(term) ||
        vil.taluka.toLowerCase().includes(term) ||
        vil.villageId.toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <SataraNav />

      {/* Header */}
      <section className="bg-gradient-to-b from-[#142C44] to-[#204467] text-white py-12 px-4 sm:px-6 border-b border-amber-900/50">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30 text-xs font-bold mb-3">
            <span>📍 SATARA GRAM PANCHAYAT REGISTRY</span>
            <span>•</span>
            <span className="text-amber-300">Handbook V7.0 R20 Directory</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Verified Village Clusters &amp; Feedstock Survey
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Public register of surveyed village clusters across Satara District. Displays feedstock volume,
            Gram Panchayat resolution status, land availability, and multi-criteria screening scores.
          </p>
        </div>
      </section>

      {/* Filter Cockpit */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Search Village or Taluka
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Khed, Karad, Wai, Rahimatpur..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-[#8B6F2E]"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Filter by Implementation Phase
              </label>
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none"
              >
                <option value="ALL">All Phases (100 Villages)</option>
                <option value="Phase 1">Phase 1: Anchor Hubs (10 Plants)</option>
                <option value="Phase 2">Phase 2: District Expansion (50 Villages)</option>
                <option value="Phase 3">Phase 3: Central Complex (100 Villages)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Filter by Survey Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="SELECTED">Selected &amp; Approved (Panchayat Consent)</option>
                <option value="SURVEY_UNDERWAY">Survey Underway</option>
                <option value="PENDING_REVIEW">Pending Review</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Showing <strong>{filteredVillages.length}</strong> village clusters</span>
            <span className="text-[11px] text-amber-800 font-medium">Last updated: 25 November 2026</span>
          </div>
        </div>

        {/* Village Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
          {filteredVillages.map((vil) => (
            <div
              key={vil.villageId}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-400/60 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    {vil.villageId} • PIN {vil.pincode}
                  </span>
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      vil.status === 'SELECTED'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : vil.status === 'SURVEY_UNDERWAY'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {vil.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <div>
                    <h3 className="text-base font-black text-slate-900 leading-tight">
                      {vil.name} <span className="text-xs font-bold text-slate-500 font-normal">({vil.nameMarathi})</span>
                    </h3>
                    <span className="text-xs font-semibold text-[#8B6F2E] block mt-0.5">
                      Taluka {vil.taluka}, Satara
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-[#142C44] font-mono leading-none block">
                      {vil.score}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Score / 100</span>
                  </div>
                </div>

                {/* Key Feedstock & Demographics */}
                <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block">Recoverable Waste:</span>
                    <strong className="text-slate-800 font-mono">{vil.dailyWasteTPD} TPD</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Agro Residues:</span>
                    <strong className="text-slate-800 font-mono">{vil.agriResidueTPD} TPD</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Land Available:</span>
                    <strong className="text-slate-800 font-mono">{vil.landAvailableAcres} Acres</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Panchayat Consent:</span>
                    <strong className={vil.panchayatApproval ? 'text-emerald-700' : 'text-amber-700'}>
                      {vil.panchayatApproval ? '✓ Approved' : '⏳ In Process'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded text-[10px]">
                  {vil.phase}
                </span>
                <span className="text-slate-400 text-[11px]">
                  {vil.population.toLocaleString('en-IN')} Residents
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Regulatory Protection Footnote (Handbook Page 21) */}
        <div className="mt-10 p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 space-y-1">
          <strong className="block font-bold">⚖️ Statutory Data Privacy &amp; Screening Notice (Rule SUR-03):</strong>
          <span>
            A village score is a preliminary techno-economic screening recommendation, not an administrative procurement approval or environmental permit.
            Private land coordinates, 7/12 landholder names, and confidential survey photos remain restricted to authorized administrative staff.
          </span>
        </div>
      </section>
    </div>
  );
}
