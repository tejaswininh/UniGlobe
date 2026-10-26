
import React from 'react';
import {
  GraduationCap,
  Search,
  Heart,
  GitCompare,
  UserRound,
  LogOut,
  Globe
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({
  savedCount = 0,
  compareCount = 0,
  onOpenCompare,
  onOpenAuth,
  onOpenWishlist
}) {
  const { user, signOut, loading } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">

          {/* Logo */}
          <a
            href="/"
            className="flex shrink-0 items-center gap-2"
            aria-label="UniGlobe home"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Globe className="h-6 w-6" />
            </div>

            <span className="text-xl font-bold tracking-tight text-slate-900">
              Uni<span className="text-blue-600">Globe</span>
            </span>
          </a>

          {/* Navigation */}
          <nav className="hidden items-center gap-6 md:flex">
            <a
              href="#universities"
              className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
            >
              Universities
            </a>

            <a
              href="#destinations"
              className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
            >
              Destinations
            </a>

            <a
              href="#scholarships"
              className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
            >
              Scholarships
            </a>

            <a
              href="#country-guides"
              className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
            >
              Country Guides
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">

            {/* Wishlist */}
            <button
              type="button"
              onClick={onOpenWishlist}
              className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
              aria-label="Open wishlist"
              title="Wishlist"
            >
              <Heart className="h-5 w-5" />

              {savedCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-xs font-bold text-white">
                  {savedCount}
                </span>
              )}
            </button>

            {/* Compare */}
            <button
              type="button"
              onClick={onOpenCompare}
              className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
              aria-label="Compare universities"
              title="Compare universities"
            >
              <GitCompare className="h-5 w-5" />

              {compareCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-xs font-bold text-white">
                  {compareCount}
                </span>
              )}
            </button>

            {/* Authentication */}
            {!loading && (
              user ? (
                <div className="flex items-center gap-2">
                  <div className="hidden text-right sm:block">
                    <p className="max-w-32 truncate text-sm font-semibold text-slate-800">
                      {user.fullName || user.email}
                    </p>
                    <p className="text-xs capitalize text-slate-500">
                      {user.role || 'student'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-blue-600"
                >
                  <UserRound className="h-4 w-4" />
                  Sign In
                </button>
              )
            )}

            {/* Student Portal */}
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:flex"
              >
                <GraduationCap className="h-4 w-4" />
                Student Portal
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
