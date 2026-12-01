// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The verdict card: the label, the model confidence as a big plain number on the yellow highlight,
//   and the spread risk and estimated reach
// Key Interface/Contract: Accepts `{ result }` matching `PredictResponse`. The explanation (ResultExplanation) and the model
//   comparison (ModelComparison) are separate tiles placed by the page.

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import SpreadRiskBadge from './SpreadRiskBadge.jsx';
import { confidenceBand } from './confidence.js';

export default function ResultCard({ result }) {
  if (!result) return null;

  const isMisinfo = result.veracity_label === 'misinformation';
  const pct = result.veracity_score * 100;
  const band = confidenceBand(result.veracity_score);
  const Icon = isMisinfo ? XCircle : CheckCircle2;
  // Where the confidence sits on the 50-100% range (50% is a coin flip, the lowest a predicted label can have).
  const along = Math.min(100, Math.max(0, (pct - 50) * 2));

  return (
    <article className="on-highlight rounded-card bg-highlight-yellow p-5 sm:p-6" aria-labelledby="verdict-title">
      <div className="flex items-start justify-between gap-4">
        <h2 id="verdict-title" className="text-lg font-semibold leading-tight">
          <span className="block text-fg">Likely</span>
          <span className={`block font-medium ${isMisinfo ? 'text-misinfo-title' : 'text-factual-title'}`}>
            {isMisinfo ? 'misinformation' : 'factual'}
          </span>
        </h2>
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-white/60" aria-hidden="true">
          <Icon size={20} className={isMisinfo ? 'text-misinfo-title' : 'text-factual-title'} />
        </span>
      </div>

      <p className="mt-6 text-5xl font-normal leading-none tracking-tight tabular-nums text-fg">
        {pct.toFixed(1)}
        <span className="text-3xl">%</span>
      </p>
      <p className="mt-2 text-sm text-fg-muted">
        Model confidence · <span className="font-semibold text-fg">{band.word}</span>
      </p>

      {/* A thin line with a red dot at the confidence, in place of a heavy gauge. */}
      <div className="relative mt-4 h-px w-full bg-track" aria-hidden="true">
        <span className="absolute left-0 top-0 h-px bg-fg" style={{ width: `${along}%` }} />
        <span
          className="absolute -top-[3px] h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-[color:var(--ds-chart-misinfo)]"
          style={{ left: `${along}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-fg-muted">
        <span>50% (a coin flip)</span>
        <span>100%</span>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-black/10 pt-4">
        <div>
          <dt className="text-xs text-fg-muted">Spread risk</dt>
          <dd className="mt-1">
            <SpreadRiskBadge riskLevel={result.spread_risk} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-fg-muted">Estimated reach</dt>
          <dd className="mt-1 text-2xl font-normal leading-none tabular-nums text-fg">
            ~{result.expected_reach?.toLocaleString()}
            <span className="ml-1 text-xs text-fg-muted">users join the thread</span>
          </dd>
        </div>
      </dl>
    </article>
  );
}
