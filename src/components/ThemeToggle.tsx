import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggle,
  compact = false,
}) => {
  const isNight = theme === 'night';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isNight ? 'Switch to Morning Vibes daylight theme' : 'Switch to Night Vibes dark theme'}
      title={isNight ? 'Morning Vibes' : 'Night Vibes'}
      className={`theme-surface inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface/90 text-sm font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0 cursor-pointer ${
        compact ? 'px-3' : 'px-4'
      }`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <Sun
          className={`h-4 w-4 transition-all duration-500 ${
            isNight ? 'rotate-90 scale-0 opacity-0 absolute' : 'rotate-0 scale-100 opacity-100'
          }`}
          aria-hidden="true"
        />
        <Moon
          className={`h-4 w-4 transition-all duration-500 ${
            isNight ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0 absolute'
          }`}
          aria-hidden="true"
        />
      </span>
      {!compact && <span>{isNight ? 'Night Vibes' : 'Morning Vibes'}</span>}
    </button>
  );
};
