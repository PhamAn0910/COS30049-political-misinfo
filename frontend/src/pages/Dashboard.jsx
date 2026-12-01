// Role/Owner: Member 1 (Full-Stack & Integration Lead); offline and error states and recent checks by Member 2
// Core Responsibility: Main claim verification view: two-tone title with recent-check figures, the form beside the verdict
//   column (verdict card, model comparison), the explanation, and the recent-checks panel
// Key Interface/Contract: Integrates `useCheckClaim` (prediction, server status, history) with `InputForm.jsx`, `ResultCard.jsx`
//   and `PredictionHistory.jsx`; the history reloads after every successful check

import React from 'react';
import InputForm from '../components/Predict/InputForm.jsx';
import ResultCard from '../components/Predict/ResultCard.jsx';
import ModelComparison from '../components/Predict/ModelComparison.jsx';
import ResultExplanation from '../components/Predict/ResultExplanation.jsx';
import ResultPlaceholder from '../components/Predict/ResultPlaceholder.jsx';
import HistoryStats from '../components/Predict/HistoryStats.jsx';
import TwoToneTitle from '../components/common/TwoToneTitle.jsx';
import PredictionHistory from '../components/Predict/PredictionHistory.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { useCheckClaim } from '../hooks/useCheckClaim.js';

function ServerStatusBanner({ isChecking, onRetry }) {
  if (isChecking) {
    return (
      <div
        role="status"
        className="rounded-control border border-caution-line bg-caution-wash p-4 text-sm text-caution-text"
      >
        Connecting to the analysis server...
      </div>
    );
  }
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-control border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-text sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="font-semibold">The analysis server is not reachable.</p>
        <p className="mt-1">
          Claims cannot be checked right now. If you just started the backend, it needs a few seconds to load the
          model. This page checks again every few seconds and unlocks the form as soon as the server answers.
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-control border border-misinfo-edge bg-surface px-4 py-2 text-sm font-semibold text-misinfo-text transition hover:bg-misinfo-soft"
      >
        Check again
      </button>
    </div>
  );
}

export default function Dashboard() {
  const { check, result, loading, error, isOnline, isChecking, retryHealth, history } = useCheckClaim();
  const showResult = result && !loading;

  return (
    <div className="space-y-3">
      <header className="grid gap-8 pb-5 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <TwoToneTitle as="h1" size="display" first="Check a claim" second="before you share it" />
          <p className="mt-4 max-w-[60ch] text-sm text-fg-subtle">
            Paste a political claim or a breaking-news tweet. A fine-tuned DistilBERT model says whether it reads like
            misinformation, and a spread model estimates how many people might join the conversation.
          </p>
        </div>
        {isOnline && <HistoryStats items={history.items} total={history.total} className="lg:col-span-5" />}
      </header>

      {!isOnline && <ServerStatusBanner isChecking={isChecking} onRetry={retryHealth} />}

      <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <InputForm onSubmit={check} loading={loading} offline={!isOnline} />
        </div>

        <div className="space-y-3 lg:col-span-5" aria-live="polite">
          {loading && (
            <div className="on-highlight rounded-card bg-highlight-yellow p-6">
              <LoadingSpinner label="Analysing the claim and estimating its spread..." />
            </div>
          )}
          {error && !loading && (
            <div role="alert" className="rounded-card border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-text">
              {error}
            </div>
          )}
          {showResult && <ResultCard result={result} />}
          {showResult && <ModelComparison result={result} />}
          {!result && !loading && !error && <ResultPlaceholder />}
        </div>
      </div>

      {showResult && <ResultExplanation result={result} />}

      {isOnline && (
        <PredictionHistory
          items={history.items}
          total={history.total}
          loading={history.loading}
          error={history.error}
          clearing={history.clearing}
          onClear={history.clear}
          onRetry={history.refresh}
        />
      )}
    </div>
  );
}
