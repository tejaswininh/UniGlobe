import React from 'react';
import { Scale, Calculator, ShieldCheck, MessageSquare, Sparkles, CheckCircle2 } from 'lucide-react';

export default function WhyUniGlobe() {
  const pillars = [
    {
      icon: <Scale className="w-6 h-6 text-brand-600" />,
      title: "Objective Side-by-Side Comparison",
      description: "Compare universities across both QS and Times Higher Education (THE) rankings, exact acceptance rates, and verifiable academic criteria without promotional bias."
    },
    {
      icon: <Calculator className="w-6 h-6 text-emerald-600" />,
      title: "Real Total Cost of Study",
      description: "Don't get surprised by living expenses. UniGlobe projects both tuition and real-world city costs (rent, food, public transit, and health insurance) in one place."
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-indigo-600" />,
      title: "Transparent Post-Study Visa Rules",
      description: "Understand practical working rights: from US STEM OPT extensions (up to 36 months) to the UK Graduate Route, German Job Seeker visas, and Australian PSW permits."
    },
    {
      icon: <MessageSquare className="w-6 h-6 text-amber-600" />,
      title: "Direct University Coordinator Contact",
      description: "Skip questionable third-party commission agents. Connect directly with verified university admission counselors and department heads."
    }
  ];

  return (
    <section id="why-uniglobe" className="py-16 sm:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built For Modern Students</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Why Choose UniGlobe?
          </h2>
          <p className="mt-3 text-base text-slate-600">
            A centralized, transparent global education engine designed to help ambitious students make confident, data-backed decisions.
          </p>
        </div>

        {/* 4 Core Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {pillars.map((pillar, idx) => (
            <div 
              key={idx}
              className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:bg-white hover:border-brand-300 hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center mb-5">
                  {pillar.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pillar.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200/60 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                <CheckCircle2 className="w-4 h-4 text-brand-600" />
                <span>Verified Data Framework</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
