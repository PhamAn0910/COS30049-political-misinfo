// Role/Owner: Member 1 (Full-Stack & Integration Lead); routed navigation, mobile menu and theme toggle by Member 2
// Core Responsibility: Top bar with branding, page navigation (inline from 768 px, a menu button below), live status badge and theme toggle
// Key Interface/Contract: No props; reads NAV_ITEMS, the current URL (react-router), `useHealthStatus` and `useTheme`

import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Moon, Sun } from 'lucide-react';
import StatusBadge from '../common/StatusBadge.jsx';
import { useHealthStatus } from '../../hooks/useHealthStatus.js';
import { useTheme } from '../../hooks/useTheme.js';
import { NAV_ITEMS } from './navItems.js';

const linkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-400'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
  }`;

const iconButtonClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900';

function NavLinks({ vertical = false }) {
  return (
    <ul className={vertical ? 'flex flex-col gap-1' : 'flex flex-wrap items-center gap-1'}>
      {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
        <li key={path}>
          {/* `end` stops "/" from also matching every other page. NavLink sets aria-current="page" on the active link. */}
          <NavLink to={path} end={path === '/'} className={(state) => `${linkClass(state)} ${vertical ? 'w-full' : ''}`}>
            <Icon size={16} aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

export default function Header() {
  const { status } = useHealthStatus();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  // Close the mobile menu after navigating, and with the Escape key.
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:px-6">
        <Link to="/" className="flex items-center gap-2 rounded-lg text-lg font-bold tracking-tight" aria-label="MisinfoDetector, go to Check a claim">
          <span><span className="text-red-500">Misinfo</span><span className="text-brand-600 dark:text-brand-400">Detector</span></span>
          <span className="hidden rounded bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600 xl:inline dark:bg-slate-800 dark:text-slate-400">
            PolitiFact + PHEME
          </span>
        </Link>

        {/* From 768 px the links show inline; between 768 and 1024 px they sit on their own row under the brand. */}
        <nav aria-label="Main" className="order-last hidden w-full md:block lg:order-none lg:w-auto">
          <NavLinks />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <StatusBadge status={status} />
          <button
            type="button"
            onClick={toggle}
            className={iconButtonClass}
            aria-label={`Switch to ${nextTheme} mode`}
            title={`Switch to ${nextTheme} mode`}
          >
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className={`${iconButtonClass} md:hidden`}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-slate-200 px-4 py-3 md:hidden dark:border-slate-800">
          <NavLinks vertical />
        </nav>
      )}
    </header>
  );
}
