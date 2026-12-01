// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Circular SVG confidence gauge with the confidence band in words
// Key Interface/Contract: Accepts `{ score, isMisinfo }` props; exports `confidenceBand(score)` for the explanation text

import React from 'react';

// `score` is the probability of the predicted label, so it is always between 0.5 and 1.
export function confidenceBand(score) {
  if (score >= 0.85) return { word: 'Confident', tone: 'strong' };
  if (score >= 0.65) return { word: 'Fairly confident', tone: 'medium' };
  return { word: 'Borderline', tone: 'weak' };
}

export default function ConfidenceGauge({ score = 0.5, isMisinfo = false }) {
  const percentage = Math.round(score * 100);
  const strokeColor = isMisinfo ? 'var(--ds-chart-misinfo)' : 'var(--ds-chart-factual)';
  const band = confidenceBand(score);

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 36 36" aria-hidden="true">
          <path
            className="text-track"
            strokeWidth="3.5"
            stroke="currentColor"
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
          <path
            strokeDasharray={`${percentage}, 100`}
            strokeWidth="3.5"
            strokeLinecap="round"
            stroke={strokeColor}
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
        </svg>
        <div className="absolute text-center">
          <span className="text-xl font-bold">{(score * 100).toFixed(1)}%</span>
        </div>
      </div>
      <span className="mt-1 text-xs font-semibold text-fg-secondary">{band.word}</span>
      <span className="text-xs text-fg-faint">Model confidence</span>
    </div>
  );
}
