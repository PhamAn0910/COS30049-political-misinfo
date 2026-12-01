// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Live bar chart of the most recent checks: how likely each claim is misinformation, coloured by verdict
// Key Interface/Contract: Accepts `{ items }` from GET /api/predict/history (newest first); redraws whenever `items` changes

import React, { useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { tooltipProps } from '../Charts/chartTheme.js';

const MAX_BARS = 20;

const excerpt = (text, max = 70) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

// Probability that the claim is misinformation, whatever the verdict was.
const misinfoPercent = (e) => 100 * (e.veracity_label === 'misinformation' ? e.veracity_score : 1 - e.veracity_score);

function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ ...tooltipProps.contentStyle, padding: '8px 10px', maxWidth: 260, color: '#e2e8f0' }}>
      <div style={{ fontWeight: 600 }}>Check #{d.id}</div>
      <div style={{ marginTop: 2 }}>{d.excerpt}</div>
      <div style={{ marginTop: 4 }}>
        {d.label === 'misinformation' ? 'Misinformation' : 'Factual'}, {d.misinfo.toFixed(1)}% chance of misinformation
      </div>
      <div>Spread risk: {d.risk}</div>
    </div>
  );
}

export default function HistoryTrendChart({ items }) {
  // Oldest on the left, so a new check appears as a new bar on the right.
  const data = useMemo(
    () =>
      items
        .slice(0, MAX_BARS)
        .reverse()
        .map((e) => ({
          id: e.id,
          name: `#${e.id}`,
          misinfo: misinfoPercent(e),
          label: e.veracity_label,
          risk: e.spread_risk,
          excerpt: excerpt(e.text),
        })),
    [items]
  );

  return (
    <div className="h-56 w-full" role="img" aria-label={`Bar chart of the last ${data.length} checks and their chance of being misinformation`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="1 4" opacity={0.35} vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10 }} />
          <ReferenceLine y={50} stroke="var(--ds-chart-guide)" strokeDasharray="2 4" />
          <Tooltip content={<TrendTooltip />} cursor={{ fill: 'rgba(148,163,184,0.15)' }} />
          {/* Thin rounded bars, like the reference design's thin lines with dots. */}
          <Bar dataKey="misinfo" radius={[4, 4, 4, 4]} maxBarSize={8} animationDuration={400}>
            {data.map((d) => (
              <Cell key={d.id} fill={d.label === 'misinformation' ? 'var(--ds-chart-misinfo)' : 'var(--ds-chart-factual)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
