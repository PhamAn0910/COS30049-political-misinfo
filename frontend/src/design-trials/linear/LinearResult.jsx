// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Design trial B's result: a pastel verdict card (the one colour moment), the model comparison and the
//   plain-language explanation, each sharpening in with Linear's blur-and-slide reveal
// Key Interface/Contract: `<LinearVerdictCard result />`, `<LinearModels result />`, `<LinearExplanation result />` (each a
//   `PredictResponse`), `<LinearEmptyResult />` before the first check and `<LinearResultSkeleton />` while checking.
//   Composes the real ModelComparison and ResultExplanation, so the wording and numbers match the real page.

import React from 'react';
import { motion } from 'framer-motion';
import ModelComparison from '../../components/Predict/ModelComparison.jsx';
import ResultExplanation from '../../components/Predict/ResultExplanation.jsx';
import { confidenceBand } from '../../components/Predict/ConfidenceGauge.jsx';
import { useMotion } from './motion.js';

const RISK_DOT = { low: 'bg-factual', moderate: 'bg-caution', high: 'bg-misinfo' };

export function Eyebrow({ children, className = '' }) {
  return <p className={`font-mono text-[11px] uppercase tracking-[0.08em] text-fg-faint ${className}`}>{children}</p>;
}

export function StatusDot({ className = '' }) {
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${className}`} aria-hidden="true" />;
}

export function LinearVerdictCard({ result }) {
  const m = useMotion();
  const isMisinfo = result.veracity_label === 'misinformation';
  const pct = result.veracity_score * 100;
  const band = confidenceBand(result.veracity_score);
  const risk = (result.spread_risk || 'low').toLowerCase();

  return (
    <motion.article {...m.reveal} className="linear-on-pastel rounded-card p-6" aria-labelledby="linear-verdict-title">
      <Eyebrow>Verdict</Eyebrow>
      <h2 id="linear-verdict-title" className="mt-2 flex items-center gap-2.5 text-2xl font-[590] tracking-[-0.02em]">
        <StatusDot className={isMisinfo ? 'bg-misinfo' : 'bg-factual'} />
        <span className={isMisinfo ? 'text-misinfo-title' : 'text-factual-title'}>
          Likely {isMisinfo ? 'misinformation' : 'factual'}
        </span>
      </h2>

      <p className="mt-6 text-[56px] font-[510] leading-none tracking-[-0.035em] tabular-nums text-fg">
        {pct.toFixed(1)}
        <span className="ml-0.5 text-3xl text-fg-muted">%</span>
      </p>
      <p className="mt-2 text-sm text-fg-muted">
        Model confidence, <span className="font-[590] text-fg">{band.word.toLowerCase()}</span>
      </p>

      <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-track" aria-hidden="true">
        <div className={`h-full rounded-full ${isMisinfo ? 'bg-misinfo' : 'bg-factual'}`} style={{ width: `${pct}%` }} />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-black/10 pt-4 text-sm">
        <div>
          <dt className="text-fg-muted">Spread risk</dt>
          <dd className="mt-1 flex items-center gap-2 font-[590] text-fg">
            <StatusDot className={RISK_DOT[risk] ?? 'bg-factual'} />
            {result.spread_risk}
          </dd>
        </div>
        <div>
          <dt className="text-fg-muted">Estimated reach</dt>
          <dd className="mt-1 font-[590] tabular-nums text-fg">~{result.expected_reach?.toLocaleString()} users join the thread</dd>
        </div>
      </dl>
    </motion.article>
  );
}

export function LinearModels({ result }) {
  const m = useMotion();
  return (
    <motion.section
      {...m.revealLater}
      aria-label="How the two models judged this claim"
      className="rounded-card border border-line bg-surface p-5 [&>section]:mt-0 [&>section]:border-t-0 [&>section]:pt-0"
    >
      <ModelComparison result={result} />
    </motion.section>
  );
}

export function LinearExplanation({ result }) {
  const m = useMotion();
  return (
    <motion.div
      {...m.revealLater}
      className="rounded-card border border-line bg-surface p-6 [&>div]:max-w-3xl [&>div]:space-y-4 [&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent [&>div]:p-0"
    >
      <ResultExplanation result={result} />
    </motion.div>
  );
}

export function LinearEmptyResult() {
  return (
    <div className="rounded-card border border-dashed border-line-strong p-6">
      <p className="text-lg font-[590] tracking-[-0.01em] text-fg">No claim checked yet</p>
      <p className="mt-1 text-sm text-fg-muted">The verdict, how sure the model is and the spread estimate appear here.</p>
      <ul className="mt-5 space-y-2 text-sm text-fg-secondary">
        <li className="flex items-center gap-2.5"><StatusDot className="bg-misinfo" /> Likely misinformation</li>
        <li className="flex items-center gap-2.5"><StatusDot className="bg-factual" /> Likely factual</li>
        <li className="flex items-center gap-2.5"><StatusDot className="bg-caution" /> Moderate spread risk</li>
      </ul>
    </div>
  );
}

// Shown while checking: the verdict card's outline with Linear's shimmer, instead of a spinner.
export function LinearResultSkeleton() {
  return (
    <div role="status" className="rounded-card border border-line bg-surface p-6">
      <span className="sr-only">Analysing the claim and estimating its spread...</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="linear-shimmer h-3 w-16 rounded bg-muted" />
        <div className="linear-shimmer h-7 w-2/3 rounded bg-muted" />
        <div className="linear-shimmer h-14 w-1/2 rounded bg-muted" />
        <div className="linear-shimmer h-1 w-full rounded bg-muted" />
      </div>
    </div>
  );
}
