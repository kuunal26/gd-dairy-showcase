'use client';

import React from 'react';
import Link from 'next/link';
import SataraNav from './SataraNav';
import { SATARA_10000CR_PHASES } from '@/lib/aifData';

export default function SataraOverviewView() {
  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#1E293B]">
      <SataraNav />

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#142C44] via-[#1E3B5C] to-[#2B527E] text-white py-14 px-4 sm:px-6 border-b border-amber-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-300/30 text-xs font-bold">
              🌾 SATARA DISTRICT RURAL MASTERPLAN
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
              ⚡ 7,000 TPD GROSS CAPACITY
            </span>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs font-bold">
              🏛️ FINANCED VIA GDBIOGAS AIF
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight max-w-4xl">
            Satara ₹10,000 Crore Bio-Energy &amp; Rural Industrialization Programme
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
            A district-wide bio-economy initiative deploying 100 decentralized 40 TPD Hydrothermal Carbonization (HTC)
            village plants and a 3,000 TPD central green bio-refinery. Ending agricultural waste burning, creating
            15,000+ rural green jobs, and supplying industrial clean biocoal to Maharashtra’s manufacturing belt.
          </p>

          {/* Key Metric Pillars */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-amber-200 uppercase tracking-wider block">
                Total Programme Capex
              </span>
              <span className="text-xl sm:text-2xl font-black text-white mt-1 block">
                ₹10,000 Crores
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                Phased 3-Stage Rollout
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-emerald-200 uppercase tracking-wider block">
                Village Units
              </span>
              <span className="text-xl sm:text-2xl font-black text-emerald-300 mt-1 block">
                100 Plants
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                40 TPD Decentralized per Village
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-sky-200 uppercase tracking-wider block">
                Gross Stage Capacity
              </span>
              <span className="text-xl sm:text-2xl font-black text-sky-300 mt-1 block">
                7,000 TPD
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                4,000 TPD Village + 3,000 TPD Refinery
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] font-bold text-purple-200 uppercase tracking-wider block">
                Annual Farmer Payout
              </span>
              <span className="text-xl sm:text-2xl font-black text-purple-200 mt-1 block">
                ₹350+ Crores
              </span>
              <span className="text-[11px] text-slate-300 mt-0.5 block">
                Direct Agro-Waste Procurement
              </span>
            </div>
          </div>

          {/* Quick Nav Action CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/satara-10000cr/phases"
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B6F2E] to-[#B84C16] hover:from-[#9E7F35] hover:to-[#CF5619] text-white font-black text-xs shadow-lg transition-all flex items-center gap-2"
            >
              <span>📊 Explore 3 Implementation Phases</span>
              <span>→</span>
            </Link>
            <Link
              href="/satara-10000cr/villages"
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold text-xs transition-all flex items-center gap-1.5"
            >
              <span>📍 View Verified Satara Villages Directory</span>
            </Link>
            <Link
              href="/gdbiogas-aif"
              className="px-5 py-3 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-300/40 text-purple-200 font-bold text-xs transition-all flex items-center gap-1.5"
            >
              <span>🏛️ GDBIOGAS AIF Financing Vehicle</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Blueprint Content Sections */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* The Closed-Loop Circular Equation */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-[#8B6F2E] uppercase tracking-wider block">
            System Design
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
            The Closed-Loop Circular Bio-Economy
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-3xl">
            Each village functions as an autonomous energy node. Organic inputs never leave the local taluka as waste;
            they are converted into fuel, plant nutrients, and high-value biochemicals.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between">
              <div>
                <span className="text-2xl block mb-2">🌾</span>
                <h3 className="text-sm font-black text-amber-950">1. Captive Agronomy</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  50 acres Super Napier &amp; Bamboo plantations per cluster + local sugarcane trash aggregation.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold text-amber-800 mt-3 pt-2 border-t border-amber-200">
                120 Tons/Acre/Year
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between">
              <div>
                <span className="text-2xl block mb-2">⚙️</span>
                <h3 className="text-sm font-black text-emerald-950">2. 40 TPD HTC Reaction</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Sub-critical hydrothermal carbonization at 220°C converts wet organic slurries into solid hydrochar in 4 hours.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-800 mt-3 pt-2 border-t border-emerald-200">
                14 TPD High-Calorific Biocoal
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col justify-between">
              <div>
                <span className="text-2xl block mb-2">🧪</span>
                <h3 className="text-sm font-black text-sky-950">3. Co-Product Valorization</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Process liquor is rich in potassium and nitrogen, separated into liquid organic fertilizer and bio-stimulants.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold text-sky-800 mt-3 pt-2 border-t border-sky-200">
                8 TPD Organic NPK Fertilizer
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 flex flex-col justify-between">
              <div>
                <span className="text-2xl block mb-2">🏭</span>
                <h3 className="text-sm font-black text-purple-950">4. Central Bio-Refinery</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Aggregates regional surplus for high-grade activated bio-carbon, green hydrogen synthesis, and export markets.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold text-purple-800 mt-3 pt-2 border-t border-purple-200">
                3,000 TPD Central Processing
              </span>
            </div>
          </div>
        </div>

        {/* 3-Phase Implementation Summary Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#8B6F2E] uppercase tracking-wider block">Execution Roadmap</span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">3 Phased Milestones</h2>
            </div>
            <Link
              href="/satara-10000cr/phases"
              className="text-xs font-bold text-[#8B6F2E] hover:underline flex items-center gap-1"
            >
              <span>View full phase breakdown</span>
              <span>→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SATARA_10000CR_PHASES.map((p) => (
              <div
                key={p.phaseId}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-black text-[#8B6F2E] font-mono">{p.phaseId}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                      {p.capacityTPD} TPD Capacity
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 mt-3">{p.name}</h3>
                  <div className="text-lg font-black text-[#142C44] mt-1 font-mono">{p.capexAmount}</div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{p.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Coverage Target:
                  </span>
                  <span className="text-xs font-bold text-slate-800">
                    {p.villagesCount} Villages • Satara District
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
