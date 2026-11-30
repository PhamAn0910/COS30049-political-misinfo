// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Bubble chart of the Louvain communities with the highest false-rumour share (real data from /api/cascades/communities)
// Key Interface/Contract: Accepts `{ communities, overallFalseShare }`; x = users, y = false share %, bubble size = participations

import React from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import ChartCard from './ChartCard.jsx';
import { COLORS, tooltipProps } from './chartTheme.js';

// Custom tooltip: shows everything we know about the hovered community.
function CommunityTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const c = payload[0].payload;
  return (
    <div style={tooltipProps.contentStyle} className="p-2 text-slate-200">
      <div className="font-semibold">Community {c.community}</div>
      <div>False-rumour share: {c.falsePct.toFixed(1)}%</div>
      <div>Users: {c.users}</div>
      <div>Participations: {c.participations}</div>
      <div>Main event: {c.topEvent} ({c.purity.toFixed(0)}% of its users)</div>
      <div>Verified users: {c.verified.toFixed(1)}%</div>
    </div>
  );
}

export default function CascadeBubbleChart({ communities = [], overallFalseShare }) {
  const data = communities.map((c) => ({
    community: c.community,
    users: c.users,
    falsePct: c.false_share * 100,
    participations: c.participations,
    topEvent: c.top_event,
    purity: c.event_purity * 100,
    verified: c.verified_share * 100,
  }));

  // Y axis: round the top up to a multiple of 5 and tick every 5%, so labels are clean (0%, 5%, 10%...)
  const maxY = Math.max(5, Math.ceil((Math.max(0, ...data.map((d) => d.falsePct)) + 3) / 5) * 5);
  const yTicks = Array.from({ length: maxY / 5 + 1 }, (_, i) => i * 5);

  return (
    <ChartCard
      title="Communities Most Exposed to False Rumours"
      subtitle="Top Louvain communities by false-rumour share. Bubble size = number of participations. The dashed line is the overall share."
      empty={data.length === 0}
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis type="number" dataKey="users" name="Users" tick={{ fontSize: 11 }}
              label={{ value: 'Users in community', position: 'insideBottom', offset: -12, fontSize: 11 }} />
            <YAxis type="number" dataKey="falsePct" name="False share" tick={{ fontSize: 11 }} allowDecimals={false}
              tickFormatter={(v) => `${v}%`} domain={[0, maxY]} ticks={yTicks}
              label={{ value: 'False-rumour share (%)', angle: -90, position: 'insideLeft', offset: 10, fontSize: 11 }} />
            <ZAxis type="number" dataKey="participations" range={[100, 600]} name="Participations" />
            <Tooltip content={<CommunityTooltip />} cursor={{ strokeDasharray: '3 3' }} />
            {overallFalseShare != null && (
              <ReferenceLine y={overallFalseShare * 100} stroke={COLORS.warn} strokeDasharray="4 4"
                label={{ value: `overall ${(overallFalseShare * 100).toFixed(1)}%`, fontSize: 10, fill: COLORS.warn, position: 'insideTopRight' }} />
            )}
            <Scatter name="Communities" data={data} fill={COLORS.bad} fillOpacity={0.7} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
