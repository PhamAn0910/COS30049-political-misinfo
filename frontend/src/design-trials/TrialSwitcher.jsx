// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Floating bar on the preview pages to jump between the current design and each design trial
// Key Interface/Contract: No props; reads TRIALS. Shown only on /preview/* pages, never on the real app.

import React from 'react';
import { NavLink } from 'react-router-dom';
import { TRIALS } from './trials.js';

const linkClass = ({ isActive }) =>
  `inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors ${
    isActive ? 'bg-accent-hover text-on-accent' : 'text-fg-muted hover:bg-hover hover:text-fg'
  }`;

export default function TrialSwitcher() {
  return (
    <nav
      aria-label="Design trials"
      aria-describedby="trial-switcher-note"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3"
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface/95 p-1 shadow-lg backdrop-blur">
        <span className="hidden px-3 text-xs font-semibold text-fg-subtle sm:inline">Design trial</span>
        <NavLink to="/" end className={linkClass}>
          Current
        </NavLink>
        {TRIALS.map((t) => (
          <NavLink key={t.id} to={t.path} className={linkClass}>
            {t.label}
          </NavLink>
        ))}
        <span id="trial-switcher-note" className="hidden pr-3 pl-1 text-xs text-fg-muted lg:inline">
          Only Check a claim is restyled; other pages open in the current design.
        </span>
      </div>
    </nav>
  );
}
