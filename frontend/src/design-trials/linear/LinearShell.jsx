// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: App frame for design trial B (Linear): a translucent top bar with a hairline border and quiet icon
//   links, a menu drawer that slides in from the left on small screens, then the page and the footer
// Key Interface/Contract: `<LinearShell>{page}</LinearShell>`. Same pages, status and theme behaviour as
//   components/Layout/Header.jsx (top bar, links inline from 768 px, menu button below); styling follows docs/design-refs/linear/.

import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Moon, Sun, ScanSearch } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Footer from '../../components/Layout/Footer.jsx';
import { useHealthStatus } from '../../hooks/useHealthStatus.js';
import { useTheme } from '../../hooks/useTheme.js';
import { NAV_ITEMS } from '../../components/Layout/navItems.js';
import { useMotion } from './motion.js';

// On a trial preview, "Check a claim" is the page being previewed, so it shows as the current link.
const isCurrent = (path, pathname) => (path === '/' ? pathname.startsWith('/preview/') : pathname === path);

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ring';

function NavLinks({ vertical = false, firstLinkRef }) {
  const { pathname } = useLocation();
  return (
    <ul className={vertical ? 'grid gap-0.5' : 'flex flex-wrap items-center gap-0.5'}>
      {NAV_ITEMS.map(({ path, label, icon: Icon }, i) => {
        const current = isCurrent(path, pathname);
        return (
          <li key={path}>
            <Link
              ref={i === 0 ? firstLinkRef : undefined}
              to={path}
              aria-current={current ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-[13px] font-[510] transition-colors ${focusRing} ${
                vertical ? 'w-full' : ''
              } ${current ? 'bg-surface-subtle text-fg' : 'text-fg-muted hover:bg-hover hover:text-fg'}`}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function LinearShell({ children }) {
  const { status } = useHealthStatus();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const m = useMotion();
  const firstLinkRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    firstLinkRef.current?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus(); // back to the button that opened the drawer
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const ghostButton = `inline-flex h-11 w-11 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-hover hover:text-fg ${focusRing}`;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 px-4 py-1.5 md:px-6">
          <Link to="/" className={`inline-flex min-h-11 items-center gap-2 rounded-control ${focusRing}`} aria-label="MisinfoDetector, go to Check a claim">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-fg text-canvas" aria-hidden="true">
              <ScanSearch size={14} strokeWidth={2.25} />
            </span>
            <span className="text-[15px] font-[590] tracking-[-0.01em] text-fg">MisinfoDetector</span>
          </Link>

          <nav aria-label="Main" className="order-last hidden w-full pb-1.5 md:block lg:order-none lg:ml-4 lg:w-auto lg:pb-0">
            <NavLinks />
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <StatusBadge status={status} />
            <button type="button" onClick={toggle} className={ghostButton} aria-label={`Switch to ${nextTheme} mode`} title={`Switch to ${nextTheme} mode`}>
              {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              className={`${ghostButton} md:hidden`}
              aria-expanded={menuOpen}
              aria-controls="linear-mobile-nav"
              aria-label="Open menu"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-[60] md:hidden">
            <motion.div {...m.backdrop} className="absolute inset-0 bg-black/50" onClick={closeMenu} aria-hidden="true" />
            <motion.div
              {...m.drawer}
              id="linear-mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface p-3"
            >
              <div className="mb-2 flex items-center justify-between pl-3">
                <span className="text-[13px] font-[510] text-fg-muted">Pages</span>
                <button type="button" onClick={closeMenu} className={ghostButton} aria-label="Close menu">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <nav aria-label="Main">
                <NavLinks vertical firstLinkRef={firstLinkRef} />
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 pt-10 md:px-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}
