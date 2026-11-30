// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Horizontal bar chart of how many PHEME cascades each news event contributes (real data from /api/cascades/stats)
// Key Interface/Contract: Accepts `{ distribution }`, an object like { ferguson: 1143, ... }; renders Recharts <BarChart>

import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import ChartCard from './ChartCard.jsx';
import { COLORS, tooltipProps } from './chartTheme.js';

export default function CategoryBarChart({ distribution }) {
  // Object -> array, biggest event first
  const data = Object.entries(distribution || {})
    .map(([event, count]) => ({ event, count }))
    .sort((a, b) => b.count - a.count);
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <ChartCard
      title="Cascades per News Event"
      subtitle={`${total.toLocaleString('en-US')} PHEME cascades across ${data.length} events. Charlie Hebdo alone is about a third.`}
      empty={data.length === 0}
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="event" width={110} tick={{ fontSize: 11 }} />
            <Tooltip {...tooltipProps} cursor={{ fill: 'rgba(148,163,184,0.15)' }} formatter={(v) => [v.toLocaleString('en-US'), 'Cascades']} />
            <Bar dataKey="count" fill={COLORS.bert} radius={[0, 4, 4, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
