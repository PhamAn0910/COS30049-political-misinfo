// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The Check a claim page in design trial B (Linear), shown at /preview/linear: a two-tone statement, the
//   form beside the verdict column, the explanation, then recent checks grouped by verdict
// Key Interface/Contract: Default export, lazily loaded by design-trials/trials.js. Uses the same `useCheckClaim` data and the
//   same form, comparison and explanation components as pages/Dashboard.jsx, so it behaves exactly like the real page.

import React from 'react';
import '@fontsource-variable/inter';
import './tokens.css';
import LinearShell from './LinearShell.jsx';
import GroupedHistory from './GroupedHistory.jsx';
import {
  Eyebrow,
  LinearVerdictCard,
  LinearModels,
  LinearExplanation,
  LinearEmptyResult,
  LinearResultSkeleton,
} from './LinearResult.jsx';
import InputForm from '../../components/Predict/InputForm.jsx';
import { ServerStatusBanner } from '../../pages/Dashboard.jsx';
import { useCheckClaim } from '../../hooks/useCheckClaim.js';

export default function LinearCheckClaim() {
  const { check, result, loading, error, isOnline, isChecking, retryHealth, history } = useCheckClaim();
  const showResult = result && !loading;

  return (
    <LinearShell>
      <div className="space-y-12">
        {/* Two-tone statement, as on linear.app: the key phrase bright, the rest of the sentence grey. */}
        <div className="max-w-4xl text-2xl font-[510] leading-[1.25] tracking-[-0.022em] sm:text-[32px]">
          <h1 className="inline text-fg">Check a claim before you share it.</h1>{' '}
          <p className="inline text-fg-muted">
            Paste a political claim or a breaking-news tweet. A fine-tuned DistilBERT model says whether it reads like
            misinformation, and a spread model estimates how many people might join the conversation.
          </p>
        </div>

        {!isOnline && <ServerStatusBanner isChecking={isChecking} onRetry={retryHealth} />}

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <Eyebrow className="mb-3">01 · Claim</Eyebrow>
            {/* Hairline card, no shadow; the field focus ring uses the indigo accent. */}
            <div className="[&>form]:rounded-card [&>form]:shadow-none [&_li>button]:min-h-11">
              <InputForm onSubmit={check} loading={loading} offline={!isOnline} />
            </div>
          </div>

          <div className="space-y-3 lg:col-span-5" aria-live="polite">
            <Eyebrow className="mb-3">02 · Verdict</Eyebrow>
            {loading && <LinearResultSkeleton />}
            {error && !loading && (
              <div role="alert" className="rounded-card border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-text">
                {error}
              </div>
            )}
            {showResult && <LinearVerdictCard result={result} />}
            {showResult && <LinearModels result={result} />}
            {!result && !loading && !error && <LinearEmptyResult />}
          </div>
        </div>

        {showResult && <LinearExplanation result={result} />}

        {isOnline && (
          <GroupedHistory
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
    </LinearShell>
  );
}
