// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: What the result column shows before the first check: three short steps on the lavender highlight
// Key Interface/Contract: No props

import React from 'react';
import TwoToneTitle from '../common/TwoToneTitle.jsx';

const STEPS = [
  'Paste a claim, or pick one of the samples.',
  'Press Verify claim.',
  'Read the verdict, how sure the model is, and how far it may spread.',
];

export default function ResultPlaceholder() {
  return (
    <article className="rounded-card bg-highlight-lavender p-5 sm:p-6">
      <TwoToneTitle first="Your result" second="appears here" />
      <ol className="mt-5 space-y-3 text-sm text-fg-secondary">
        {STEPS.map((step, i) => (
          <li key={step} className="flex gap-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-control bg-surface text-xs font-semibold tabular-nums text-fg">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </article>
  );
}
