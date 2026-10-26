import React from 'react';
import { Scale, ArrowRight, X } from 'lucide-react';

export default function FloatingCompareBar({ 
  compareList, 
  onOpenCompare, 
  onRemoveFromCompare,
  onClearCompare 
}) {
  if (compareList.length === 0) return null;

  return (
    <aside 
      aria-label="University Comparison Bar"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl bg-slate-900 text-white rounded-2xl p-3 sm:p-4 shadow-2xl border border-slate-700/80 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-3 animate-slideUp"
    >
      
      {/* Selected Items */}
      <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto">
        <div className="flex items-center gap-2 text-xs font-bold text-brand-400 shrink-0">
          <Scale className="w-4 h-4 text-brand-400" />
          <span>Comparing ({compareList.length}/4):</span>
        </div>

        <div className="flex items-center gap-2">
          {compareList.map((uni) => (
            <span
              key={uni.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700 whitespace-nowrap"
            >
              <span>{uni.flag}</span>
              <span>{uni.shortName || uni.name}</span>
              <button
                type="button"
                aria-label={`Remove ${uni.shortName || uni.name} from comparison`}
                onClick={() => onRemoveFromCompare(uni.id)}
                className="text-slate-400 hover:text-rose-400 transition-colors ml-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
        <button
          type="button"
          onClick={onClearCompare}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 transition-colors"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={onOpenCompare}
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-600/30 flex items-center gap-1.5 transition-all"
        >
          <span>Compare Now</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

    </aside>
  );
}
