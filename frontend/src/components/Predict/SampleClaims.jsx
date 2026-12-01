// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Clickable sample claims from the test split that fill the verifier form
// Key Interface/Contract: Accepts `{ onPick, disabled }`; calls `onPick(text)` with the chosen claim

import React from 'react';
import { SAMPLE_CLAIMS } from './sampleClaims.js';

export default function SampleClaims({ onPick, disabled = false }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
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
                className="flex max-w-full items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 transition hover:border-brand-500 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    isMisinfo
                      ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  }`}
                >
                  {isMisinfo ? 'Misinfo' : 'Factual'}
                </span>
                {/* line-clamp, not truncate: nowrap text would force the page wider than a phone screen. */}
                <span className="min-w-0 line-clamp-1 break-all sm:break-normal">{claim.text}</span>
                <span className="shrink-0 text-[10px] text-slate-400">{claim.source}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
