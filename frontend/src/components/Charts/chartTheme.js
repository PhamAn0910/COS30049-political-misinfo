// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: One shared colour palette and tooltip style so every chart looks consistent in light and dark mode
// Key Interface/Contract: Imported by every chart in components/Charts/ and by pages/Network.jsx

export const COLORS = {
  bert: '#0ea5e9',   // DistilBERT
  tfidf: '#94a3b8',  // TF-IDF baseline
  good: '#10b981',   // correct predictions, factual
  bad: '#ef4444',    // errors, misinformation
  warn: '#f59e0b',
};

// Ten community colours that avoid red and green, because red/green already mean misinformation/factual on the graph.
export const COMMUNITY_COLORS = [
  '#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#818cf8',
  '#fb923c', '#22d3ee', '#c084fc', '#94a3b8', '#e879f9',
];

// Same community id always gets the same colour, whatever filters are active.
export const communityColor = (community) => COMMUNITY_COLORS[Math.abs(community) % COMMUNITY_COLORS.length];

// Spread into <Tooltip {...tooltipProps} />. A dark box stays readable on both light and dark pages.
export const tooltipProps = {
  contentStyle: { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 },
  labelStyle: { color: '#e2e8f0' },
  itemStyle: { color: '#e2e8f0' },
};
