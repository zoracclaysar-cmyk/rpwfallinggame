import React, { useState } from 'react';
import { ShieldCheck, ArrowRight, CheckSquare, Square } from 'lucide-react';
import morningSky from '../assets/images/morning_sky_hero_1798218312416.jpg';
import nightSky from '../assets/images/night_sky_hero_1798218313218.jpg';
import { RULES_AND_REGULATIONS, RULES_EFFECTIVE_DATE, RULES_VERSION } from '../constants/rules';
import type { ThemeMode } from '../types';
import { ThemeToggle } from './ThemeToggle';
import { InstallAppButton } from './InstallAppButton';

interface RulesGateViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAccept: (mode: 'signup' | 'login') => void;
  alreadyAccepted?: boolean;
  onClose?: () => void;
}

export const RulesGateView: React.FC<RulesGateViewProps> = ({
  theme,
  onToggleTheme,
  onAccept,
  alreadyAccepted = false,
  onClose,
}) => {
  const [checked, setChecked] = useState(alreadyAccepted);
  const [error, setError] = useState('');
  const isNight = theme === 'night';

  const handleProceed = (mode: 'signup' | 'login') => {
    if (!checked) {
      setError('Please confirm you have read and agree to the Rules & Regulations before continuing.');
      return;
    }
    setError('');
    onAccept(mode);
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-canvas text-ink theme-surface">
      {/* Atmospheric Morning / Night Sky Hero Backdrop */}
      <div className="relative h-[280px] md:h-[340px] w-full overflow-hidden">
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
              ? 'bg-gradient-to-b from-[#0D1321]/60 via-[#0D1321]/45 to-[#0D1321]'
              : 'bg-gradient-to-b from-[#F5F7FA]/75 via-[#F5F7FA]/30 to-[#F5F7FA]'
          }`}
        />

        {/* Top Bar inside Hero */}
        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 pt-safe md:px-10 md:py-5">
          <div
            className={`text-lg font-display font-semibold tracking-tight whitespace-nowrap shrink-0 md:text-2xl transition-colors duration-500 ${
              isNight ? 'text-white' : 'text-[#182130]'
            }`}
          >
            Falling Game RPW
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <InstallAppButton />
          </div>
        </header>

        {/* Hero Statement */}
        <div className="relative z-10 mx-auto max-w-6xl px-5 pt-6 md:px-10 md:pt-10">
          <h1
            className={`font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl ${
              isNight ? 'text-[#F3F6FB]' : 'text-[#182130]'
            }`}
          >
            Rules &amp; Regulations
          </h1>
          <p
            className={`mt-3 max-w-2xl text-sm leading-relaxed md:text-base ${
              isNight ? 'text-[#D3DBEC]' : 'text-[#2C394E]'
            }`}
          >
            Read our community agreement first before creating an account or signing in.
            Falling Game RPW launches clean with zero placeholder accounts and protects your profile from ads and trackers automatically.
          </p>
          {!onClose && (
            <a
              href="#accept-rules"
              className={`mt-3 inline-flex lg:hidden items-center gap-1.5 text-xs font-medium underline underline-offset-4 ${
                isNight ? 'text-[#E9C2BC]' : 'text-[#96453F]'
              }`}
            >
              <span>Jump to agreement &amp; sign up</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {/* Main R&R Document */}
      <main className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-2 md:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 8 Columns: Full Rules */}
          <section
            aria-label="Community Rules and Regulations"
            className="lg:col-span-8 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted tabular-nums">
              <span>Version {RULES_VERSION}</span>
              <span aria-hidden="true">·</span>
              <span>Effective {RULES_EFFECTIVE_DATE}</span>
              <span aria-hidden="true">·</span>
              <span>18+ RPW Community</span>
            </div>

            <div className="divide-y divide-line border-y border-line">
              {RULES_AND_REGULATIONS.map((section) => (
                <article key={section.id} className="py-6">
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                    <span className="mr-2 font-mono text-sm font-medium text-accent tabular-nums">
                      {section.number}.{' '}
                    </span>
                    {section.title}
                  </h2>
                  <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                    {section.summary}
                  </p>
                  <ul className="mt-4 space-y-2.5 text-sm text-ink leading-relaxed">
                    {section.points.map((point) => (
                      <li key={point} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          {/* Right 4 Columns: Acceptance Gate Card */}
          <aside id="accept-rules" className="lg:col-span-4 lg:sticky lg:top-8 scroll-mt-6">
            <div className="theme-surface rounded-2xl border border-line bg-surface p-6">
              <div className="flex items-center gap-2.5 text-ink">
                <ShieldCheck className="h-5 w-5 text-sage shrink-0" aria-hidden="true" />
                <h2 className="text-base font-semibold tracking-tight">
                  Privacy Shield Active
                </h2>
              </div>
              <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                Ads and third-party tracking beacons are blocked automatically on this tab.
                Your Gmail stays private and is never published on your RPW profile.
              </p>

              <div className="mt-5 border-t border-line pt-5">
                {onClose ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                  >
                    Back to app
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => {
                        setChecked((prev) => !prev);
                        setError('');
                      }}
                      className="flex w-full items-start gap-3 rounded-xl border border-line bg-surface-muted/60 p-3.5 text-left text-sm text-ink transition-colors hover:bg-surface-muted cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                      ) : (
                        <Square className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                      )}
                      <span className="leading-snug">
                        I am 18 or older, and I have read and agree to the Falling Game RPW Rules &amp; Regulations.
                      </span>
                    </button>

                    {error && (
                      <p role="alert" className="mt-3 text-xs font-medium text-accent">
                        {error}
                      </p>
                    )}

                    <div className="mt-5 space-y-3">
                      <button
                        type="button"
                        onClick={() => handleProceed('signup')}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                      >
                        <span>Sign up with Gmail</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProceed('login')}
                        className="theme-surface inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted cursor-pointer"
                      >
                        Log in to existing account
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-5 border-t border-line pt-4 flex items-center justify-between text-xs text-ink-muted">
                <span>Morning &amp; Night Themes</span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="font-medium text-ink underline underline-offset-4 hover:text-accent cursor-pointer"
                >
                  Switch to {isNight ? 'daylight' : 'night'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
