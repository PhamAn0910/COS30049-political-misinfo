// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: "Recent checks" panel on the verifier page: live chart, table, CSV export and clear-with-confirm
// Key Interface/Contract: Accepts `{ items, total, loading, error, clearing, onClear, onRetry }` from `usePredictionHistory`

import React, { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import HistoryTrendChart from './HistoryTrendChart.jsx';
import { historyToCsv } from '../../utils/historyCsv.js';
import { downloadTextFile } from '../../utils/download.js';

const ROWS_COLLAPSED = 8;

const buttonClass =
  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50';

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function VerdictPill({ label }) {
  const bad = label === 'misinformation';
  return (
    <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${
      bad ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
    }`}>
      {bad ? 'Misinformation' : 'Factual'}
    </span>
  );
}

export default function PredictionHistory({ items, total, loading, error, clearing, onClear, onRetry }) {
  const [confirming, setConfirming] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const misinfo = items.filter((e) => e.veracity_label === 'misinformation').length;
  const rows = expanded ? items : items.slice(0, ROWS_COLLAPSED);

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    // The BOM at the start makes Excel read the file as UTF-8
    downloadTextFile(`misinfo-recent-checks-${stamp}.csv`, `﻿${historyToCsv(items)}`, 'text/csv;charset=utf-8');
  };

  const confirmClear = async () => {
    await onClear();
    setConfirming(false);
    setExpanded(false);
  };

  return (
    <section
      aria-labelledby="history-title"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="history-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">Recent checks</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {total > 0
              ? `${total} ${total === 1 ? 'check' : 'checks'} on this server, ${misinfo} flagged as misinformation. Updates after every check.`
              : 'Every claim you check is listed here and added to the chart.'}
          </p>
        </div>
        {items.length > 0 && !confirming && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportCsv} className={`${buttonClass} bg-sky-600 text-white hover:bg-sky-500`}>
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`${buttonClass} border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900`}
            >
              <Trash2 size={14} aria-hidden="true" /> Clear history
            </button>
          </div>
        )}
      </div>

      {confirming && (
        <div role="alertdialog" aria-labelledby="clear-confirm-text" className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm dark:border-red-900 dark:bg-red-950/40">
          <p id="clear-confirm-text" className="text-red-800 dark:text-red-300">
            Delete all {total} recent checks from the server? This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={confirmClear} disabled={clearing} className={`${buttonClass} bg-red-600 text-white hover:bg-red-500`}>
              {clearing ? 'Deleting...' : 'Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={clearing}
              autoFocus
              className={`${buttonClass} border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <span>{error}</span>
          <button type="button" onClick={onRetry} className="text-xs font-semibold underline">Try again</button>
        </div>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading recent checks...</p>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">
          No checks yet. Try one of the sample claims above.
        </p>
      ) : (
        <>
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Chance of misinformation, last {Math.min(items.length, 20)} checks</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each bar is one check, newest on the right. Bars above the dashed 50% line were flagged as misinformation.
            </p>
            <HistoryTrendChart items={items} />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">Recent claim checks, newest first</caption>
              <thead className="text-slate-500">
                <tr>
                  <th scope="col" className="px-2 py-2">#</th>
                  <th scope="col" className="px-2 py-2">Time</th>
                  <th scope="col" className="px-2 py-2">Claim</th>
                  <th scope="col" className="px-2 py-2">Verdict</th>
                  <th scope="col" className="px-2 py-2 text-right">Confidence</th>
                  <th scope="col" className="px-2 py-2">Spread risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800 dark:text-slate-300">
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td className="px-2 py-2 tabular-nums text-slate-500">{e.id}</td>
                    <td className="whitespace-nowrap px-2 py-2 tabular-nums">{timeFormat.format(new Date(e.created_at))}</td>
                    <td className="max-w-[16rem] truncate px-2 py-2 sm:max-w-md" title={e.text}>{e.text}</td>
                    <td className="px-2 py-2"><VerdictPill label={e.veracity_label} /></td>
                    <td className="px-2 py-2 text-right tabular-nums">{(e.veracity_score * 100).toFixed(1)}%</td>
                    <td className="px-2 py-2">{e.spread_risk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {items.length > ROWS_COLLAPSED && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="mt-2 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
            >
              {expanded ? 'Show fewer' : `Show all ${items.length} checks`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
