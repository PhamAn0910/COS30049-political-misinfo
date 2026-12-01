// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Side-by-side verdicts of DistilBERT and the TF-IDF + Logistic Regression baseline for one claim
// Key Interface/Contract: Accepts `{ result }` matching `PredictResponse`; reads `veracity_*` and `baseline_prediction`.
//   Renders as the pink highlight panel with a white tile per model.

import React from 'react';

const LABEL_TEXT = { misinformation: 'Misinformation', factual: 'Factual' };

function ModelVerdict({ name, method, label, confidence }) {
  const isMisinfo = label === 'misinformation';
  const percent = confidence * 100;

  return (
    <div className="rounded-control bg-surface p-4">
      <p className="text-sm font-semibold text-fg">{name}</p>
      <p className="text-xs text-fg-subtle">{method}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className={`inline-flex items-center rounded-control px-2 py-0.5 text-xs font-semibold ${
          isMisinfo
            ? 'bg-misinfo-soft text-misinfo-text'
            : 'bg-factual-soft text-factual-text'
        }`}>
          {LABEL_TEXT[label] ?? label}
        </span>
        <span className="whitespace-nowrap text-sm font-medium tabular-nums text-fg-secondary">
          {/* One decimal, like the rest of the result card, so 0.998 reads 99.8% and not 100%. */}
          {percent.toFixed(1)}% sure
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full rounded-full bg-muted" aria-hidden="true">
        <div
          className={`h-1.5 rounded-full ${isMisinfo ? 'bg-misinfo' : 'bg-factual'}`}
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
      <p className="rounded-card bg-surface p-5 text-xs text-fg-subtle">
        Model comparison is not available: the TF-IDF baseline is not loaded on the server.
      </p>
    );
  }

  const disagree = baseline.label !== result.veracity_label;

  return (
    <section className="rounded-card bg-highlight-pink p-5 sm:p-6" aria-labelledby="model-comparison-title">
      <h2 id="model-comparison-title" className="text-lg font-semibold leading-tight text-fg">
        How the two models judged this claim
      </h2>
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
        <div role="status" className="mt-3 rounded-control border border-caution-line bg-caution-wash p-3 text-sm text-caution-text">
          <strong>The models disagree.</strong> The baseline only sees which words appear, so claims that share the
          same keywords look alike to it, while DistilBERT reads how the words are used. Neither model is always
          right, so check this claim against a trusted source before sharing it.
        </div>
      ) : (
        <p className="mt-3 text-sm text-fg-muted">
          Both models agree on this claim.
        </p>
      )}
    </section>
  );
}
