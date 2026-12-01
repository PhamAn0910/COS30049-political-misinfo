// Role/Owner: Member 1 (Full-Stack & Integration Lead); routed navigation, mobile menu, theme toggle and design-system styling by Member 2
// Core Responsibility: Top bar with branding, page navigation as segmented tabs (inline from 768 px, a menu button below),
//   live status badge and theme toggle
// Key Interface/Contract: No props; reads NAV_ITEMS, the current URL (react-router), `useHealthStatus` and `useTheme`

import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Moon, Sun } from 'lucide-react';
import StatusBadge from '../common/StatusBadge.jsx';
import { useHealthStatus } from '../../hooks/useHealthStatus.js';
import { useTheme } from '../../hooks/useTheme.js';
import { NAV_ITEMS } from './navItems.js';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ring';

// The current page is a white tab on the grey tab strip; in the vertical menu (already on white) it gets a grey tile.
const tabClass = (vertical) => ({ isActive }) =>
  `inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-sm transition-colors ${focusRing} ${vertical ? 'w-full' : ''} ${
    isActive
      ? `${vertical ? 'bg-surface-subtle' : 'bg-surface'} font-semibold text-fg`
      : 'text-fg-muted hover:bg-surface/60 hover:text-fg'
  }`;

function NavTabs({ vertical = false }) {
  return (
    <ul className={vertical ? 'grid gap-1' : 'inline-flex flex-wrap items-center gap-1 rounded-control bg-surface-subtle/80 p-1'}>
      {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
        <li key={path}>
          {/* `end` stops "/" from also matching every other page. NavLink sets aria-current="page" on the active link. */}
          <NavLink to={path} end={path === '/'} className={tabClass(vertical)}>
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
    <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6">
        <Link
          to="/"
          className={`inline-flex min-h-11 items-center rounded-control text-lg font-semibold leading-none tracking-tight ${focusRing}`}
          aria-label="MisinfoDetector, go to Check a claim"
        >
          <span className="text-fg">Misinfo</span>
          <span className="text-fg-subtle">Detector</span>
        </Link>

        {/* From 768 px the tabs show inline; between 768 and 1024 px they sit on their own row under the brand. */}
        <nav aria-label="Main" className="order-last hidden w-full md:block lg:order-none lg:ml-6 lg:w-auto">
          <NavTabs />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <StatusBadge status={status} />
          <button
            type="button"
            onClick={toggle}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-control bg-surface text-fg-control transition-colors hover:bg-hover ${focusRing}`}
            aria-label={`Switch to ${nextTheme} mode`}
            title={`Switch to ${nextTheme} mode`}
          >
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-control bg-accent text-on-accent transition-colors hover:bg-accent-hover md:hidden ${focusRing}`}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Main" className="mx-4 mb-3 rounded-card bg-surface p-2 md:hidden">
          <NavTabs vertical />
        </nav>
      )}
    </header>
  );
}
