import React from 'react';
import { 
  Trophy, 
  MapPin, 
  Coins, 
  Scale, 
  Heart, 
  ExternalLink, 
  Check, 
  Info,
  GraduationCap
} from 'lucide-react';

export default function FeaturedUniversities({ 
  universities, 
  savedIds, 
  compareIds, 
  onToggleSave, 
  onToggleCompare, 
  onOpenDetails,
  filterSummary
}) {
  return (
    <section id="explore" className="py-16 sm:py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full mb-3">
              <span>Curated Database</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Featured Global Universities
            </h2>
            <p className="mt-2 text-base text-slate-600 max-w-2xl">
              Compare QS world rankings, annual tuition fees, and admission criteria. Click on any university for course breakdowns.
            </p>
          </div>

          {/* Results Count & Filter reset */}
          <div className="flex items-center gap-2 text-sm text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-xs">
            <span className="font-semibold text-slate-800">{universities.length}</span> universities found
            {filterSummary && (
              <span className="text-xs text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md font-medium">
                {filterSummary}
              </span>
            )}
          </div>
        </div>

        {/* Empty State */}
        {universities.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 max-w-lg mx-auto">
            <Info className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-800">No Universities Match Your Filters</h3>
            <p className="text-sm text-slate-500 mt-1">
              Try adjusting your search query, country selection, or degree level.
            </p>
          </div>
        ) : (
          /* Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {universities.map((uni) => {
              const isSaved = savedIds.includes(uni.id);
              const isComparing = compareIds.includes(uni.id);

              return (
                <div
                  key={uni.id}
                  className="rounded-2xl bg-white border border-slate-200/90 hover:border-brand-400 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group"
                >
                  {/* Cover Image & Ranking Badge */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={uni.coverImage}
                      alt={uni.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-900/10 to-transparent" />

                    {/* QS Ranking Pill – hide entirely when no ranking data */}
                    {uni.qsRanking != null && (
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black shadow-md">
                        <Trophy className="w-3.5 h-3.5 text-slate-950" />
                        <span>QS #{uni.qsRanking}</span>
                      </div>
                    )}

                    {/* Bookmark Button */}
                    <button
                      onClick={() => onToggleSave(uni.id)}
                      title={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                      className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-md transition-all ${
                        isSaved 
                          ? 'bg-rose-500 text-white shadow-md' 
                          : 'bg-white/80 text-slate-700 hover:bg-white hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>

                    {/* Bottom overlay: Location */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                      <span className="flex items-center gap-1.5 font-medium drop-shadow-sm">
                        <span className="text-base">{uni.flag}</span>
                        <span>{uni.city}, {uni.country}</span>
                      </span>
                      <span className="bg-white/20 backdrop-blur-md px-2 py-0.5 rounded text-[11px] font-semibold border border-white/30">
                        {uni.type}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    
                    <div>
                      {/* Name */}
                      <h3 
                        onClick={() => onOpenDetails(uni)}
                        className="text-lg font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2 cursor-pointer"
                        title={uni.name}
                      >
                        {uni.name}
                      </h3>

                      {/* Overview snippet */}
                      <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {uni.overview || 'Overview coming soon.'}
                      </p>
                    </div>

                    {/* Key Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-400 block font-medium">Est. Annual Tuition</span>
                        <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                          {uni.annualTuition ?? 'Not available'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Acceptance Rate</span>
                        <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                          {uni.acceptanceRate ?? 'Not available'}
                        </span>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Min. IELTS: <b className="text-slate-800">{uni.minIelts != null ? `${uni.minIelts} Band` : '—'}</b></span>
                        <span className="text-slate-500">Min. GPA: <b className="text-slate-800">{uni.minGpa ?? '—'}</b></span>
                      </div>
                    </div>

                    {/* Program Tags */}
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                        Popular Majors
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(uni.popularPrograms ?? []).slice(0, 3).map((prog, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center text-[11px] px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium"
                          >
                            {prog}
                          </span>
                        ))}
                        {(!uni.popularPrograms || uni.popularPrograms.length === 0) && (
                          <span className="text-[11px] text-slate-400 italic">No programs listed yet.</span>
                        )}
                      </div>
                    </div>

                    {/* Card Actions: Quick View & Compare Toggle */}
                    <div className="pt-2 flex items-center gap-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(uni)}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCompare(uni.id)}
                        className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          isComparing
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {isComparing ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Comparing</span>
                          </>
                        ) : (
                          <>
                            <Scale className="w-3.5 h-3.5 text-slate-500" />
                            <span>Compare</span>
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}
