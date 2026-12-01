// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Color-coded status badge for information cascade virality risk levels
// Key Interface/Contract: Accepts `{ riskLevel }` prop ('High' | 'Moderate' | 'Low')

import React from 'react';

export default function SpreadRiskBadge({ riskLevel = 'Low' }) {
  const getBadgeStyle = () => {
    switch (riskLevel?.toLowerCase()) {
      case 'high':
        return 'bg-misinfo-soft text-misinfo-text border-misinfo-line';
      case 'moderate':
        return 'bg-caution-soft text-caution-text border-caution-line';
      case 'low':
      default:
        return 'bg-factual-soft text-factual-text border-factual-line';
    }
  };

  return (
    <span className={`inline-flex items-center rounded-control border px-2 py-0.5 text-xs font-semibold ${getBadgeStyle()}`}>
      Spread Risk: {riskLevel}
    </span>
  );
}
