import React from 'react';
import { POPULAR_DESTINATIONS } from '../data/sampleUniversities';
import { Briefcase, Coins, Building2, ArrowRight } from 'lucide-react';

export default function Destinations({ onSelectDestination }) {
  return (
    <section id="destinations" className="py-16 sm:py-24 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full mb-3">
              <span>Top Study Hubs</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Popular Study Destinations
            </h2>
            <p className="mt-2 text-base text-slate-600 max-w-2xl">
              Compare average tuition fees, typical monthly living expenses, and post-study work opportunities across major student destinations.
            </p>
          </div>
        </div>

        {/* Destination Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {POPULAR_DESTINATIONS.map((dest) => (
            <div
              key={dest.id}
              className="group relative rounded-2xl bg-white border border-slate-200/90 hover:border-brand-500/50 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col"
            >
              {/* Banner Image with Flag & Badge */}
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={dest.banner}
                  alt={dest.country}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
                
                {/* Flag & Country Title */}
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl drop-shadow-md">{dest.flag}</span>
                    <h3 className="text-xl font-bold tracking-tight text-white drop-shadow-sm">
                      {dest.country}
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full text-white border border-white/30">
                    {dest.highlightBadge}
                  </span>
                </div>
              </div>

              {/* Destination Metrics */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                
                <div className="space-y-3 text-sm">
                  {/* Universities count */}
                  <div className="flex items-center justify-between text-slate-600 pb-2 border-b border-slate-100">
                    <span className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-brand-600" />
                      <span>Institutions</span>
                    </span>
                    <span className="font-semibold text-slate-900">{dest.universitiesCount}</span>
                  </div>

                  {/* Avg Tuition */}
                  <div className="flex items-center justify-between text-slate-600 pb-2 border-b border-slate-100">
                    <span className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-emerald-600" />
                      <span>Avg. Tuition</span>
                    </span>
                    <span className="font-semibold text-slate-900">{dest.avgTuition}</span>
                  </div>

                  {/* Work / Visa */}
                  <div className="flex items-start justify-between text-slate-600 pt-0.5">
                    <span className="flex items-center gap-2 shrink-0">
                      <Briefcase className="w-4 h-4 text-indigo-600" />
                      <span>Post-Study Visa</span>
                    </span>
                    <span className="font-semibold text-slate-900 text-right text-xs max-w-[55%]">
                      {dest.postStudyVisa}
                    </span>
                  </div>
                </div>

                {/* Filter universities button */}
                <button
                  type="button"
                  onClick={() => onSelectDestination && onSelectDestination(dest.country)}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-brand-50 hover:text-brand-700 text-slate-700 font-bold text-xs border border-slate-200 hover:border-brand-300 transition-all flex items-center justify-center gap-2 group-hover:bg-brand-600 group-hover:text-white group-hover:border-transparent"
                >
                  <span>Explore {dest.country} Universities</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
