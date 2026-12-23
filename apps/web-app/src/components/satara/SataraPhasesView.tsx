'use client';

import React from 'react';
import Link from 'next/link';
import SataraNav from './SataraNav';
import { SATARA_10000CR_PHASES } from '@/lib/aifData';

export default function SataraPhasesView() {
  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <SataraNav />

      {/* Header */}
      <section className="bg-gradient-to-b from-[#142C44] to-[#204467] text-white py-12 px-4 sm:px-6 border-b border-amber-900/50">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30 text-xs font-bold mb-3">
            <span>📊 THREE-STAGE DISTRICT ROLLOUT</span>
            <span>•</span>
            <span className="text-amber-300">Handbook V7.0 R20 Protocol</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Satara ₹10,000 Cr Implementation Phasing
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Detailed capital allocation schedules, engineering milestones, and capacity ramp curves
            from initial 10 pilot village hubs to the 100-village network with 3,000 TPD central bio-refinery.
          </p>
        </div>
      </section>

      {/* Phase Deep Dives */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {SATARA_10000CR_PHASES.map((phase, idx) => (
          <div
            key={phase.phaseId}
            className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-black text-[#8B6F2E] font-mono tracking-wider uppercase">
                  Stage {idx + 1} • {phase.phaseId}
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{phase.name}</h2>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-2xl font-black text-[#142C44] font-mono block">{phase.capexAmount}</span>
                <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block mt-0.5">
                  {phase.capacityTPD} TPD Capacity • {phase.villagesCount} Villages
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
              {phase.description}
            </p>

            {/* Milestones Checklist */}
            <div className="mt-6">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-3">
                Key Engineering &amp; Operational Milestones:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {phase.milestones.map((m, mIdx) => (
                  <div
                    key={mIdx}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 text-xs flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-amber-100 text-[#8B6F2E] font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      ✓
                    </span>
                    <span className="text-slate-700 leading-snug">{m}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Status Pill */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">
                Operating Status: <strong className="text-slate-900">{phase.status.replace(/_/g, ' ')}</strong>
              </span>
              <Link
                href="/satara-10000cr/villages"
                className="font-bold text-[#8B6F2E] hover:underline"
              >
                Inspect villages allocated to this phase →
              </Link>
            </div>
          </div>
        ))}

        {/* Footnote on Non-Additive Capacity (Handbook Page 19) */}
        <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-600 space-y-1">
          <strong className="text-slate-900 block font-bold">⚠️ Technical Specification Note (Handbook V7.0):</strong>
          <span>
            The 7,000 TPD cumulative capacity is the gross nominal processing stage capacity (4,000 TPD across 100 village units + 3,000 TPD central bio-refinery aggregation).
            Expenditure milestones are planning targets governed by Project Register P08.
          </span>
        </div>
      </section>
    </div>
  );
}
