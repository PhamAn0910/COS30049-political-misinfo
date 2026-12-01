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
  'inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50';

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function VerdictPill({ label }) {
  const bad = label === 'misinformation';
  return (
    <span className={`whitespace-nowrap rounded-control px-2 py-0.5 text-xs font-semibold ${
      bad ? 'bg-misinfo-soft text-misinfo-text' : 'bg-factual-soft text-factual-text'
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
      className="rounded-card bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="history-title" className="text-lg font-semibold text-fg">Recent checks</h2>
          <p className="mt-0.5 text-xs text-fg-subtle">
            {total > 0
              ? `${total} ${total === 1 ? 'check' : 'checks'} on this server, ${misinfo} flagged as misinformation. Updates after every check.`
              : 'Every claim you check is listed here and added to the chart.'}
          </p>
        </div>
        {items.length > 0 && !confirming && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportCsv} className={`${buttonClass} bg-accent text-on-accent hover:bg-accent-hover`}>
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`${buttonClass} border border-line-strong text-fg-control hover:bg-hover`}
            >
              <Trash2 size={14} aria-hidden="true" /> Clear history
            </button>
          </div>
        )}
      </div>

      {confirming && (
        <div role="alertdialog" aria-labelledby="clear-confirm-text" className="mt-3 flex flex-wrap items-center gap-3 rounded-control border border-misinfo-line bg-misinfo-wash p-3 text-sm">
          <p id="clear-confirm-text" className="text-misinfo-text">
            Delete all {total} recent checks from the server? This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={confirmClear} disabled={clearing} className={`${buttonClass} bg-misinfo-strong text-on-accent hover:bg-misinfo`}>
              {clearing ? 'Deleting...' : 'Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={clearing}
              autoFocus
              className={`${buttonClass} border border-line-strong bg-surface-raised text-fg-secondary`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-control border border-caution-line bg-caution-wash p-3 text-sm text-caution-text">
          <span>{error}</span>
          <button type="button" onClick={onRetry} className="text-xs font-semibold underline">Try again</button>
        </div>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-fg-faint">Loading recent checks...</p>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-control border border-dashed border-line-strong p-6 text-center text-sm text-fg-faint">
          No checks yet. Try one of the sample claims above.
        </p>
      ) : (
        <>
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-fg-secondary">Chance of misinformation, last {Math.min(items.length, 20)} checks</h3>
            <p className="text-xs text-fg-subtle">
              Each bar is one check, newest on the right. Bars above the dashed 50% line were flagged as misinformation.
            </p>
            <HistoryTrendChart items={items} />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">Recent claim checks, newest first</caption>
              <thead className="text-fg-faint">
                <tr>
                  <th scope="col" className="px-2 py-2">#</th>
                  <th scope="col" className="px-2 py-2">Time</th>
                  <th scope="col" className="px-2 py-2">Claim</th>
                  <th scope="col" className="px-2 py-2">Verdict</th>
                  <th scope="col" className="px-2 py-2 text-right">Confidence</th>
                  <th scope="col" className="px-2 py-2">Spread risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-fg-secondary">
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td className="px-2 py-2 tabular-nums text-fg-faint">{e.id}</td>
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
              className="mt-2 min-h-11 text-xs font-semibold text-accent-text underline-offset-2 hover:underline"
            >
              {expanded ? 'Show fewer' : `Show all ${items.length} checks`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
