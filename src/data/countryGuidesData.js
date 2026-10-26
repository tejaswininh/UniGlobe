/**
 * UniGlobe Country Guides & Immigration Policy Benchmarks
 * Illustrative academic benchmarks for development and evaluation.
 */

export const COUNTRY_GUIDES = [
  {
    id: 'usa',
    country: 'United States',
    flag: '🇺🇸',
    currency: 'USD ($)',
    avgMonthlyLivingCost: '$1,500 - $2,200',
    topCities: ['Boston', 'New York', 'San Francisco', 'Chicago', 'Austin', 'Seattle'],
    postStudyVisa: 'Optional Practical Training (OPT): 12 months for standard degrees, with a 24-month extension for qualifying STEM fields (up to 36 months total).',
    workRights: 'On-campus employment allowed up to 20 hours per week during academic semesters; full-time (40 hrs/wk) during official holidays and summer breaks.',
    admissionIntakes: 'Fall (August/September - Major) and Spring (January - Secondary).',
    overview: 'The United States remains the world\'s leading destination for higher education, boasting 8 of the global top 20 universities. Known for massive research funding, cutting-edge computing labs, and direct industry pipelines into Silicon Valley and Wall Street.',
    highlights: [
      'Over 4,000 accredited colleges and universities',
      'Flexible degree systems with major/minor combinations',
      'Up to 3-Year STEM OPT post-graduation work rights',
      'World-leading campus facilities and entrepreneurship incubators'
    ]
  },
  {
    id: 'uk',
    country: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP (£)',
    avgMonthlyLivingCost: '£1,100 - £1,800',
    topCities: ['London', 'Oxford', 'Cambridge', 'Manchester', 'Edinburgh', 'Bristol'],
    postStudyVisa: 'Graduate Route Visa: Grants 2 years of unrestricted work permission for undergraduate and master\'s graduates, and 3 years for doctoral graduates.',
    workRights: 'International students on Student Visas can work up to 20 hours per week during term time and full-time during semester vacations.',
    admissionIntakes: 'September/October (Main intake) and January/February (Selected postgraduate programs).',
    overview: 'With centuries of academic excellence, the UK offers globally revered qualifications. British master\'s degrees are typically completed in just one intensive year, saving substantial tuition and living costs.',
    highlights: [
      'Fast-track 1-Year Master\'s programs saving time and tuition',
      '2-Year post-study Graduate Route Visa with no employer sponsorship needed',
      'Historic collegiate university systems and tutorial-based teaching',
      'Gateway to European academic and research consortia'
    ]
  },
  {
    id: 'germany',
    country: 'Germany',
    flag: '🇩🇪',
    currency: 'EUR (€)',
    avgMonthlyLivingCost: '€850 - €1,200',
    topCities: ['Munich', 'Berlin', 'Aachen', 'Heidelberg', 'Stuttgart', 'Hamburg'],
    postStudyVisa: '18-Month Job Seeker Residence Permit post-graduation to find employment matching your degree, leading directly to the European EU Blue Card.',
    workRights: 'Allowed to work up to 140 full days or 280 half days per calendar year. Student jobs within universities (HiWi) often have extended limits.',
    admissionIntakes: 'Winter Semester (October - Major) and Summer Semester (April).',
    overview: 'Germany is celebrated worldwide for high academic standards and virtually zero tuition fees at public universities for all students, including non-EU nationals. It is Europe\'s powerhouse for automotive, software, and industrial engineering.',
    highlights: [
      'Zero or minimal tuition at world-class public universities (€150 - €350/semester admin fee)',
      '18-month post-study job search visa with fast-track permanent residency',
      'Tight industry partnerships with BMW, Siemens, Bosch, and SAP',
      'Rapidly expanding catalogue of English-taught master\'s programs'
    ]
  },
  {
    id: 'australia',
    country: 'Australia',
    flag: '🇦🇺',
    currency: 'AUD (A$)',
    avgMonthlyLivingCost: 'A$1,600 - A$2,200',
    topCities: ['Melbourne', 'Sydney', 'Brisbane', 'Perth', 'Adelaide', 'Canberra'],
    postStudyVisa: 'Temporary Graduate Visa (Subclass 485): Offers 2 to 4 years post-study work depending on qualification level, plus extra regional bonus years.',
    workRights: 'Permitted to work up to 48 hours per fortnight during study semesters, and unlimited full-time hours during recognized school breaks.',
    admissionIntakes: 'Semester 1 (February/March - Major) and Semester 2 (July/August).',
    overview: 'Australia combines 7 universities ranked in the global top 100 with an enviable outdoor lifestyle, exceptional safety indices, and the highest minimum wage rates in the OECD.',
    highlights: [
      'Generous 2 to 4-year Post-Study Work rights with regional migration pathways',
      'High standard of living and multicultural, welcoming student cities',
      'Robust national quality framework (ESOS Act protecting international students)',
      'Leading global research in renewable energy, biotechnology, and mining'
    ]
  },
  {
    id: 'france',
    country: 'France',
    flag: '🇫🇷',
    currency: 'EUR (€)',
    avgMonthlyLivingCost: '€900 - €1,400',
    topCities: ['Paris', 'Lyon', 'Toulouse', 'Grenoble', 'Bordeaux', 'Lille'],
    postStudyVisa: 'Autorisation Provisoire de Séjour (APS) / Recépissé: Grants 12 to 24 months to seek degree-relevant employment or found a registered startup.',
    workRights: 'Students can work up to 964 hours per year (approx. 60% of official full-time French annual hours) under standard student residency.',
    admissionIntakes: 'September/October (Main intake) and January (Selected business & tech intakes).',
    overview: 'France offers prestigious Grandes Écoles and research universities with highly subsidized tuition fees. International students also benefit from the state CAF housing subsidy (reimbursing up to 30-40% of student rent).',
    highlights: [
      'State-subsidized tuition and CAF housing assistance for all international students',
      'World-famous Grandes Écoles in Mathematics, Business, and Aerospace',
      'Rich cultural heritage and central geographic positioning in the European Union',
      '2-Year master post-study visa path'
    ]
  },
  {
    id: 'new-zealand',
    country: 'New Zealand',
    flag: '🇳🇿',
    currency: 'NZD (NZ$)',
    avgMonthlyLivingCost: 'NZ$1,400 - NZ$1,900',
    topCities: ['Auckland', 'Wellington', 'Christchurch', 'Dunedin', 'Hamilton'],
    postStudyVisa: 'Post-Study Work Visa (PSWV): Grants up to 3 years open employment for master\'s and doctoral degree holders.',
    workRights: 'Allowed up to 20 hours per week during term time and 40 hours per week during scheduled holiday periods.',
    admissionIntakes: 'Semester 1 (February) and Semester 2 (July).',
    overview: 'All eight of New Zealand\'s public universities are ranked within the top 3% globally. Known for unparalleled natural beauty, progressive research in agriculture and environmental tech, and top global safety ratings.',
    highlights: [
      'Ranked among the safest, most peaceful countries in the world',
      'All 8 state universities ranked in the global top 500',
      'Up to 3-year Post-Study Work Visa for master\'s graduates',
      'Pioneering research in climate sustainability, software, and film technology'
    ]
  }
];
