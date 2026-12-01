// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The Check a claim page in design trial A (Eilo), shown at /preview/eilo: a two-tone title with the
//   recent-checks figures, the form beside the verdict cards, then the explanation, the model comparison and the history
// Key Interface/Contract: Default export, lazily loaded by design-trials/trials.js. Uses the same `useCheckClaim` data and the
//   same form, explanation, comparison and history components as pages/Dashboard.jsx, so it behaves exactly like the real page.

import React from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import './tokens.css';
import EiloShell from './EiloShell.jsx';
import TwoToneTitle from './TwoToneTitle.jsx';
import EiloStats from './EiloStats.jsx';
import { EiloVerdictCard, EiloModelPanel, EiloExplanation, EiloWaitingCard } from './EiloResult.jsx';
import InputForm from '../../components/Predict/InputForm.jsx';
import PredictionHistory from '../../components/Predict/PredictionHistory.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { ServerStatusBanner } from '../../pages/Dashboard.jsx';
import { useCheckClaim } from '../../hooks/useCheckClaim.js';

export default function EiloCheckClaim() {
  const { check, result, loading, error, isOnline, isChecking, retryHealth, history } = useCheckClaim();
  const showResult = result && !loading;

  return (
    <EiloShell>
      <div className="space-y-3">
        <header className="grid gap-8 pb-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <TwoToneTitle as="h1" size="display" first="Check a claim" second="before you share it" />
            <p className="mt-4 max-w-[60ch] text-sm text-fg-subtle">
              Paste a political claim or a breaking-news tweet. A fine-tuned DistilBERT model says whether it reads like
              misinformation, and a spread model estimates how many people might join the conversation.
            </p>
          </div>
          {isOnline && <EiloStats items={history.items} total={history.total} className="lg:col-span-5" />}
        </header>

        {!isOnline && <ServerStatusBanner isChecking={isChecking} onRetry={retryHealth} />}

        <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
          {/* Sample claims as square tiles instead of pills, like the shot's filter chips. */}
          <div className="lg:col-span-7 [&_li>button]:min-h-11 [&_li>button]:rounded-control [&>form]:border-0 [&>form]:shadow-none">
            <InputForm onSubmit={check} loading={loading} offline={!isOnline} />
          </div>

          <div className="space-y-3 lg:col-span-5" aria-live="polite">
            {loading && (
              <div className="eilo-on-yellow rounded-card bg-[color:var(--eilo-yellow)] p-6">
                <LoadingSpinner label="Analysing the claim and estimating its spread..." />
              </div>
            )}
            {error && !loading && (
              <div role="alert" className="rounded-card border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-text">
                {error}
              </div>
            )}
            {showResult && <EiloVerdictCard result={result} />}
            {showResult && <EiloModelPanel result={result} />}
            {!result && !loading && !error && <EiloWaitingCard />}
          </div>
        </div>

        {showResult && <EiloExplanation result={result} />}

        {isOnline && (
          <div className="[&>section]:border-0 [&_button]:min-h-11">
            <PredictionHistory
              items={history.items}
              total={history.total}
              loading={history.loading}
              error={history.error}
              clearing={history.clearing}
              onClear={history.clear}
              onRetry={history.refresh}
            />
          </div>
        )}
      </div>
    </EiloShell>
  );
}
