// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Shared card frame (title, subtitle, body) used by every chart, with a built-in "no data" state
// Key Interface/Contract: Accepts `{ title, subtitle, empty, className, children }`; `empty` shows a message instead of children

import React from 'react';

export default function ChartCard({ title, subtitle, empty = false, className = '', children }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 ${className}`}>
      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</h4>
      {subtitle && <p className="mb-3 mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      {empty ? (
        <div className="flex h-48 items-center justify-center text-sm text-slate-400">No data available.</div>
      ) : (
        children
      )}
    </div>
  );
}
