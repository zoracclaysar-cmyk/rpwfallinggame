import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types';

const THEME_STORAGE_KEY = 'falling-rpw-theme';

function detectInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'morning';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'morning' || saved === 'night') return saved;
  } catch {
    // Ignore storage access errors
  }
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? 'morning' : 'night';
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(detectInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', theme === 'night' ? '#0D1321' : '#F5F7FA');
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'morning' ? 'night' : 'morning'));
  };

  return {
    theme,
    isNight: theme === 'night',
    setTheme,
    toggleTheme,
  };
}
