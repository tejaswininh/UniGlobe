import React from 'react';
import { Search, MapPin, GraduationCap, Sparkles, Compass, ShieldCheck } from 'lucide-react';

export default function Hero({ 
  searchQuery, 
  setSearchQuery, 
  selectedCountry, 
  setSelectedCountry, 
  selectedDegree, 
  setSelectedDegree,
  onSearchSubmit 
}) {
  const countries = ['All Countries', 'United States', 'United Kingdom', 'Germany', 'Australia', 'France', 'New Zealand'];
  const degreeLevels = ['All Degrees', 'Bachelors', 'Masters', 'Doctorate'];

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit && onSearchSubmit();
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-slate-50 pt-12 pb-20 lg:pt-20 lg:pb-28">
      
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full overflow-hidden pointer-events-none -z-10">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-brand-300/30 rounded-full blur-3xl" />
        <div className="absolute top-20 right-10 w-80 h-80 bg-indigo-300/25 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Academic Project Badge */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-200/80 shadow-sm text-xs font-semibold text-brand-700">
            <span className="flex h-2 w-2 rounded-full bg-brand-600 animate-ping" />
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Global Higher Education Search & Comparison Platform</span>
          </div>
        </div>

        {/* Main Heading & Tagline */}
        <div className="text-center max-w-4xl mx-auto mb-10">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Explore Universities.{' '}
            <span className="bg-gradient-to-r from-brand-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Discover Possibilities.
            </span>
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
            Search, compare, and filter worldwide universities across the <span className="font-semibold text-slate-800">USA, UK, Germany, Australia, France, New Zealand</span> and more with verified tuition, rankings, and visa policies.
          </p>
        </div>

        {/* Global Multi-Filter Search Bar Card */}
        <div className="max-w-4xl mx-auto">
          <form 
            onSubmit={handleSubmit}
            className="p-3 sm:p-4 rounded-2xl bg-white shadow-xl shadow-brand-900/5 border border-slate-200/80 flex flex-col md:flex-row gap-3 items-center"
          >
            
            {/* Keyword / Program Input */}
            <div className="w-full md:flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search university, course, or city (e.g. Oxford, Computer Science)..."
                className="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 border border-transparent focus:border-brand-500 focus:outline-none transition-all"
              />
            </div>

            {/* Country Selector */}
            <div className="w-full md:w-52 relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <MapPin className="w-4 h-4 text-brand-600" />
              </div>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full pl-10 pr-8 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white rounded-xl text-sm font-medium text-slate-800 border border-transparent focus:border-brand-500 focus:outline-none appearance-none cursor-pointer transition-all"
              >
                {countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Degree Level Selector */}
            <div className="w-full md:w-44 relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <GraduationCap className="w-4 h-4 text-brand-600" />
              </div>
              <select
                value={selectedDegree}
                onChange={(e) => setSelectedDegree(e.target.value)}
                className="w-full pl-10 pr-8 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white rounded-xl text-sm font-medium text-slate-800 border border-transparent focus:border-brand-500 focus:outline-none appearance-none cursor-pointer transition-all"
              >
                {degreeLevels.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Search Submit Action */}
            <button
              type="submit"
              className="w-full md:w-auto px-7 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-600/30 hover:shadow-lg transition-all flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              <span>Explore</span>
            </button>
          </form>

          {/* Quick Country Destination Chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-600">Popular:</span>
            {['United States', 'United Kingdom', 'Germany', 'Australia', 'France', 'New Zealand'].map((country) => (
              <button
                key={country}
                type="button"
                onClick={() => {
                  setSelectedCountry(country);
                  onSearchSubmit && onSearchSubmit();
                }}
                className={`px-3 py-1 rounded-full border transition-all ${
                  selectedCountry === country
                    ? 'bg-brand-600 text-white border-brand-600 font-semibold shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300 hover:text-brand-600'
                }`}
              >
                {country}
              </button>
            ))}
          </div>
        </div>

        {/* Global Statistics Indicators */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-4xl mx-auto">
          <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-xs text-center">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">500+</div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 mt-1">Global Institutions</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-xs text-center">
            <div className="text-2xl sm:text-3xl font-extrabold text-brand-600">6</div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 mt-1">Key Study Destinations</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-xs text-center">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">100%</div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 mt-1">Free Student Comparison</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-xs text-center">
            <div className="text-2xl sm:text-3xl font-extrabold text-indigo-600">Direct</div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 mt-1">Coordinator Inquiries</div>
          </div>
        </div>

      </div>
    </section>
  );
}
