// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Page shown for any URL that is not one of the app's pages
// Key Interface/Contract: Mounted by the catch-all route in App.jsx; links back to the claim checker

import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="text-sm font-semibold text-brand-600 dark:text-brand-400">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Page not found</h1>
      <p className="mt-2 break-words text-sm text-slate-500 dark:text-slate-400">
        There is no page at <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{pathname}</code>. Use the menu
        above, or go back to the claim checker.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Check a claim
      </Link>
    </div>
  );
}
