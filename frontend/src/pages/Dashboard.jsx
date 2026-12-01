// Role/Owner: Member 1 (Full-Stack & Integration Lead); offline and error states and recent checks by Member 2
// Core Responsibility: Main claim verification view integrating InputForm, ResultCard, the recent-checks panel and live prediction hooks
// Key Interface/Contract: Integrates `useCheckClaim` (prediction, server status, history) with `InputForm.jsx`, `ResultCard.jsx`
//   and `PredictionHistory.jsx`; the history reloads after every successful check

import React from 'react';
import InputForm from '../components/Predict/InputForm.jsx';
import ResultCard from '../components/Predict/ResultCard.jsx';
import PredictionHistory from '../components/Predict/PredictionHistory.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { useCheckClaim } from '../hooks/useCheckClaim.js';

export function ServerStatusBanner({ isChecking, onRetry }) {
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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-fg">
          Political & Breaking News Veracity Detector
        </h1>
        <p className="mt-1 text-sm text-fg-subtle">
          Paste a political claim or a breaking-news tweet. A fine-tuned DistilBERT model says whether it reads like
          misinformation, and a spread model estimates how many people might join the conversation.
        </p>
      </div>

      {!isOnline && <ServerStatusBanner isChecking={isChecking} onRetry={retryHealth} />}

      <InputForm onSubmit={check} loading={loading} offline={!isOnline} />

      {loading && <LoadingSpinner label="Analysing the claim and estimating its spread..." />}

      {error && !loading && (
        <div
          role="alert"
          className="rounded-control border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-text"
        >
          {error}
        </div>
      )}

      {result && !loading && <ResultCard result={result} />}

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
