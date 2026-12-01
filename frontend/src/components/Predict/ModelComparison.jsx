// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Side-by-side verdicts of DistilBERT and the TF-IDF + Logistic Regression baseline for one claim
// Key Interface/Contract: Accepts `{ result }` matching `PredictResponse`; reads `veracity_*` and `baseline_prediction`

import React from 'react';

const LABEL_TEXT = { misinformation: 'Misinformation', factual: 'Factual' };

function ModelVerdict({ name, method, label, confidence }) {
  const isMisinfo = label === 'misinformation';
  const percent = confidence * 100;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{method}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
          isMisinfo
            ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
        }`}>
          {LABEL_TEXT[label] ?? label}
        </span>
        <span className="whitespace-nowrap text-sm font-medium tabular-nums text-slate-700 dark:text-slate-300">
          {/* One decimal, like the rest of the result card, so 0.998 reads 99.8% and not 100%. */}
          {percent.toFixed(1)}% sure
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
        <div
          className={`h-1.5 rounded-full ${isMisinfo ? 'bg-red-500' : 'bg-emerald-500'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default function ModelComparison({ result }) {
  const baseline = result?.baseline_prediction;

  if (!baseline) {
    return (
      <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
        Model comparison is not available: the TF-IDF baseline is not loaded on the server.
      </p>
    );
  }

  const disagree = baseline.label !== result.veracity_label;

  return (
    <section className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800" aria-labelledby="model-comparison-title">
      <h4 id="model-comparison-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        How the two models judged this claim
      </h4>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ModelVerdict
          name="DistilBERT (main model)"
          method="Reads the whole sentence in context"
          label={result.veracity_label}
          confidence={result.veracity_score}
        />
        <ModelVerdict
          name="TF-IDF baseline"
          method="Counts words and short phrases only"
          label={baseline.label}
          confidence={baseline.confidence}
        />
      </div>
      {disagree ? (
        <div role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <strong>The models disagree.</strong> The baseline only sees which words appear, so claims that share the
          same keywords look alike to it, while DistilBERT reads how the words are used. Neither model is always
          right, so check this claim against a trusted source before sharing it.
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Both models agree on this claim.
        </p>
      )}
    </section>
  );
}
