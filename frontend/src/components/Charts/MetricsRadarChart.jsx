// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Radar chart comparing DistilBERT and the TF-IDF baseline on the test split (real numbers from /api/metrics)
// Key Interface/Contract: Accepts `{ metrics }` (MetricsResponse); renders Recharts <RadarChart> with hover tooltips

import React from 'react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, Legend } from 'recharts';
import ChartCard from './ChartCard.jsx';
import { COLORS, tooltipProps } from './chartTheme.js';

const toPercent = (v) => (v == null ? null : Number((v * 100).toFixed(2)));

export default function MetricsRadarChart({ metrics }) {
  const hasData = Boolean(metrics && metrics.tfidf);

  // Precision and recall in the report are macro-averaged over the two classes (the subtitle says so).
  const rows = hasData
    ? [
        ['Accuracy', metrics.accuracy, metrics.tfidf.accuracy],
        ['Precision', metrics.precision, metrics.tfidf.precision],
        ['Recall', metrics.recall, metrics.tfidf.recall],
        ['Macro F1', metrics.macro_f1, metrics.tfidf.macro_f1],
        ['ROC-AUC', metrics.roc_auc, metrics.tfidf.roc_auc],
      ]
        // ROC-AUC can be missing (null) if its report file is not in the repo; skip that axis then.
        .filter(([, bert]) => bert != null)
        .map(([metric, bert, tfidf]) => ({ metric, DistilBERT: toPercent(bert), 'TF-IDF': toPercent(tfidf) }))
    : [];

  return (
    <ChartCard
      title="Performance Radar: DistilBERT vs. TF-IDF Baseline"
      subtitle="Test split. Precision and recall are macro-averaged over the two classes. The axis starts at 50% so the gap is visible."
      empty={!hasData}
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={rows} outerRadius="58%">
            <PolarGrid opacity={0.3} />
            <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
            <PolarRadiusAxis angle={90} domain={[50, 100]} tick={{ fontSize: 10 }} />
            <Radar name="DistilBERT" dataKey="DistilBERT" stroke={COLORS.bert} fill={COLORS.bert} fillOpacity={0.45} isAnimationActive={false} />
            <Radar name="TF-IDF" dataKey="TF-IDF" stroke={COLORS.tfidf} fill={COLORS.tfidf} fillOpacity={0.3} isAnimationActive={false} />
            <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
