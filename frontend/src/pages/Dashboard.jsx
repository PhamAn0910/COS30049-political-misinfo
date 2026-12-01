// Role/Owner: Member 1 (Full-Stack & Integration Lead); offline and error states and recent checks by Member 2
// Core Responsibility: Main claim verification view integrating InputForm, ResultCard, the recent-checks panel and live prediction hooks
// Key Interface/Contract: Integrates `usePredict`, `usePredictionHistory` and `useHealthStatus` with `InputForm.jsx`, `ResultCard.jsx`
//   and `PredictionHistory.jsx`; the history reloads after every successful check

import React from 'react';
import InputForm from '../components/Predict/InputForm.jsx';
import ResultCard from '../components/Predict/ResultCard.jsx';
import PredictionHistory from '../components/Predict/PredictionHistory.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { usePredict } from '../hooks/usePredict.js';
import { usePredictionHistory } from '../hooks/usePredictionHistory.js';
import { useHealthStatus } from '../hooks/useHealthStatus.js';

function ServerStatusBanner({ isChecking, onRetry }) {
  if (isChecking) {
    return (
      <div
        role="status"
        className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
      >
        Connecting to the analysis server...
      </div>
    );
  }
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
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
        className="shrink-0 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900"
      >
        Check again
      </button>
    </div>
  );
}

export default function Dashboard() {
  const { predict, result, loading, error } = usePredict();
  const { isOnline, isChecking, refetch } = useHealthStatus();
  const history = usePredictionHistory({ enabled: isOnline });

  // The new check is stored by the server, so reloading the history adds its row and bar straight away.
  const handleSubmit = async (payload) => {
    const data = await predict(payload);
    history.refresh();
    return data;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Political & Breaking News Veracity Detector
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Paste a political claim or a breaking-news tweet. A fine-tuned DistilBERT model says whether it reads like
          misinformation, and a spread model estimates how many people might join the conversation.
        </p>
      </div>

      {!isOnline && <ServerStatusBanner isChecking={isChecking} onRetry={refetch} />}

      <InputForm onSubmit={handleSubmit} loading={loading} offline={!isOnline} />

      {loading && <LoadingSpinner label="Analysing the claim and estimating its spread..." />}

      {error && !loading && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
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
