
import React, { useState, useEffect } from 'react';
import { GraduationCap, X, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, onClose }) {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState('signup');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    const cleanEmail = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    if (mode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const result = await signUp(cleanEmail, password, fullName, phoneNumber);

        if (!result.success) {
          setError(result.message || 'Unable to create your account.');
          return;
        }

        if (result.needsEmailConfirmation || (result.data?.user && !result.data?.session)) {
          setMessage('Account request received! Check your email for the confirmation link before signing in.');
          setMode('signin');
          setPassword('');
          return;
        }

        setMessage('Account created successfully! You can now sign in.');
        setMode('signin');
        setPassword('');
      } else {
        const result = await signIn(cleanEmail, password);

        if (!result.success) {
          setError(result.message || 'Sign-in failed. Please check your details.');
          return;
        }

        onClose();
        setPassword('');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(mode === 'signup' ? 'signin' : 'signup');
    setError('');
    setMessage('');
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <div className="relative w-full max-w-xl rounded-[30px] bg-white p-7 shadow-2xl sm:p-11">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close"
          className="absolute right-6 top-6 rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <X size={22} />
        </button>

        <div className="mb-7 flex h-[70px] w-[70px] items-center justify-center rounded-[20px] bg-blue-600 text-white">
          <GraduationCap size={35} />
        </div>

        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          {mode === 'signup' ? 'Create your account' : 'Welcome back'}
        </h2>

        <p className="mt-2 text-base text-slate-500">
          {mode === 'signup'
            ? 'Join UniGlobe to explore and save universities.'
            : 'Sign in to continue your university journey.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="mb-2 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
                required
                disabled={loading}
                className="w-full rounded-2xl border border-slate-300 px-5 py-4 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}
          {mode === 'signup' && (
  <div>
    <label
      htmlFor="auth-phone"
      className="mb-2 block text-sm font-medium text-slate-700"
    >
      WhatsApp number
    </label>

    <input
      id="auth-phone"
      type="tel"
      autoComplete="tel"
      value={phoneNumber}
      onChange={(event) => setPhoneNumber(event.target.value)}
      placeholder="+91 9876543210"
      required
      disabled={loading}
      className="w-full rounded-2xl border border-slate-300 px-5 py-4 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
    />
  </div>
)}

          <div>
            <label htmlFor="auth-email" className="mb-2 block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              disabled={loading}
              className="w-full rounded-2xl border border-slate-300 px-5 py-4 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                minLength={6}
                required
                disabled={loading}
                className="w-full rounded-2xl border border-slate-300 px-5 py-4 pr-14 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
              >
                {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-4 text-lg font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <LoaderCircle size={21} className="animate-spin" />}
            {loading
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-slate-600 sm:text-base">
          {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={switchMode}
            disabled={loading}
            className="font-semibold text-blue-600 hover:text-blue-800"
          >
            {mode === 'signup' ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </div>
    </div>
  );
}
