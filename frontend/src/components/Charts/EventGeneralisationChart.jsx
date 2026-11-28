// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Grouped bar chart of Macro F1 on news events held out of training, DistilBERT vs TF-IDF
// Key Interface/Contract: Accepts `{ perEvent, testF1 }` (MetricsResponse.per_event and macro_f1); the dashed line is the normal test F1

import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceLine } from 'recharts';
import ChartCard from './ChartCard.jsx';
import { COLORS, tooltipProps } from './chartTheme.js';

export default function EventGeneralisationChart({ perEvent = [], testF1 }) {
  const data = perEvent.map((e) => ({
    event: e.event,
    threads: e.threads,
    DistilBERT: e.distilbert_macro_f1,
    'TF-IDF': e.tfidf_macro_f1,
  }));

  return (
    <ChartCard
      title="How Well Does It Generalise to a New Event?"
      subtitle="Macro F1 when a whole news event is held out of training. Both models fall far below the normal test score."
      empty={data.length === 0}
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 15, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="event" interval={0} angle={-30} textAnchor="end" height={60} tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
            <Tooltip {...tooltipProps} cursor={{ fill: 'rgba(148,163,184,0.15)' }} formatter={(v) => v.toFixed(3)} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {testF1 != null && (
              <ReferenceLine y={testF1} stroke={COLORS.warn} strokeDasharray="4 4"
                label={{ value: `normal test F1 ${testF1}`, fontSize: 10, fill: COLORS.warn, position: 'insideTopRight' }} />
            )}
            <Bar dataKey="DistilBERT" fill={COLORS.bert} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="TF-IDF" fill={COLORS.tfidf} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
