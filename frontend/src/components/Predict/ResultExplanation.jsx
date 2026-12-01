// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Plain-language explanation of a prediction: label, confidence band and spread estimate
// Key Interface/Contract: Accepts `{ result }` matching `PredictResponse`; rendered inside ResultCard

import React from 'react';
import { confidenceBand } from './ConfidenceGauge.jsx';

const SPREAD_MEANING = {
  low: 'smaller than most real threads in our data',
  moderate: 'about average for the real threads in our data',
  high: 'larger than most real threads in our data',
};

// One decimal, so 0.998 reads 99.8% (as in the card header) instead of a misleading 100%.
function pct(value) {
  return `${((value ?? 0) * 100).toFixed(1)}%`;
}

function ProbabilityBar({ factual, misinfo }) {
  const factualPct = factual * 100;
  return (
    <div>
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        role="img"
        aria-label={`Factual ${pct(factual)}, misinformation ${pct(misinfo)}`}
      >
        <div className="bg-emerald-500" style={{ width: `${factualPct}%` }} />
        <div className="flex-1 bg-red-500" />
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Factual {pct(factual)}</span>
        <span>Misinformation {pct(misinfo)}</span>
      </div>
    </div>
  );
}

export default function ResultExplanation({ result }) {
  if (!result) return null;

  const isMisinfo = result.veracity_label === 'misinformation';
  const score = result.veracity_score ?? 0.5;
  const band = confidenceBand(score);
  const breakdown = result.confidence_breakdown || {};
  const factual = breakdown.factual ?? (isMisinfo ? 1 - score : score);
  const misinfo = breakdown.misinformation ?? (isMisinfo ? score : 1 - score);
  const reach = result.expected_reach ?? 0;
  const risk = (result.spread_risk || 'Low').toLowerCase();

  const labelText = isMisinfo
    ? 'The model thinks this text reads like misinformation: it looks more like the false or unconfirmed claims and rumours in its training data (PolitiFact fact-checks and PHEME breaking-news tweets) than like the true ones.'
    : 'The model thinks this text reads like a factual claim: it looks more like the true claims and confirmed news in its training data (PolitiFact fact-checks and PHEME breaking-news tweets) than like the false ones.';

  const confidenceText = {
    strong: `It is confident: it gives this label ${pct(score)}. Results this strong are usually, but not always, right.`,
    medium: `It is fairly confident: it gives this label ${pct(score)}. Treat it as a lean, not a verdict.`,
    weak: `It is unsure: ${pct(score)} is close to a coin toss (50%), so the two labels are almost tied. Do not rely on this result.`,
  }[band.tone];

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white/70 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
      <h4 className="font-semibold text-slate-900 dark:text-slate-100">What this result means</h4>

      <section className="space-y-1">
        <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-500">The label</h5>
        <p>{labelText}</p>
      </section>

      <section className="space-y-2">
        <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          The confidence ({band.word.toLowerCase()})
        </h5>
        <p>{confidenceText}</p>
        <ProbabilityBar factual={factual} misinfo={misinfo} />
      </section>

      <section className="space-y-1">
        <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-500">The spread estimate</h5>
        <p>
          If this author posted it, about <strong>{reach.toLocaleString()}</strong>{' '}
          {reach === 1 ? 'user' : 'users'} would be expected to join the conversation thread. That is{' '}
          <strong>{result.spread_risk}</strong> risk: {SPREAD_MEANING[risk] || SPREAD_MEANING.low}. The estimate
          comes from a regression model trained on real PHEME Twitter threads (usually a few to a few dozen
          people), and it only uses the follower count and verified badge, not the text.
        </p>
      </section>

      <p className="border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        This is a machine-learning estimate based on how the text is written, not a fact-check. Check trusted
        sources before sharing.
      </p>
    </div>
  );
}
