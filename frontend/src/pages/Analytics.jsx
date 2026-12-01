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
import TwoToneTitle from '../components/common/TwoToneTitle.jsx';
import Kpi from '../components/common/Kpi.jsx';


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
      <div className="rounded-control border border-misinfo-line bg-misinfo-wash p-4 text-sm text-misinfo-title">
        <p className="font-semibold">Could not load the analytics data.</p>
        <p className="mt-1">{metricsError || cascadesError}</p>
        <p className="mt-1">Check that the backend is running on port 8000, then try again.</p>
        <button
          type="button"
          onClick={() => { refetchMetrics(); refetchCascades(); }}
          className="mt-3 rounded-control bg-misinfo-strong px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-misinfo-strong"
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
        <TwoToneTitle as="h1" size="display" first="Model insights" second="how well it works" />
        <p className="mt-4 max-w-[70ch] text-sm text-fg-subtle">
          Evaluation of the fine-tuned DistilBERT against the TF-IDF + Logistic Regression baseline on PHEME, plus the user communities found by Louvain clustering.
        </p>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi highlight label="DistilBERT Macro F1" value={metrics.macro_f1.toFixed(4)} hint={`TF-IDF baseline: ${metrics.tfidf.macro_f1.toFixed(4)}`} />
        <Kpi label="ROC-AUC" value={metrics.roc_auc != null ? metrics.roc_auc.toFixed(3) : 'n/a'} hint={`TF-IDF baseline: ${metrics.tfidf.roc_auc.toFixed(3)}`} />
        <Kpi label="Cascades analysed" value={stats.total_cascades.toLocaleString('en-US')} hint={`Mean depth ${stats.avg_depth}, mean size ${stats.avg_virality}`} />
        <Kpi label="Louvain communities" value={communitySummary.communities} hint={`Modularity ${communitySummary.modularity}`} />
      </div>

      {/* Honest limitation note, as promised in the Assignment 2 report */}
      {unseenF1 != null && (
        <div className="rounded-control border border-caution-line bg-caution-wash p-3 text-sm text-caution-text">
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
