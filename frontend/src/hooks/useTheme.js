// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Light/dark theme state: starts from the saved choice or the OS setting, saves the user's choice
// Key Interface/Contract: `useTheme()` returns `{ theme, toggle }` with theme 'light' | 'dark'; it sets the `dark` class on <html>,
//   which the `dark:` variant in index.css reads. index.html applies the same class before first paint to avoid a flash.

import { useState, useEffect, useCallback } from 'react';

export const THEME_STORAGE_KEY = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null; // storage blocked (private mode, sandboxed iframe)
  }
}

const systemTheme = () => (window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light');

export function useTheme() {
  const [theme, setTheme] = useState(() => savedTheme() ?? systemTheme());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme; // native controls (scrollbars, date pickers) follow too
  }, [theme]);

  // Follow OS changes only while the user has not picked a theme themselves.
  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY);
    if (!mq) return undefined;
    const onChange = (e) => {
      if (!savedTheme()) setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // still switch for this visit
    }
    setTheme(next);
  }, [theme]);

  return { theme, toggle };
}
