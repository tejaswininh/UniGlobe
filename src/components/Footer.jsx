import React from 'react';
import { Globe, Heart, ShieldAlert, GraduationCap, Users, Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-500 to-indigo-500 flex items-center justify-center text-white shadow-md">
                <Globe className="w-6 h-6" />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">
                Uni<span className="text-brand-400">Globe</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Global Higher Education Search & Comparison Platform. Empowering students worldwide to evaluate institutions across the USA, UK, Germany, Australia, France, New Zealand, and beyond with complete data clarity.
            </p>
            <div className="text-xs text-brand-400 font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
              <span>Phase 1 Frontend Prototype Active</span>
            </div>
          </div>

          {/* Nav: Study Destinations */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Destinations
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#explore" className="hover:text-white transition-colors">Study in United States</a></li>
              <li><a href="#explore" className="hover:text-white transition-colors">Study in United Kingdom</a></li>
              <li><a href="#explore" className="hover:text-white transition-colors">Study in Germany (Low Cost)</a></li>
              <li><a href="#explore" className="hover:text-white transition-colors">Study in Australia</a></li>
              <li><a href="#explore" className="hover:text-white transition-colors">Study in France</a></li>
              <li><a href="#explore" className="hover:text-white transition-colors">Study in New Zealand</a></li>
            </ul>
          </div>

          {/* Platform Features */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Tools & Features
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><a href="#explore" className="hover:text-white transition-colors">University Search & Filters</a></li>
              <li><a href="#compare" className="hover:text-white transition-colors">Side-by-Side Comparison</a></li>
              <li><a href="#why-uniglobe" className="hover:text-white transition-colors">Cost of Living Estimator</a></li>
              <li><a href="#destinations" className="hover:text-white transition-colors">Post-Study Visa Insights</a></li>
              <li><a href="#explore" className="hover:text-white transition-colors">Direct Coordinator Inquiries</a></li>
            </ul>
          </div>

          {/* Multi-Role Access */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Portals
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-brand-400" />
                <span>Student Dashboard</span>
              </li>
              <li className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Coordinator Portal</span>
              </li>
              <li className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-400" />
                <span>Admin Console</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Academic Project Disclaimer */}
        <div className="py-6 px-4 my-8 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-xs text-slate-400 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-slate-200">B.Tech Web Development Academic Project Notice: </span>
            UniGlobe is developed strictly for academic and software engineering demonstration purposes. University rankings, tuition fees, living costs, and post-study work visa policies represent illustrative sample benchmarks and do not constitute certified immigration, legal, or institutional counseling advice.
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div>
            &copy; {new Date().getFullYear()} UniGlobe Higher Education Platform. All rights reserved.
          </div>
          <div className="flex items-center gap-1">
            <span>Built with React, Vite & Tailwind CSS</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
