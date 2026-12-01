// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Design trial A's result: a yellow verdict card with the confidence as a big plain number, a pink
//   panel comparing the two models, and the plain-language explanation tile
// Key Interface/Contract: `<EiloVerdictCard result />`, `<EiloModelPanel result />` and `<EiloExplanation result />`, each taking a
//   `PredictResponse`; `<EiloWaitingCard />` before the first check.
//   Composes the real SpreadRiskBadge, ResultExplanation and ModelComparison, so the wording and numbers match the real page.

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import SpreadRiskBadge from '../../components/Predict/SpreadRiskBadge.jsx';
import ResultExplanation from '../../components/Predict/ResultExplanation.jsx';
import ModelComparison from '../../components/Predict/ModelComparison.jsx';
import { confidenceBand } from '../../components/Predict/ConfidenceGauge.jsx';
import TwoToneTitle from './TwoToneTitle.jsx';

export function EiloVerdictCard({ result }) {
  const isMisinfo = result.veracity_label === 'misinformation';
  const pct = result.veracity_score * 100;
  const band = confidenceBand(result.veracity_score);
  const Icon = isMisinfo ? XCircle : CheckCircle2;

  return (
    <article className="eilo-on-yellow rounded-card bg-[color:var(--eilo-yellow)] p-5 sm:p-6" aria-labelledby="eilo-verdict-title">
      <div className="flex items-start justify-between gap-4">
        <h2 id="eilo-verdict-title" className="text-lg font-semibold leading-tight">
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

      {/* Eilo's thin line with a red dot at the end: how far along the 50-100% range the confidence sits. */}
      <div className="relative mt-4 h-px w-full bg-track" aria-hidden="true">
        <span
          className="absolute -top-[3px] h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-[color:var(--eilo-dot)]"
          style={{ left: `${Math.min(100, Math.max(0, (pct - 50) * 2))}%` }}
        />
        <span className="absolute left-0 top-0 h-px bg-fg" style={{ width: `${Math.min(100, Math.max(0, (pct - 50) * 2))}%` }} />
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

// The model cards sit on white inside the pink panel, like the shot's tiles.
export function EiloModelPanel({ result }) {
  return (
    <section
      aria-label="How the two models judged this claim"
      className="rounded-card bg-[color:var(--eilo-pink)] p-5 sm:p-6 [&>section]:mt-0 [&>section]:border-t-0 [&>section]:pt-0"
      style={{ '--ds-surface-raised': 'var(--ds-surface)' }}
    >
      <ModelComparison result={result} />
    </section>
  );
}

// Full-width white tile; the text keeps a readable line length inside it.
export function EiloExplanation({ result }) {
  return (
    <div className="rounded-card bg-surface p-5 sm:p-6 [&>div]:max-w-3xl [&>div]:space-y-4 [&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent [&>div]:p-0">
      <ResultExplanation result={result} />
    </div>
  );
}

export function EiloWaitingCard() {
  return (
    <article className="rounded-card bg-[color:var(--eilo-lavender)] p-5 sm:p-6">
      <TwoToneTitle first="Your result" second="appears here" />
      <ol className="mt-5 space-y-3 text-sm text-fg-secondary">
        {[
          'Paste a claim, or pick one of the samples.',
          'Press Verify claim.',
          'Read the verdict, how sure the model is, and how far it may spread.',
        ].map((step, i) => (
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
