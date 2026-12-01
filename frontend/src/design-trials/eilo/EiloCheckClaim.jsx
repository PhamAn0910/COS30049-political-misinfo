// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The Check a claim page in design trial A (Eilo), shown at /preview/eilo
// Key Interface/Contract: Default export, lazily loaded by design-trials/trials.js. Uses the same `useCheckClaim` data as
//   pages/Dashboard.jsx, so it checks claims, shows results and keeps history exactly like the real page.

import React from 'react';
import './tokens.css';
import EiloShell from './EiloShell.jsx';
import Dashboard from '../../pages/Dashboard.jsx';

export default function EiloCheckClaim() {
  return (
    <EiloShell>
      <Dashboard />
    </EiloShell>
  );
}
