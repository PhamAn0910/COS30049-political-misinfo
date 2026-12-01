// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead); palette aligned with the app's design system by Member 2
// Core Responsibility: One shared colour palette and tooltip style so every chart looks consistent in light and dark mode
// Key Interface/Contract: Imported by every chart in components/Charts/ and by pages/Network.jsx. Values are fixed colours
//   (not CSS variables) because D3 and the graph's image export need real colour values; each one reads on both the
//   light and the dark canvas. Red and green mean misinformation and factual everywhere, as in src/index.css.

export const COLORS = {
  bert: '#7c6fd6',   // DistilBERT: a deeper tone of the design's lavender
  tfidf: '#a4a2a5',  // TF-IDF baseline: neutral grey
  good: '#2fa36b',   // correct predictions, factual
  bad: '#e5484d',    // errors, misinformation
  warn: '#e0a21b',   // reference lines and cautions
};

// Ten community colours that avoid red and green, because red/green already mean misinformation/factual on the graph.
export const COMMUNITY_COLORS = [
  '#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#818cf8',
  '#fb923c', '#22d3ee', '#c084fc', '#94a3b8', '#e879f9',
];

// Same community id always gets the same colour, whatever filters are active.
export const communityColor = (community) => COMMUNITY_COLORS[Math.abs(community) % COMMUNITY_COLORS.length];

// Tooltips are a near-black box in both themes, so their text colours are fixed too (lighter verdict tones for contrast).
export const TOOLTIP = {
  background: '#1c1c1e',
  border: '#3a393f',
  text: '#f2f1f4',
  bad: '#ff8a8f',
  good: '#4fd18b',
};

// Spread into <Tooltip {...tooltipProps} />.
export const tooltipProps = {
  contentStyle: { background: TOOLTIP.background, border: `1px solid ${TOOLTIP.border}`, borderRadius: 6, fontSize: 12, color: TOOLTIP.text },
  labelStyle: { color: TOOLTIP.text },
  itemStyle: { color: TOOLTIP.text },
};
