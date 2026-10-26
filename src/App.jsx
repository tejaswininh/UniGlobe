import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
} from 'react';

import { supabase } from './supabase';
import { SAMPLE_UNIVERSITIES } from './data/sampleUniversities';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Destinations from './components/Destinations';
import FeaturedUniversities from './components/FeaturedUniversities';
import WhyUniGlobe from './components/WhyUniGlobe';
import FloatingCompareBar from './components/FloatingCompareBar';
import CompareModal from './components/CompareModal';
import UniversityDetailsModal from './components/UniversityDetailsModal';
import AuthModal from './components/AuthModal';
import Footer from './components/Footer';
import PaymentDemo from './components/PaymentDemo';

import { AuthProvider, useAuth } from './context/AuthContext';

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

function AppContent() {
  const { user } = useAuth();

  const [universities, setUniversities] = useState(
    SAMPLE_UNIVERSITIES
  );
  const [loadingUniversities, setLoadingUniversities] =
    useState(true);

  const [savedIds, setSavedIds] = useState([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] =
    useState('All Countries');
  const [selectedDegree, setSelectedDegree] =
    useState('All Degrees');

  const [compareIds, setCompareIds] = useState([]);

  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [detailsModalUni, setDetailsModalUni] = useState(null);

  // Load universities from Supabase.
  // Sample data is used if the database is empty or unavailable.
  useEffect(() => {
    let cancelled = false;

    async function loadUniversities() {
      try {
        const { data, error } = await supabase
          .from('universities')
          .select('*')
          .order('name');

        if (error) throw error;
        if (cancelled) return;

        // The DB schema is a minimal stub that lacks the columns the UI needs
        // (acceptance_rate, min_ielts, min_gpa, avg_living_cost_annual,
        //  post_study_work, flag, currency_symbol, slug, qs_ranking values, etc.).
        // Detect this by checking whether the first row has ANY of the required
        // fields. If the schema is incomplete, fall back to sample data so the
        // UI always shows accurate, complete information instead of placeholders.
        const firstRow = data?.[0];
        const schemaIsComplete =
          firstRow !== undefined &&
          // At least one of these columns must exist on the row object
          // (select('*') only returns columns that exist in the DB).
          ('acceptance_rate' in firstRow ||
            'min_ielts' in firstRow ||
            'flag' in firstRow);

        if (data?.length && schemaIsComplete) {
          setUniversities(
            data.map((uni) => ({
              ...uni,
              degreesOffered:
                uni.degrees_offered ?? [],
              popularPrograms:
                uni.popular_programs ?? [],
              shortName:
                uni.short_name ?? uni.name,
              qsRanking: uni.qs_ranking,
              theRanking: uni.the_ranking,
              annualTuition: uni.annual_tuition,
              coverImage: uni.cover_image,
              acceptanceRate: uni.acceptance_rate,
              avgLivingCost: uni.avg_living_cost_annual,
              minIelts: uni.min_ielts,
              minGpa: uni.min_gpa,
              postStudyWork: uni.post_study_work,
              countryCode: uni.country_code,
              currencySymbol: uni.currency_symbol,
              flag: uni.flag,
            }))
          );
        } else {
          if (data?.length) {
            console.warn(
              'The universities table exists but is missing required columns ' +
              '(acceptance_rate, min_ielts, flag, etc.). ' +
              'Falling back to sample data until the database schema is updated.'
            );
          } else {
            console.warn(
              'The universities table is empty. Showing sample data.'
            );
          }

          setUniversities(SAMPLE_UNIVERSITIES);
        }
      } catch (error) {
        if (!cancelled) {
          console.error(
            'Could not load universities:',
            error.message
          );

          setUniversities(SAMPLE_UNIVERSITIES);
        }
      } finally {
        if (!cancelled) {
          setLoadingUniversities(false);
        }
      }
    }

    loadUniversities();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load the signed-in user's wishlist.
  const loadWishlist = useCallback(async () => {
    if (!user?.id) {
      setSavedIds([]);
      return;
    }

    setLoadingWishlist(true);

    try {
      const { data, error } = await supabase
        .from('wishlists')
        .select('university_id')
        .eq('user_id', user.id);

      if (error) throw error;

      setSavedIds(
        (data ?? []).map((item) => item.university_id)
      );
    } catch (error) {
      console.error(
        'Could not load wishlist:',
        error.message
      );

      alert(
        `Could not load your wishlist: ${error.message}`
      );
    } finally {
      setLoadingWishlist(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  // Add or remove universities from the wishlist.
  const handleToggleSave = async (id) => {
    if (!user?.id) {
      setIsAuthOpen(true);
      return;
    }

    if (!isUuid(id)) {
      alert(
        'This is sample university data, not a database record. Add it to the Supabase universities table before saving it.'
      );
      return;
    }

    const alreadySaved = savedIds.includes(id);

    try {
      if (alreadySaved) {
        const { error } = await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('university_id', id);

        if (error) throw error;

        setSavedIds((previous) =>
          previous.filter((savedId) => savedId !== id)
        );
      } else {
        const { error } = await supabase
          .from('wishlists')
          .insert({
            user_id: user.id,
            university_id: id,
          });

        if (error) throw error;

        setSavedIds((previous) =>
          previous.includes(id)
            ? previous
            : [...previous, id]
        );
      }
    } catch (error) {
      console.error(
        'Wishlist update failed:',
        error.message
      );

      alert(
        `Could not update wishlist: ${error.message}`
      );

      await loadWishlist();
    }
  };

  // Compare up to four universities.
  const handleToggleCompare = (id) => {
    setCompareIds((previous) => {
      if (previous.includes(id)) {
        return previous.filter((item) => item !== id);
      }

      if (previous.length >= 4) {
        alert(
          'You can compare up to 4 universities at a time.'
        );

        return previous;
      }

      return [...previous, id];
    });
  };

  const handleRemoveFromCompare = (id) => {
    setCompareIds((previous) =>
      previous.filter((item) => item !== id)
    );
  };

  const handleClearCompare = () => {
    setCompareIds([]);
    setIsCompareOpen(false);
  };

  // Select a destination and scroll to the university section.
  const handleSelectDestination = (country) => {
    setSelectedCountry(country);

    document
      .getElementById('explore')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  // Scroll to the university section after searching.
  const handleSearchSubmit = () => {
    document
      .getElementById('explore')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  // Filter universities by country, degree, name, city, or program.
  const filteredUniversities = useMemo(() => {
    return universities.filter((uni) => {
      if (
        selectedCountry !== 'All Countries' &&
        uni.country !== selectedCountry
      ) {
        return false;
      }

      const degrees =
        uni.degreesOffered ??
        uni.degrees_offered ??
        [];

      if (
        selectedDegree !== 'All Degrees' &&
        !degrees.includes(selectedDegree)
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();

        const programs =
          uni.popularPrograms ??
          uni.popular_programs ??
          [];

        return (
          (uni.name ?? '')
            .toLowerCase()
            .includes(query) ||
          (uni.city ?? '')
            .toLowerCase()
            .includes(query) ||
          (uni.country ?? '')
            .toLowerCase()
            .includes(query) ||
          programs.some((program) =>
            String(program)
              .toLowerCase()
              .includes(query)
          )
        );
      }

      return true;
    });
  }, [
    universities,
    searchQuery,
    selectedCountry,
    selectedDegree,
  ]);

  // Get universities selected for comparison.
  const compareList = useMemo(
    () =>
      universities.filter((uni) =>
        compareIds.includes(uni.id)
      ),
    [universities, compareIds]
  );

  // Get universities saved to the wishlist.
  const savedUniversities = useMemo(
    () =>
      universities.filter((uni) =>
        savedIds.includes(uni.id)
      ),
    [universities, savedIds]
  );

  // Build the active filter summary.
  const filterSummary = useMemo(() => {
    const parts = [];

    if (selectedCountry !== 'All Countries') {
      parts.push(selectedCountry);
    }

    if (selectedDegree !== 'All Degrees') {
      parts.push(selectedDegree);
    }

    if (searchQuery.trim()) {
      parts.push(`"${searchQuery.trim()}"`);
    }

    return parts.join(' • ');
  }, [
    selectedCountry,
    selectedDegree,
    searchQuery,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-brand-500 selection:text-white">
      <Navbar
        savedCount={savedIds.length}
        compareCount={compareIds.length}
        onOpenCompare={() => setIsCompareOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenWishlist={() => {
          if (!user) {
            setIsAuthOpen(true);
            return;
          }

          setIsWishlistOpen(true);
        }}
      />

      <main className="flex-1">
        <Hero
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCountry={selectedCountry}
          setSelectedCountry={setSelectedCountry}
          selectedDegree={selectedDegree}
          setSelectedDegree={setSelectedDegree}
          onSearchSubmit={handleSearchSubmit}
        />

        <Destinations
          onSelectDestination={handleSelectDestination}
        />

        {loadingUniversities && (
          <p className="py-4 text-center text-slate-500">
            Loading universities...
          </p>
        )}

        <FeaturedUniversities
          universities={filteredUniversities}
          savedIds={savedIds}
          compareIds={compareIds}
          onToggleSave={handleToggleSave}
          onToggleCompare={handleToggleCompare}
          onOpenDetails={(uni) =>
            setDetailsModalUni(uni)
          }
          filterSummary={filterSummary}
        />

        <WhyUniGlobe />

        {/* Simulated ₹500 payment demonstration */}
        <PaymentDemo />
      </main>

      <FloatingCompareBar
        compareList={compareList}
        onOpenCompare={() => setIsCompareOpen(true)}
        onRemoveFromCompare={handleRemoveFromCompare}
        onClearCompare={handleClearCompare}
      />

      <CompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        compareList={compareList}
        onRemoveFromCompare={handleRemoveFromCompare}
        onClearCompare={handleClearCompare}
      />

      <UniversityDetailsModal
        university={detailsModalUni}
        isOpen={Boolean(detailsModalUni)}
        onClose={() => setDetailsModalUni(null)}
        isSaved={
          detailsModalUni
            ? savedIds.includes(detailsModalUni.id)
            : false
        }
        isComparing={
          detailsModalUni
            ? compareIds.includes(detailsModalUni.id)
            : false
        }
        onToggleSave={handleToggleSave}
        onToggleCompare={handleToggleCompare}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      {/* Wishlist drawer */}
      {isWishlistOpen && (
        <div
          className="fixed inset-0 z-[90] flex justify-end bg-slate-950/50"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsWishlistOpen(false);
            }
          }}
        >
          <aside className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  My Wishlist
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {savedIds.length} saved{' '}
                  {savedIds.length === 1
                    ? 'university'
                    : 'universities'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                className="rounded-xl px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            {loadingWishlist ? (
              <p className="py-8 text-center text-slate-500">
                Loading wishlist...
              </p>
            ) : savedUniversities.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-6 text-center">
                <p className="font-semibold text-slate-800">
                  Your wishlist is empty
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Browse universities and tap the heart icon
                  to save them.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {savedUniversities.map((uni) => (
                  <div
                    key={uni.id}
                    className="rounded-2xl border border-slate-200 p-4"
                  >
                    <h3 className="font-semibold text-slate-900">
                      {uni.name}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {[uni.city, uni.country]
                        .filter(Boolean)
                        .join(', ')}
                    </p>

                    <div className="mt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsWishlistOpen(false);
                          setDetailsModalUni(uni);
                        }}
                        className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        View details
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleSave(uni.id)
                        }
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}