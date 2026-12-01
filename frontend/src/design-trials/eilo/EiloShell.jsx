// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: App frame for design trial A (Eilo): a light top bar with the pages as segmented tabs, square tile
//   buttons and a status tile, then the page and the footer
// Key Interface/Contract: `<EiloShell>{page}</EiloShell>`. Same pages, status and theme behaviour as components/Layout/Header.jsx
//   (top bar, links inline from 768 px, menu button below); only the styling follows docs/design-refs/eilo-dashboard/.

import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Moon, Sun } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Footer from '../../components/Layout/Footer.jsx';
import { useHealthStatus } from '../../hooks/useHealthStatus.js';
import { useTheme } from '../../hooks/useTheme.js';
import { NAV_ITEMS } from '../../components/Layout/navItems.js';

// On a trial preview, "Check a claim" is the page being previewed, so it shows as the selected tab.
const isCurrent = (path, pathname) => (path === '/' ? pathname.startsWith('/preview/') : pathname === path);

const tileClass =
  'inline-flex h-11 w-11 items-center justify-center rounded-control bg-surface text-fg-control transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ring';

function Tabs({ vertical = false }) {
  const { pathname } = useLocation();
  return (
    <ul className={vertical ? 'grid gap-1' : 'inline-flex items-center gap-1 rounded-control bg-surface-subtle/80 p-1'}>
      {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
        const current = isCurrent(path, pathname);
        return (
          <li key={path}>
            <Link
              to={path}
              aria-current={current ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ring ${
                vertical ? 'w-full' : ''
              } ${current ? `${vertical ? 'bg-surface-subtle' : 'bg-surface'} font-semibold text-fg` : 'text-fg-muted hover:bg-surface/60 hover:text-fg'}`}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function EiloShell({ children }) {
  const { status } = useHealthStatus();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-control text-lg font-semibold leading-none tracking-tight"
            aria-label="MisinfoDetector, go to Check a claim"
          >
            <span className="text-fg">Misinfo</span>
            <span className="text-fg-subtle">Detector</span>
          </Link>

          <nav aria-label="Main" className="order-last hidden w-full md:block lg:order-none lg:ml-6 lg:w-auto">
            <Tabs />
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <StatusBadge status={status} />
            <button
              type="button"
              onClick={toggle}
              className={tileClass}
              aria-label={`Switch to ${nextTheme} mode`}
              title={`Switch to ${nextTheme} mode`}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-control bg-accent text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ring md:hidden"
              aria-expanded={menuOpen}
              aria-controls="eilo-mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="eilo-mobile-nav" aria-label="Main" className="mx-4 mb-3 rounded-card bg-surface p-2 md:hidden">
            <Tabs vertical />
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 pt-4 md:px-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}
