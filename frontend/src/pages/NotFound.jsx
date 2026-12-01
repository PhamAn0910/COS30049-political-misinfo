// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Page shown for any URL that is not one of the app's pages
// Key Interface/Contract: Mounted by the catch-all route in App.jsx; links back to the claim checker

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import TwoToneTitle from '../components/common/TwoToneTitle.jsx';

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="text-sm font-semibold text-accent-text">404</p>
      <TwoToneTitle as="h1" size="display" first="Page" second="not found" className="mt-2" />
      <p className="mt-2 break-words text-sm text-fg-subtle">
        There is no page at <code className="rounded bg-muted px-1">{pathname}</code>. Use the menu
        above, or go back to the claim checker.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-control bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover"
      >
        Check a claim
      </Link>
    </div>
  );
}
