import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Monitor, Smartphone, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallAppButtonProps {
  variant?: 'primary' | 'secondary';
  className?: string;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({
  variant = 'secondary',
  className = '',
}) => {
  const { canNativeInstall, isInstalled, isIOS, triggerInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

  if (isInstalled && !justInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canNativeInstall) {
      const outcome = await triggerInstall();
      if (outcome === 'installed') {
        setJustInstalled(true);
      } else if (outcome === 'manual') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const baseStyles =
    variant === 'primary'
      ? 'bg-accent text-accent-ink hover:bg-accent-hover border-transparent'
      : 'bg-surface/90 text-ink border-line hover:bg-surface-muted';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`theme-surface inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${baseStyles} ${className}`}
      >
        {justInstalled ? (
          <>
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Installed</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Install App</span>
          </>
        )}
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
          >
            <div className="theme-surface w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-ink shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="install-guide-title"
                    className="font-display text-2xl font-semibold tracking-tight"
                  >
                    Install Falling Game RPW
                  </h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Add a dedicated app icon so it opens cleanly in its own tab or home screen on phone or computer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-secondary hover:bg-surface-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 space-y-5">
                <div className="border-t border-line pt-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Smartphone className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>{isIOS ? 'iPhone or iPad (Safari)' : 'Phone (Android or iPhone)'}</span>
                  </div>
                  {isIOS ? (
                    <ol className="mt-2 space-y-1.5 text-sm text-ink-secondary leading-relaxed list-decimal list-inside">
                      <li>Tap the Share icon at the bottom of Safari.</li>
                      <li>Scroll down and choose Add to Home Screen.</li>
                      <li>Tap Add to launch Falling Game RPW full-screen.</li>
                    </ol>
                  ) : (
                    <ol className="mt-2 space-y-1.5 text-sm text-ink-secondary leading-relaxed list-decimal list-inside">
                      <li>On Android Chrome, tap the menu button (three dots).</li>
                      <li>Select Install app or Add to Home screen.</li>
                      <li>On iPhone Safari, tap Share then Add to Home Screen.</li>
                    </ol>
                  )}
                </div>

                <div className="border-t border-line pt-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Monitor className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>Computer (Chrome, Edge, or Brave)</span>
                  </div>
                  <ol className="mt-2 space-y-1.5 text-sm text-ink-secondary leading-relaxed list-decimal list-inside">
                    <li>Click the install icon at the right edge of your address bar.</li>
                    <li>Or open the browser menu and select Install Falling Game RPW.</li>
                    <li>It will open in a clean standalone window with quick access.</li>
                  </ol>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover cursor-pointer"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
