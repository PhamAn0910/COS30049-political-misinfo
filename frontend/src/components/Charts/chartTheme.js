// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: One shared colour palette and tooltip style so every chart looks consistent in light and dark mode
// Key Interface/Contract: Imported by every chart in components/Charts/

export const COLORS = {
  bert: '#0ea5e9',   // DistilBERT
  tfidf: '#94a3b8',  // TF-IDF baseline
  good: '#10b981',   // correct predictions, factual
  bad: '#ef4444',    // errors, misinformation
  warn: '#f59e0b',
};

// Spread into <Tooltip {...tooltipProps} />. A dark box stays readable on both light and dark pages.
export const tooltipProps = {
  contentStyle: { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 },
  labelStyle: { color: '#e2e8f0' },
  itemStyle: { color: '#e2e8f0' },
};
