// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Clickable sample claims from the test split that fill the verifier form
// Key Interface/Contract: Accepts `{ onPick, disabled }`; calls `onPick(text)` with the chosen claim

import React from 'react';
import { SAMPLE_CLAIMS } from './sampleClaims.js';

export default function SampleClaims({ onPick, disabled = false }) {
  return (
    <div>
      <p className="text-xs font-medium text-fg-muted">
        No claim to hand? Try one from our test set (the dataset label is shown, so you can compare it with the
        model):
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {SAMPLE_CLAIMS.map((claim) => {
          const isMisinfo = claim.label === 'misinformation';
          return (
            <li key={claim.id} className="max-w-full">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(claim.text)}
                title={claim.text}
                className="flex min-h-11 max-w-full items-center gap-2 rounded-control border border-line-strong bg-surface-subtle px-3 py-1.5 text-left text-xs text-fg-secondary transition hover:border-accent-ring hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span
                  className={`shrink-0 rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    isMisinfo
                      ? 'bg-misinfo-soft text-misinfo-text'
                      : 'bg-factual-soft text-factual-text'
                  }`}
                >
                  {isMisinfo ? 'Misinfo' : 'Factual'}
                </span>
                {/* line-clamp, not truncate: nowrap text would force the page wider than a phone screen. */}
                <span className="min-w-0 line-clamp-1 break-all sm:break-normal">{claim.text}</span>
                <span className="shrink-0 text-[10px] text-fg-hint">{claim.source}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
