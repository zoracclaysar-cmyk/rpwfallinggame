import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import morningSky from '../assets/images/morning_sky_hero_1798218312416.jpg';
import nightSky from '../assets/images/night_sky_hero_1798218313218.jpg';
import {
  logInWithGmail,
  signInWithGooglePopup,
  signUpWithGmail,
} from '../lib/firebase';
import {
  mapAuthError,
  validateGmailAddress,
  validatePassword,
} from '../lib/validation';
import type { ThemeMode } from '../types';
import { ThemeToggle } from './ThemeToggle';
import { InstallAppButton } from './InstallAppButton';

interface AuthViewProps {
  initialMode: 'signup' | 'login';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToRules: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode,
  theme,
  onToggleTheme,
  onBackToRules,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isNight = theme === 'night';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailCheck = validateGmailAddress(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid @gmail.com address.');
      return;
    }

    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      setError(passwordCheck.error || 'Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUpWithGmail(emailCheck.email, password);
      } else {
        await logInWithGmail(emailCheck.email, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGooglePopup();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-canvas text-ink theme-surface">
      <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-12">
        {/* Atmospheric Visual Column */}
        <div className="relative hidden lg:flex lg:col-span-6 lg:flex-col lg:justify-between overflow-hidden p-12">
          <img
            src={morningSky}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              isNight ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <img
            src={nightSky}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              isNight ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div
            className={`absolute inset-0 transition-colors duration-700 ${
              isNight
                ? 'bg-gradient-to-t from-[#0D1321]/90 via-[#0D1321]/35 to-[#0D1321]/55'
                : 'bg-gradient-to-t from-[#1B2434]/65 via-[#1B2434]/15 to-[#1B2434]/35'
            }`}
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="font-display text-2xl font-semibold text-white tracking-tight">
              Falling Game RPW
            </span>
          </div>

          <div className="relative z-10 max-w-md">
            <h1 className="font-display text-5xl font-semibold leading-[1.08] text-white tracking-tight">
              {isNight ? 'Quiet night talks, safely kept.' : 'Warm morning chats, free of noise.'}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-white/85">
              No ads, no tracking scripts, and no placeholder accounts. Sign in to build your private RPW persona and discover genuine chatmates.
            </p>
            <div className="mt-6 flex items-center gap-2 text-xs text-white/80">
              <ShieldCheck className="h-4 w-4 text-[#B6DDD1]" aria-hidden="true" />
              <span>Your Gmail stays private and is never shown to other users</span>
            </div>
          </div>
        </div>

        {/* Form Column */}
        <div className="flex flex-col lg:col-span-6">
          <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 pt-safe md:px-10">
            <button
              type="button"
              onClick={onBackToRules}
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Read Rules</span>
            </button>
            <div className="flex items-center gap-2.5 shrink-0">
              <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
              <InstallAppButton />
            </div>
          </header>

          <main className="flex flex-1 items-center justify-center px-5 py-10 md:px-10">
            <div className="w-full max-w-md">
              <div className="lg:hidden mb-6">
                <span className="font-display text-3xl font-semibold tracking-tight text-ink">
                  Falling Game RPW
                </span>
              </div>

              <h2 className="font-display text-4xl font-semibold tracking-tight text-ink">
                {mode === 'signup' ? 'Create account' : 'Welcome back'}
              </h2>
              <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                {mode === 'signup'
                  ? 'Sign up with your Gmail address and a password of at least 6 characters.'
                  : 'Log in with your Gmail address to unlock chatmate discovery and messages.'}
              </p>

              {/* Segmented mode switcher */}
              <div
                className="mt-6 grid grid-cols-2 rounded-xl border border-line bg-surface-muted p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Sign up
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Log in
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-ink-secondary mb-1.5"
                  >
                    Gmail address
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      required
                      className="theme-surface min-h-[48px] w-full rounded-xl border border-line bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-ink-secondary mb-1.5"
                  >
                    Password (minimum 6 characters)
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter at least 6 characters"
                      minLength={6}
                      required
                      className="theme-surface min-h-[48px] w-full rounded-xl border border-line bg-surface pl-10 pr-12 text-sm text-ink placeholder:text-ink-muted focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-confirm"
                      className="block text-xs font-medium text-ink-secondary mb-1.5"
                    >
                      Confirm password
                    </label>
                    <input
                      id="auth-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      minLength={6}
                      required
                      className="theme-surface min-h-[48px] w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent"
                    />
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs font-medium text-ink leading-relaxed"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signup'
                      ? 'Create account'
                      : 'Log in'}
                </button>
              </form>

              <div className="my-6 flex items-center gap-3 text-xs text-ink-muted">
                <div className="h-px flex-1 bg-line" />
                <span>or</span>
                <div className="h-px flex-1 bg-line" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="theme-surface inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <p className="mt-6 text-center text-xs text-ink-muted leading-relaxed">
                By continuing, you confirm your acceptance of the{' '}
                <button
                  type="button"
                  onClick={onBackToRules}
                  className="font-medium text-ink underline underline-offset-4 hover:text-accent cursor-pointer"
                >
                  Rules &amp; Regulations
                </button>
                .
              </p>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};
