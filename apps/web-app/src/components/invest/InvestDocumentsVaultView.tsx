'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import InvestNav from './InvestNav';
import Floating4DXDock from './Floating4DXDock';
import {
  LEGAL_DOCUMENTS,
  LegalDocumentItem,
  LEGAL_CHECKLIST_12_DOCS,
  GD_PROTECTIVE_CLAUSES,
} from './investData';

export default function InvestDocumentsVaultView() {
  const [selectedDoc, setSelectedDoc] = useState<LegalDocumentItem | null>(null);

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC] font-sans antialiased selection:bg-[#38BDF8]/30 selection:text-white pb-36">
      {/* ─── 4DX UNIVERSAL NAVBAR ─── */}
      <InvestNav />

      {/* ─── BREADCRUMB & SIBLING NAVIGATION ─── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <Link href="/invest" className="hover:text-[#38BDF8] transition-colors flex items-center gap-1">
              <span>←</span>
              <span>गुंतवणूक कॉकपिट</span>
            </Link>
            <span className="text-[rgba(255,255,255,0.08)]">/</span>
            <span className="text-[#38BDF8] font-bold">कायदेशीर मसुदा कक्ष</span>
          </div>

          <Link
            href="/invest/apply"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37] hover:text-amber-300 transition-colors"
          >
            <span>पुढील विभाग: डिजिटल नोंदणी अर्ज</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* ─── 4DX HERO SECTION (SPACIOUS & CINEMATIC) ─── */}
      <section className="py-20 sm:py-28 px-4 max-w-6xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12151D] border border-[#059669]/40 text-[#059669] text-xs font-bold shadow-lg shadow-emerald-950/40">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>4DX STATUTORY TRANSPARENCY VAULT</span>
            <span>•</span>
            <span className="text-[#D4AF37]">कायदेशीर मसुदा कक्ष</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#F8FAFC] tracking-tight leading-tight">
            कायदेशीर मसुदा दालन व प्रमाणित दस्तऐवज
            <span className="block text-xl sm:text-2xl md:text-3xl font-medium text-[#94A3B8] mt-2 font-mono">
              Institutional Legal Vault &amp; Verified Drafts
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#94A3B8] max-w-3xl mx-auto leading-relaxed">
            Institutional investors and legal advisors can review complete redacted templates of the tripartite investment contract,
            Sub-Registrar mortgage deed, Village Form 7/12 extract, and FPC Board resolutions.
          </p>
        </div>
      </section>

      {/* Vault Grid */}
      <section className="py-8 px-4 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {LEGAL_DOCUMENTS.map((doc) => (
            <div
              key={doc.id}
              className="p-6 sm:p-8 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] hover:border-[#38BDF8] transition-all shadow-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#059669]/20 text-[#059669] border border-[#059669]/40 uppercase tracking-wider">
                    {doc.category}
                  </span>
                  <span className="text-xs font-mono text-[#94A3B8]">
                    {doc.pages} Pages • {doc.fileSize}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#F8FAFC] mt-4">{doc.title}</h3>
                <span className="text-xs font-semibold text-[#38BDF8] block mt-1">{doc.titleMarathi}</span>

                <p className="text-xs text-[#94A3B8] mt-3 leading-relaxed">{doc.summary}</p>

                {/* Key Clauses Preview */}
                <div className="mt-5 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] space-y-2 text-xs">
                  <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">Key Statutory Clauses:</span>
                  {doc.clauses.map((clause, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-[#94A3B8] text-[11px]">
                      <span className="text-[#059669] font-bold">§</span>
                      <span className="leading-relaxed">{clause}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-white/[0.08] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedDoc(doc)}
                  className="px-4 py-2.5 rounded-xl bg-[#090A0D] hover:bg-white/[0.08] text-[#38BDF8] border border-[#38BDF8]/30 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>Preview Clauses</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDoc(doc)}
                  className="px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-emerald-400 text-[#090A0D] font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-950/50 transition-all cursor-pointer"
                >
                  <span>Download Draft</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* ─── 12 LEGAL DOCUMENTS MASTER CHECKLIST ─── */}
        <div className="mt-16">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold text-[#059669] uppercase tracking-wider bg-[#059669]/20 px-3.5 py-1 rounded-full border border-[#059669]/40">
              कायदेशीर कागदपत्रे — संपूर्ण Checklist
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#F8FAFC] mt-3 tracking-tight">
              12 Mandatory Legal Documents for Investor Registration
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-2">
              Every document is verified by High Court advocates and registered before statutory authorities (Sub-Registrar Satara, ROC, Talathi).
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#12151D]/90 shadow-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#090A0D] text-[#94A3B8] text-[11px] font-bold uppercase tracking-wider border-b border-white/[0.08]">
                <tr>
                  <th className="py-4 px-4 text-center">#</th>
                  <th className="py-4 px-5">कागदपत्राचे नाव (Document Name)</th>
                  <th className="py-4 px-5">उद्देश व तपशील (Purpose &amp; Scope)</th>
                  <th className="py-4 px-5">नोंदणी कुठे? (Authority)</th>
                  <th className="py-4 px-5">स्टॅम्प ड्युटी / फी</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(255,255,255,0.08)]">
                {LEGAL_CHECKLIST_12_DOCS.map((item) => (
                  <tr key={item.id} className="hover:bg-[#090A0D]/50 transition-colors">
                    <td className="py-3.5 px-4 text-center font-bold text-[#94A3B8] font-mono">{item.id}</td>
                    <td className="py-3.5 px-5">
                      <span className="font-bold text-[#F8FAFC] block text-sm">{item.docNameMarathi}</span>
                      <span className="text-[11px] text-[#94A3B8]">{item.docName}</span>
                    </td>
                    <td className="py-3.5 px-5 text-[#94A3B8] text-[11px] max-w-sm leading-relaxed">
                      {item.purpose}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-full bg-[#090A0D] text-[#38BDF8] font-semibold text-[11px] border border-[#38BDF8]/30 inline-block">
                        {item.registrationAuthority}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[11px] text-[#D4AF37] font-medium">
                      {item.stampDuty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ─── GD PROTECTIVE CLAUSES IN COLLATERAL AGREEMENT ─── */}
        <div className="mt-16 p-6 sm:p-8 rounded-3xl bg-[#12151D]/90 border border-white/[0.08] shadow-2xl">
          <div className="max-w-3xl mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 font-bold text-xs uppercase tracking-wider mb-2">
              Legal Safeguards
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-[#F8FAFC]">
              GD Gramshakti FPC साठी कायदेशीर संरक्षक अटी (Protective Clauses)
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1.5">
              कंपनीचे स्थैर्य, स्थानिक शेतकऱ्यांचे हित आणि जमिनीचे संरक्षण करण्यासाठी हे नियम करारात समाविष्ट आहेत:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GD_PROTECTIVE_CLAUSES.map((pc, idx) => (
              <div key={idx} className="p-4 sm:p-5 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08]">
                <span className="text-sm font-black text-[#D4AF37] block">{pc.marathi}</span>
                <span className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider mt-0.5 block">{pc.clause}</span>
                <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">{pc.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Verification Link */}
        <div className="mt-14 p-8 rounded-3xl bg-gradient-to-r from-[#12151D] to-[#090A0D] border border-[#38BDF8]/40 text-center max-w-2xl mx-auto shadow-2xl">
          <span className="text-3xl block mb-3"></span>
          <h3 className="text-lg font-bold text-[#F8FAFC]">Have a certificate or survey number to verify?</h3>
          <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
            Access our public certificate validator to confirm real-time Sub-Registrar registration status and 7/12 boza mutations.
          </p>
          <div className="mt-5">
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#38BDF8] hover:bg-cyan-400 text-[#090A0D] font-black text-xs shadow-lg shadow-cyan-950/50 transition-all cursor-pointer"
            >
              <span>Launch Public Certificate Validator</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Document Preview Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-[#090A0D]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#12151D] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#38BDF8]/40 relative my-8 text-[#F8FAFC]">
            <button
              type="button"
              onClick={() => setSelectedDoc(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#090A0D] hover:bg-white/[0.08] text-[#94A3B8] flex items-center justify-center font-bold text-sm cursor-pointer"
            >
              ✕
            </button>

            {/* Watermark Banner */}
            <div className="bg-[#090A0D] border border-[#D4AF37]/40 rounded-xl px-3.5 py-2 text-[11px] font-bold text-[#D4AF37] mb-4 flex items-center justify-between">
              <span>WATERMARKED OFFICIAL DRAFT COPY</span>
              <span>SATARA JURISDICTION</span>
            </div>

            <h3 className="text-xl font-black text-[#F8FAFC]">{selectedDoc.title}</h3>
            <span className="text-xs font-semibold text-[#38BDF8] block mt-1">{selectedDoc.titleMarathi}</span>

            <p className="text-xs text-[#94A3B8] mt-3 leading-relaxed">{selectedDoc.summary}</p>

            <div className="mt-5 p-4 rounded-2xl bg-[#090A0D]/80 border border-white/[0.08] space-y-3">
              <h4 className="text-xs font-bold text-[#94A3B8] uppercase tracking-wider">Detailed Clause Transcript</h4>
              {selectedDoc.clauses.map((c, i) => (
                <div key={i} className="text-xs text-[#94A3B8] p-3 rounded-xl bg-[#12151D] border border-white/[0.08] font-mono text-[11px]">
                  {c}
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-[#090A0D] hover:bg-white/[0.08] text-[#94A3B8] font-bold text-xs cursor-pointer"
              >
                 Print Document
              </button>
              <button
                type="button"
                onClick={() => {
                  alert(`Draft copy of ${selectedDoc.title} has been logged for download.`);
                  setSelectedDoc(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-emerald-400 text-[#090A0D] font-black text-xs shadow-md cursor-pointer"
              >
                Download PDF ({selectedDoc.fileSize})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 4DX FLOATING BOTTOM DOCK ─── */}
      <Floating4DXDock currentPath="/invest/documents" />
    </div>
  );
}
