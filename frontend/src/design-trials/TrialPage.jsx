// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Frame for one design trial: scopes its tokens with data-ds, loads its page lazily, adds the switcher
// Key Interface/Contract: `<TrialPage trial={...} />` with an entry from trials.js. Everything inside the data-ds wrapper
//   reads the trial's --ds-* values; the switcher sits outside it, so it looks the same on every trial.

import React, { Suspense } from 'react';
import ErrorBoundary from '../components/common/ErrorBoundary.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import TrialSwitcher from './TrialSwitcher.jsx';

export default function TrialPage({ trial }) {
  const { Page } = trial;
  return (
    <>
      {/* font-sans re-reads --ds-font-sans here, so a trial's own font applies inside the wrapper. pb-28 keeps the
          last content clear of the floating switcher. */}
      <div data-ds={trial.id} className="min-h-screen bg-canvas pb-28 font-sans text-fg">
        <ErrorBoundary>
          <Suspense fallback={<LoadingSpinner label="Loading the design trial..." />}>
            <Page />
          </Suspense>
        </ErrorBoundary>
      </div>
      <TrialSwitcher />
    </>
  );
}
