// Role/Owner: Member 2 (ML & Data Engineering Lead), from the identical cards on the Batch and Model insights pages
// Core Responsibility: Headline-number tile: a label, a big plain number and an optional hint
// Key Interface/Contract: `<Kpi label value hint? highlight? />`. `highlight` puts the tile on the yellow highlight; use it
//   for at most one tile per page, the figure the page is about.

import React from 'react';

export default function Kpi({ label, value, hint, highlight = false }) {
  return (
    <div className={`rounded-card p-5 ${highlight ? 'on-highlight bg-highlight-yellow' : 'bg-surface'}`}>
      <div className="text-sm font-semibold leading-tight text-fg-subtle">{label}</div>
      <div className="mt-3 text-4xl font-normal leading-none tracking-tight tabular-nums text-fg">{value}</div>
      {hint && <div className="mt-2 text-xs text-fg-subtle">{hint}</div>}
    </div>
  );
}
