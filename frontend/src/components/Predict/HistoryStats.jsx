// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: A row of big plain figures summarising the recent checks already loaded on the claim page
// Key Interface/Contract: `<HistoryStats items total />` from `usePredictionHistory`; renders nothing when there are no checks.
//   Every figure is computed from the history the server returned; nothing is estimated or invented.

import React from 'react';

function Figure({ first, second, value }) {
  return (
    <div>
      <dt className="text-sm font-semibold leading-tight">
        <span className="block text-fg">{first}</span>
        <span className="block font-medium text-fg-subtle">{second}</span>
      </dt>
      <dd className="mt-2 text-3xl font-normal leading-none tracking-tight tabular-nums text-fg sm:text-4xl">{value}</dd>
    </div>
  );
}

export default function HistoryStats({ items, total, className = '' }) {
  if (!items?.length) return null;
  const flagged = items.filter((e) => e.veracity_label === 'misinformation').length;
  const avg = items.reduce((sum, e) => sum + e.veracity_score, 0) / items.length;
  // The history endpoint returns the latest checks only; say so when the server holds more than were loaded.
  const scope = items.length < total ? `of the last ${items.length}` : 'misinformation';

  return (
    <dl className={`grid grid-cols-3 gap-4 ${className}`}>
      <Figure first="Checks" second="on this server" value={total} />
      <Figure first="Flagged" second={scope} value={flagged} />
      <Figure first="Average" second="confidence" value={`${(avg * 100).toFixed(0)}%`} />
    </dl>
  );
}
