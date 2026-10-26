
import React, { useState } from 'react';
import {
  X,
  Trophy,
  Briefcase,
  GraduationCap,
  MessageSquare,
  Heart,
  Scale,
} from 'lucide-react';
import InquiryModal from './InquiryModal';

export default function UniversityDetailsModal({
  university,
  isOpen,
  onClose,
  isSaved,
  isComparing,
  onToggleSave,
  onToggleCompare,
}) {
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  if (!isOpen || !university) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
        <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">

          {/* Header Cover Banner */}
          <div className="relative h-60 w-full bg-slate-900">
            <img
              src={university.coverImage}
              alt={university.name}
              className="w-full h-full object-cover opacity-80"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

            <button
              onClick={onClose}
              aria-label="Close university details"
              className="absolute top-4 right-4 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="absolute top-4 left-4 flex items-center gap-2">
              {university.qsRanking != null && (
                <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>QS World #{university.qsRanking}</span>
                </span>
              )}

              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold border border-white/30">
                {university.type} University
              </span>
            </div>

            <div className="absolute bottom-4 left-6 right-6 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold text-brand-300 mb-1">
                <span>{university.flag}</span>
                <span>
                  {university.city}, {university.country}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-sm">
                {university.name}
              </h2>
            </div>
          </div>

          {/* Content Body */}
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6">

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2">
                Institution Overview
              </h3>

              <p className="text-slate-700 text-sm leading-relaxed">
                {university.overview || 'No overview available yet.'}
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block uppercase">
                  Annual Tuition
                </span>
                <span className="text-base font-extrabold text-slate-900 mt-0.5 block">
                  {university.annualTuition ?? 'Not available'}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 block uppercase">
                  Living Cost
                </span>
                <span className="text-base font-extrabold text-slate-900 mt-0.5 block">
                  {university.avgLivingCost ?? 'Not available'}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 block uppercase">
                  Acceptance Rate
                </span>
                <span className="text-base font-extrabold text-emerald-700 mt-0.5 block">
                  {university.acceptanceRate ?? 'Not available'}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 block uppercase">
                  Min. IELTS
                </span>
                <span className="text-base font-extrabold text-brand-600 mt-0.5 block">
                  {university.minIelts ?? 'Not specified'}
                  {university.minIelts != null ? ' Band' : ''}
                </span>
              </div>
            </div>

            {/* Post-study Work */}
            <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-200/80 flex items-start gap-3">
              <Briefcase className="w-5 h-5 text-brand-600 mt-0.5 shrink-0" />

              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Post-Study Work & Visa Rights
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  {university.postStudyWork || 'Information not available yet.'}
                </p>
              </div>
            </div>

            {/* Popular Programs */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Available Disciplines & Degrees
              </h3>

              <div className="flex flex-wrap gap-2">
                {(university.popularPrograms || []).map((program, idx) => (
                  <span
                    key={`${program}-${idx}`}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-brand-600" />
                    <span>{program}</span>
                  </span>
                ))}

                {(!university.popularPrograms ||
                  university.popularPrograms.length === 0) && (
                  <p className="text-sm text-slate-500">
                    No programs listed yet.
                  </p>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 italic">
              * Demonstration Data Notice: All figures presented are representative academic benchmarks curated for this project.
            </p>
          </div>

          {/* Modal Actions Footer */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onToggleSave(university.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  isSaved
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Saved to Wishlist' : 'Add to Wishlist'}</span>
              </button>

              <button
                onClick={() => onToggleCompare(university.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  isComparing
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Scale className="w-4 h-4" />
                <span>{isComparing ? 'In Comparison' : 'Add to Compare'}</span>
              </button>
            </div>

            <button
              onClick={() => setIsInquiryOpen(true)}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-600/25 flex items-center gap-2 transition-all"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Send Inquiry</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inquiry Form */}
      <InquiryModal
        isOpen={isInquiryOpen}
        university={university}
        onClose={() => setIsInquiryOpen(false)}
      />
    </>
  );
}
