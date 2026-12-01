// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Analytics page compiling headline numbers and five charts, all drawn from real Assignment 2 results
// Key Interface/Contract: Integrates `useMetrics` and `useCascades` with the Recharts components in components/Charts/

import React from 'react';
import MetricsRadarChart from '../components/Charts/MetricsRadarChart.jsx';
import ConfusionMatrix from '../components/Charts/ConfusionMatrix.jsx';
import CategoryBarChart from '../components/Charts/CategoryBarChart.jsx';
import CascadeBubbleChart from '../components/Charts/CascadeBubbleChart.jsx';
import EventGeneralisationChart from '../components/Charts/EventGeneralisationChart.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { useMetrics } from '../hooks/useMetrics.js';
import { useCascades } from '../hooks/useCascades.js';

// Small headline-number card
function Kpi({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
    </div>
  );
}

// Everything this page draws; the large network graph is left to the Echo chambers page.
const ANALYTICS_PARTS = ['stats', 'communities', 'summary'];

export default function Analytics() {
  const { metrics, loading: metricsLoading, error: metricsError, refetch: refetchMetrics } = useMetrics();
  const { stats, communities, communitySummary, loading: cascadesLoading, error: cascadesError, refetch: refetchCascades } = useCascades(ANALYTICS_PARTS);

  if (metricsLoading || cascadesLoading) {
    return <LoadingSpinner label="Loading model evaluation metrics and charts..." />;
  }

  // If either request failed, say so clearly and let the user retry. Never show made-up numbers.
  if (metricsError || cascadesError) {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
        <p className="font-semibold">Could not load the analytics data.</p>
        <p className="mt-1">{metricsError || cascadesError}</p>
        <p className="mt-1">Check that the backend is running on port 8000, then try again.</p>
        <button
          type="button"
          onClick={() => { refetchMetrics(); refetchCascades(); }}
          className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
        >
          Retry
        </button>
      </div>
    );
  }

  // Average F1 over the held-out events (about 0.55): used in the honesty note below.
  const perEvent = metrics?.per_event || [];
  const unseenF1 = perEvent.length
    ? perEvent.reduce((sum, e) => sum + e.distilbert_macro_f1, 0) / perEvent.length
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Model Performance & Cascade Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Evaluation of the fine-tuned DistilBERT against the TF-IDF + Logistic Regression baseline on PHEME, plus the user communities found by Louvain clustering.
        </p>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="DistilBERT Macro F1" value={metrics.macro_f1.toFixed(4)} hint={`TF-IDF baseline: ${metrics.tfidf.macro_f1.toFixed(4)}`} />
        <Kpi label="ROC-AUC" value={metrics.roc_auc != null ? metrics.roc_auc.toFixed(3) : 'n/a'} hint={`TF-IDF baseline: ${metrics.tfidf.roc_auc.toFixed(3)}`} />
        <Kpi label="Cascades analysed" value={stats.total_cascades.toLocaleString('en-US')} hint={`Mean depth ${stats.avg_depth}, mean size ${stats.avg_virality}`} />
        <Kpi label="Louvain communities" value={communitySummary.communities} hint={`Modularity ${communitySummary.modularity}`} />
      </div>

      {/* Honest limitation note, as promised in the Assignment 2 report */}
      {unseenF1 != null && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <strong>Read the scores with care.</strong> On a news event the model has never seen, Macro F1 falls to about {unseenF1.toFixed(2)} (chart below).
          The deployed model is the INT8-quantised version, so live results can sit about one F1 point below these FP32 test scores.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MetricsRadarChart metrics={metrics} />
        <ConfusionMatrix matrix={metrics.confusion_matrix} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EventGeneralisationChart perEvent={perEvent} testF1={metrics.macro_f1} />
        <CategoryBarChart distribution={stats.category_distribution} />
      </div>

      <CascadeBubbleChart communities={communities} overallFalseShare={communitySummary.false_share_overall} />
    </div>
  );
}
