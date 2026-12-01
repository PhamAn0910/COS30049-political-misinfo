// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The list of design-system trials: preview URL, switcher label, tab title and lazily loaded page
// Key Interface/Contract: `TRIALS` and `findTrial(pathname)`, used by App.jsx (routing, titles) and TrialSwitcher.jsx.
//   Temporary: the whole design-trials folder is deleted once a design system is chosen.
//
// How the trials work: each trial page renders inside <div data-ds="eilo|linear"> (TrialPage.jsx). Its tokens.css
// overrides the --ds-* variables from src/index.css inside that wrapper only, so the real pages are untouched. Data comes
// from hooks/useCheckClaim.js, the same hook the real page uses. The plan is in plans/261201-0551-design-system-trials/
// and the reference screenshots are in docs/design-refs/.

import { lazy } from 'react';

export const TRIALS = [
  {
    id: 'eilo',
    path: '/preview/eilo',
    label: 'A · Eilo',
    title: 'Design trial A: Eilo',
    Page: lazy(() => import('./eilo/EiloCheckClaim.jsx')),
  },
  {
    id: 'linear',
    path: '/preview/linear',
    label: 'B · Linear',
    title: 'Design trial B: Linear',
    Page: lazy(() => import('./linear/LinearCheckClaim.jsx')),
  },
];

// Matches "/preview/eilo" and "/preview/eilo/"; anything else is not a trial.
export const findTrial = (pathname) => TRIALS.find((t) => t.path === pathname.replace(/\/+$/, ''));
