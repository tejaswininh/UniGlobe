import React from 'react';
import { X, Scale, Trash2, Trophy, Coins, MapPin, Check, GraduationCap } from 'lucide-react';

export default function CompareModal({ 
  isOpen, 
  onClose, 
  compareList, 
  onRemoveFromCompare,
  onClearCompare
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative w-full max-w-6xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                University Comparison Matrix
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Comparing {compareList.length} of 4 maximum selected institutions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {compareList.length > 0 && (
              <button
                onClick={onClearCompare}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Table Body */}
        <div className="overflow-x-auto p-6 flex-1">
          {compareList.length === 0 ? (
            <div className="text-center py-16">
              <Scale className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 font-bold">No Universities Selected for Comparison</p>
              <p className="text-xs text-slate-400 mt-1">
                Click "Compare" on any university card on the homepage to populate this matrix.
              </p>
            </div>
          ) : (
            <div className="min-w-[650px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 px-4 w-48 text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                      Criteria
                    </th>
                    {compareList.map((uni) => (
                      <th key={uni.id} className="py-4 px-4 w-72 align-top bg-white">
                        <div className="relative group">
                          <button
                            onClick={() => onRemoveFromCompare(uni.id)}
                            title="Remove"
                            className="absolute -top-1 -right-1 p-1 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xl">{uni.flag}</span>
                            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">{uni.type}</span>
                          </div>
                          <h4 className="text-base font-extrabold text-slate-900 leading-tight">
                            {uni.name}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">{uni.city}, {uni.country}</p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-sm">
                  {/* QS Ranking */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      World QS Ranking
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                          <Trophy className="w-3.5 h-3.5 text-amber-600" />
                          <span>{uni.qsRanking != null ? `QS #${uni.qsRanking}` : 'Unranked'}</span>
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* THE Ranking */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      THE World Ranking
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 font-semibold text-slate-800">
                        {uni.theRanking != null ? `THE #${uni.theRanking}` : 'Unranked'}
                      </td>
                    ))}
                  </tr>

                  {/* Annual Tuition */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Est. Annual Tuition
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 font-bold text-slate-900">
                        {uni.annualTuition ?? 'Not available'}
                      </td>
                    ))}
                  </tr>

                  {/* Avg Living Cost */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Living Cost / Year
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 text-slate-700">
                        {uni.avgLivingCost ?? 'Not available'}
                      </td>
                    ))}
                  </tr>

                  {/* Acceptance Rate */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Acceptance Rate
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 font-semibold text-emerald-700">
                        {uni.acceptanceRate ?? 'Not available'}
                      </td>
                    ))}
                  </tr>

                  {/* Minimum IELTS */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Min. IELTS Requirement
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 text-slate-700 font-medium">
                        {uni.minIelts != null ? `${uni.minIelts} Band` : '—'}
                      </td>
                    ))}
                  </tr>

                  {/* Minimum GPA */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Min. Expected GPA
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 text-slate-700 font-medium">
                        {uni.minGpa ?? '—'}
                      </td>
                    ))}
                  </tr>

                  {/* Post-Study Work Visa */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Post-Study Work Rights
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4 text-xs font-semibold text-brand-800 bg-brand-50/40">
                        {uni.postStudyWork ?? 'Not yet available'}
                      </td>
                    ))}
                  </tr>

                  {/* Popular Majors */}
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-600 bg-slate-50/50 text-xs">
                      Key Disciplines
                    </td>
                    {compareList.map((uni) => (
                      <td key={uni.id} className="py-3 px-4">
                        <ul className="space-y-1 text-xs text-slate-600">
                          {(uni.popularPrograms ?? []).map((prog, pIdx) => (
                            <li key={pIdx} className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                              <span>{prog}</span>
                            </li>
                          ))}
                          {(!uni.popularPrograms || uni.popularPrograms.length === 0) && (
                            <li className="text-slate-400 italic">No programs listed yet.</li>
                          )}
                        </ul>
                      </td>
                    ))}
                  </tr>

                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>* Academic demonstration comparison matrix. Figures are indicative sample data.</span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors"
          >
            Close Matrix
          </button>
        </div>

      </div>
    </div>
  );
}
